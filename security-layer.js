/**
 * LEDONOVA Security Layer
 * JWT Authentication, Encryption, Rate Limiting, Audit Logging
 * Access Control and Integrity Verification
 */

const crypto = require('crypto');

class SecurityLayer {
  constructor(database, config = {}) {
    this.db = database;
    this.sessionCollection = database.getCollection('sessions');
    this.auditCollection = database.getCollection('auditTrail');
    this.activityCollection = database.getCollection('suspiciousActivity');

    // Configuration
    this.config = {
      jwtSecret: config.jwtSecret || 'ledonova-secret-key-change-in-production',
      jwtExpiration: config.jwtExpiration || 24 * 60 * 60 * 1000, // 24 hours
      encryptionKey: config.encryptionKey || crypto.randomBytes(32),
      hashAlgorithm: config.hashAlgorithm || 'sha256',
      rateLimitEnabled: config.rateLimitEnabled !== false,
      rateLimitRequests: config.rateLimitRequests || 1000,
      rateLimitWindow: config.rateLimitWindow || 60 * 1000, // 1 minute
      auditLoggingEnabled: config.auditLoggingEnabled !== false,
      integrityCheckEnabled: config.integrityCheckEnabled !== false,
      corsOrigins: config.corsOrigins || ['http://localhost:3000'],
      ...config
    };

    this.rateLimitStore = new Map(); // Track rate limits per user
    this.encryptedFields = new Map(); // Track which fields are encrypted
    this.accessControlRules = new Map(); // Store access control rules
    this.initializeAccessControl();
  }

  /**
   * Initialize security layer
   */
  async initialize() {
    console.log('🔐 Initializing security layer...');

    // Initialize access control rules
    this.setupAccessControlRules();

    // Setup encrypted field handlers
    this.setupEncryptedFields();

    console.log('✓ Security layer initialized');
    return true;
  }

  /**
   * Generate JWT token for authenticated user
   */
  generateToken(glyphId, metadata = {}) {
    const header = {
      alg: 'HS256',
      typ: 'JWT'
    };

    const payload = {
      glyphId,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor((Date.now() + this.config.jwtExpiration) / 1000),
      nonce: crypto.randomBytes(16).toString('hex'),
      permissions: this.getPermissions(glyphId),
      ...metadata
    };

    const headerEncoded = Buffer.from(JSON.stringify(header)).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
    const payloadEncoded = Buffer.from(JSON.stringify(payload)).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');

    const message = `${headerEncoded}.${payloadEncoded}`;
    const signature = crypto
      .createHmac('sha256', this.config.jwtSecret)
      .update(message)
      .digest('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');

    const token = `${message}.${signature}`;

    return {
      token,
      expiresIn: this.config.jwtExpiration,
      expiresAt: new Date(Date.now() + this.config.jwtExpiration)
    };
  }

  /**
   * Verify JWT token
   */
  verifyToken(token) {
    try {
      const [headerEncoded, payloadEncoded, signatureProvided] = token.split('.');

      if (!headerEncoded || !payloadEncoded || !signatureProvided) {
        throw new Error('Invalid token format');
      }

      // Reconstruct and verify signature
      const message = `${headerEncoded}.${payloadEncoded}`;
      const signatureComputed = crypto
        .createHmac('sha256', this.config.jwtSecret)
        .update(message)
        .digest('base64')
        .replace(/=/g, '')
        .replace(/\+/g, '-')
        .replace(/\//g, '_');

      if (signatureProvuted !== signatureProvided) {
        throw new Error('Token signature verification failed');
      }

      // Decode payload
      const padding = '='.repeat((4 - (payloadEncoded.length % 4)) % 4);
      const decodedPayload = Buffer.from(
        payloadEncoded.replace(/-/g, '+').replace(/_/g, '/') + padding,
        'base64'
      ).toString('utf-8');

      const payload = JSON.parse(decodedPayload);

      // Check expiration
      if (payload.exp * 1000 < Date.now()) {
        throw new Error('Token has expired');
      }

      return {
        valid: true,
        payload
      };
    } catch (error) {
      return {
        valid: false,
        error: error.message
      };
    }
  }

  /**
   * Create session for authenticated user
   */
  async createSession(glyphId, token, metadata = {}) {
    const sessionId = `session-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    const tokenHash = this.hashValue(token);

    const session = {
      sessionId,
      glyphId,
      token: tokenHash,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + this.config.jwtExpiration),
      ipAddress: metadata.ipAddress || 'unknown',
      userAgent: metadata.userAgent || 'unknown',
      active: true
    };

    await this.sessionCollection.insertOne(session);

    // Audit log
    await this.logAudit({
      glyphId,
      action: 'session-created',
      actionType: 'auth',
      details: { sessionId }
    });

    return sessionId;
  }

  /**
   * Validate session
   */
  async validateSession(sessionId, token) {
    const session = await this.sessionCollection.findOne({ sessionId, active: true });

    if (!session) {
      return { valid: false, reason: 'Session not found' };
    }

    if (session.expiresAt < new Date()) {
      await this.sessionCollection.updateOne({ sessionId }, { $set: { active: false } });
      return { valid: false, reason: 'Session expired' };
    }

    const tokenHash = this.hashValue(token);
    if (session.token !== tokenHash) {
      return { valid: false, reason: 'Token mismatch' };
    }

    return { valid: true, session };
  }

  /**
   * Rate limiting check
   */
  checkRateLimit(glyphId, endpoint = 'general') {
    if (!this.config.rateLimitEnabled) {
      return { allowed: true };
    }

    const key = `${glyphId}:${endpoint}`;
    const now = Date.now();

    if (!this.rateLimitStore.has(key)) {
      this.rateLimitStore.set(key, {
        count: 1,
        windowStart: now
      });
      return { allowed: true, remaining: this.config.rateLimitRequests - 1 };
    }

    const entry = this.rateLimitStore.get(key);

    // Check if window has expired
    if (now - entry.windowStart > this.config.rateLimitWindow) {
      entry.count = 1;
      entry.windowStart = now;
      return { allowed: true, remaining: this.config.rateLimitRequests - 1 };
    }

    // Check rate limit
    if (entry.count >= this.config.rateLimitRequests) {
      return {
        allowed: false,
        remaining: 0,
        resetAt: new Date(entry.windowStart + this.config.rateLimitWindow)
      };
    }

    entry.count++;
    return { allowed: true, remaining: this.config.rateLimitRequests - entry.count };
  }

  /**
   * Encrypt sensitive data
   */
  encrypt(plaintext, fieldName = 'default') {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv(
      'aes-256-gcm',
      this.config.encryptionKey,
      iv
    );

    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag();

    return {
      iv: iv.toString('hex'),
      encrypted,
      authTag: authTag.toString('hex'),
      algorithm: 'aes-256-gcm'
    };
  }

  /**
   * Decrypt sensitive data
   */
  decrypt(encryptedData) {
    try {
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        this.config.encryptionKey,
        Buffer.from(encryptedData.iv, 'hex')
      );

      decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));

      let decrypted = decipher.update(encryptedData.encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      console.error('Decryption failed:', error.message);
      return null;
    }
  }

  /**
   * Hash a value (for non-reversible storage)
   */
  hashValue(value) {
    return crypto
      .createHash(this.config.hashAlgorithm)
      .update(value)
      .digest('hex');
  }

  /**
   * Verify hash
   */
  verifyHash(value, hash) {
    return this.hashValue(value) === hash;
  }

  /**
   * Setup encrypted fields configuration
   */
  setupEncryptedFields() {
    // Define which fields should be encrypted in transit/at rest
    this.encryptedFields.set('glyphs', ['data.content']);
    this.encryptedFields.set('trades', ['items']);
    this.encryptedFields.set('sessions', ['token']);
  }

  /**
   * Setup access control rules
   */
  setupAccessControlRules() {
    // Define access control rules per resource
    this.accessControlRules.set('glyph-profile', {
      public: ['name', 'stage', 'leaderboardRank'],
      friends: ['xp', 'achievements'],
      owner: ['*'], // Owner can see everything
      steward: ['governance', 'conflictHistory'] // Stewards can audit governance
    });

    this.accessControlRules.set('glyph-data', {
      owner: ['*'],
      editors: ['data'],
      viewers: ['data'] // Limited view
    });

    this.accessControlRules.set('leaderboard', {
      public: ['*'] // Leaderboards are public
    });

    this.accessControlRules.set('guild', {
      public: ['name', 'members', 'level'],
      members: ['treasury', 'perks', 'wars'],
      officers: ['*'],
      leader: ['*']
    });

    this.accessControlRules.set('trade', {
      buyer: ['*'],
      seller: ['*'],
      public: [] // Trades are private
    });
  }

  /**
   * Check access to resource
   */
  checkAccess(glyphId, resource, field, role = 'viewer') {
    const rules = this.accessControlRules.get(resource);

    if (!rules) {
      return { allowed: false, reason: 'Resource not found in ACL' };
    }

    const roleRules = rules[role] || rules.public;

    if (!roleRules) {
      return { allowed: false, reason: 'No rules for role' };
    }

    // Check if field is allowed
    const allowed = roleRules.includes('*') || roleRules.includes(field);

    return {
      allowed,
      reason: allowed ? 'Access granted' : 'Field not accessible for role'
    };
  }

  /**
   * Get permissions for a glyph
   */
  getPermissions(glyphId) {
    // In a real system, fetch from database
    return {
      canCreateGlyph: true,
      canProposedChange: true,
      canVoteOnProposal: true,
      canJoinGuild: true,
      canTrade: true,
      canCompleteQuest: true,
      maxTradesPerDay: 100,
      maxFriendsPerDay: 50
    };
  }

  /**
   * Verify data integrity
   */
  verifyIntegrity(data, expectedHash) {
    if (!this.config.integrityCheckEnabled) {
      return { valid: true };
    }

    const actualHash = this.hashValue(JSON.stringify(data));

    return {
      valid: actualHash === expectedHash,
      actualHash,
      expectedHash
    };
  }

  /**
   * Log audit trail entry
   */
  async logAudit(details) {
    if (!this.config.auditLoggingEnabled) {
      return;
    }

    const auditEntry = {
      auditId: `audit-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`,
      ...details,
      timestamp: new Date(),
      immutable: true // Audit entries are immutable
    };

    try {
      await this.auditCollection.insertOne(auditEntry);
    } catch (error) {
      console.error('Audit logging failed:', error);
    }
  }

  /**
   * Flag suspicious activity
   */
  async flagSuspiciousActivity(glyphId, type, details, severity = 'low') {
    const activity = {
      activityId: `activity-${Date.now()}-${crypto.randomBytes(8).toString('hex')}`,
      glyphId,
      type,
      severity,
      details,
      flaggedAt: new Date(),
      status: 'flagged'
    };

    await this.activityCollection.insertOne(activity);

    // Log to audit trail
    await this.logAudit({
      glyphId,
      action: 'suspicious-activity-flagged',
      actionType: 'security',
      details: { activityId: activity.activityId, type, severity }
    });

    console.log(`⚠️ Flagged suspicious activity: ${type} (${severity})`);

    return activity;
  }

  /**
   * Generate CORS headers
   */
  getCorsHeaders(origin) {
    if (this.config.corsOrigins.includes(origin)) {
      return {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Credentials': 'true'
      };
    }

    return {};
  }

  /**
   * Generate security headers
   */
  getSecurityHeaders() {
    return {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Content-Security-Policy': "default-src 'self'",
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    };
  }

  /**
   * Validate input for security vulnerabilities
   */
  validateInput(input, type = 'string') {
    // Basic input validation
    if (type === 'string') {
      // Check for XSS patterns
      const xssPatterns = [
        /<script/i,
        /javascript:/i,
        /on\w+\s*=/i, // Event handlers
        /<iframe/i,
        /<embed/i,
        /<object/i
      ];

      for (const pattern of xssPatterns) {
        if (pattern.test(input)) {
          return { valid: false, reason: 'Potential XSS detected' };
        }
      }
    }

    if (type === 'email') {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailPattern.test(input)) {
        return { valid: false, reason: 'Invalid email format' };
      }
    }

    if (type === 'glyphId') {
      // GlyphID should be alphanumeric with hyphens
      const glyphIdPattern = /^[a-zA-Z0-9\-]{3,50}$/;
      if (!glyphIdPattern.test(input)) {
        return { valid: false, reason: 'Invalid glyphId format' };
      }
    }

    return { valid: true };
  }

  /**
   * Get security audit report
   */
  async getSecurityAuditReport() {
    const suspiciousActivities = await this.activityCollection
      .find({ status: 'flagged' })
      .toArray();

    const activeSessions = await this.sessionCollection
      .find({ active: true })
      .toArray();

    const recentAudit = await this.auditCollection
      .find({})
      .sort({ timestamp: -1 })
      .limit(100)
      .toArray();

    return {
      timestamp: new Date(),
      suspiciousActivities: {
        total: suspiciousActivities.length,
        bySeverity: this.groupBySeverity(suspiciousActivities),
        recent: suspiciousActivities.slice(0, 10)
      },
      activeSessions: {
        total: activeSessions.length,
        details: activeSessions
      },
      auditTrail: {
        total: recentAudit.length,
        recent: recentAudit.slice(0, 20)
      },
      recommendations: [
        'Review flagged suspicious activities',
        'Monitor unusual login patterns',
        'Verify all active sessions are authorized',
        'Check for brute force attempts',
        'Review access control logs regularly'
      ]
    };
  }

  /**
   * Group suspicious activities by severity
   */
  groupBySeverity(activities) {
    const grouped = {
      low: [],
      medium: [],
      high: [],
      critical: []
    };

    for (const activity of activities) {
      grouped[activity.severity].push(activity);
    }

    return {
      low: grouped.low.length,
      medium: grouped.medium.length,
      high: grouped.high.length,
      critical: grouped.critical.length
    };
  }

  /**
   * Revoke session
   */
  async revokeSession(sessionId) {
    await this.sessionCollection.updateOne(
      { sessionId },
      {
        $set: {
          active: false,
          revokedAt: new Date()
        }
      }
    );

    await this.logAudit({
      action: 'session-revoked',
      actionType: 'auth',
      details: { sessionId }
    });
  }

  /**
   * Cleanup expired sessions
   */
  async cleanupExpiredSessions() {
    const result = await this.sessionCollection.deleteMany({
      expiresAt: { $lt: new Date() }
    });

    console.log(`🧹 Cleaned up ${result.deletedCount} expired sessions`);
    return result.deletedCount;
  }
}

module.exports = SecurityLayer;
