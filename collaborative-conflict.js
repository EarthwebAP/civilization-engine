/**
 * LEDONOVA Collaborative Conflict Resolution v1.0
 * Multi-user conflict resolution with real-time voting and notifications
 *
 * Features:
 * - Multi-user conflict detection and voting
 * - Real-time conflict notifications
 * - User presence tracking (who's viewing)
 * - Live approval workflows
 * - Steward council voting
 * - Resolution consensus tracking
 */

class CollaborativeConflictModule {
  constructor(wsServer, syncManager, governanceAPI, config = {}) {
    this.wsServer = wsServer;
    this.syncManager = syncManager;
    this.governanceAPI = governanceAPI;

    this.config = {
      minStewardsForResolution: config.minStewardsForResolution || 2,
      votingTimeout: config.votingTimeout || 300000, // 5 minutes
      enablePresenceTracking: config.enablePresenceTracking !== false,
      ...config
    };

    // Active conflicts being resolved
    this.activeConflicts = new Map(); // conflictId -> { glyphId, type, voters, votes, startTime }

    // User presence tracking
    this.userPresence = new Map(); // glyphId -> Set<{ userId, role, connectedAt }>

    // Voting sessions
    this.votingSessions = new Map(); // conflictId -> { votes: Map<userId, decision>, consensus, resolved }

    this.statistics = {
      conflictsDetected: 0,
      conflictsResolved: 0,
      unanimousResolutions: 0,
      majorityResolutions: 0,
      timeoutResolutions: 0,
      votesCollected: 0
    };
  }

  /**
   * Initialize collaborative conflict resolution
   */
  initialize() {
    if (!this.wsServer) return;

    // Register message handlers
    this.wsServer.registerHandler('conflict:report', (clientId, message) => {
      this.handleConflictReport(clientId, message);
    });

    this.wsServer.registerHandler('conflict:vote', (clientId, message) => {
      this.handleConflictVote(clientId, message);
    });

    this.wsServer.registerHandler('presence:update', (clientId, message) => {
      this.handlePresenceUpdate(clientId, message);
    });

    // Cleanup expired voting sessions every 10 seconds
    setInterval(() => this.cleanupExpiredSessions(), 10000);

    console.log('[Collaborative Conflict] Initialized');
  }

  /**
   * Handle conflict report from client
   */
  async handleConflictReport(clientId, message) {
    const { glyphId, conflictType, description, evidence } = message.data;

    if (!glyphId || !conflictType) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:invalid-conflict-report',
        timestamp: new Date().toISOString(),
        data: { error: 'Missing required fields' }
      });
      return;
    }

    try {
      const conflictId = this.generateConflictId();

      // Create active conflict
      this.activeConflicts.set(conflictId, {
        conflictId,
        glyphId,
        type: conflictType,
        description,
        evidence,
        reportedBy: clientId,
        reportedAt: Date.now(),
        voters: new Set(),
        votes: new Map(),
        status: 'pending'
      });

      // Create voting session
      this.votingSessions.set(conflictId, {
        conflictId,
        glyphId,
        votes: new Map(),
        consensus: null,
        resolved: false,
        startTime: Date.now(),
        timeout: Date.now() + this.config.votingTimeout
      });

      this.statistics.conflictsDetected++;

      // Broadcast conflict alert to stewards
      this.broadcastConflictAlert(glyphId, {
        conflictId,
        type: conflictType,
        description,
        evidence,
        reportedBy: clientId
      });

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'conflict:reported',
        timestamp: new Date().toISOString(),
        data: {
          conflictId,
          glyphId,
          status: 'pending'
        }
      });

    } catch (error) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:conflict-report-failed',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Handle conflict vote from steward
   */
  async handleConflictVote(clientId, message) {
    const { conflictId, decision, rationale } = message.data;

    if (!conflictId || !decision) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:invalid-vote',
        timestamp: new Date().toISOString(),
        data: { error: 'Missing required fields' }
      });
      return;
    }

    try {
      const conflict = this.activeConflicts.get(conflictId);
      const votingSession = this.votingSessions.get(conflictId);

      if (!conflict || !votingSession) {
        this.wsServer.sendToClient(clientId, {
          type: 'error:conflict-not-found',
          timestamp: new Date().toISOString(),
          data: { error: 'Conflict not found' }
        });
        return;
      }

      // Check if voting session has expired
      if (Date.now() > votingSession.timeout) {
        this.resolveConflictByTimeout(conflictId);
        this.statistics.timeoutResolutions++;
        this.wsServer.sendToClient(clientId, {
          type: 'error:voting-expired',
          timestamp: new Date().toISOString(),
          data: { error: 'Voting session expired' }
        });
        return;
      }

      // Record vote
      conflict.voters.add(clientId);
      votingSession.votes.set(clientId, {
        decision,
        rationale,
        votedAt: Date.now()
      });

      this.statistics.votesCollected++;

      // Broadcast vote to other stewards
      this.broadcastVoteUpdate(conflict.glyphId, {
        conflictId,
        voterCount: conflict.voters.size,
        requiredVoters: this.config.minStewardsForResolution
      });

      // Check for resolution
      const resolution = this.checkForConsensus(conflictId);

      if (resolution.resolved) {
        this.resolveConflict(conflictId, resolution);
        this.statistics.conflictsResolved++;
      }

      this.wsServer.sendToClient(clientId, {
        id: message.id,
        type: 'conflict:vote-recorded',
        timestamp: new Date().toISOString(),
        data: {
          conflictId,
          decision,
          voterCount: conflict.voters.size,
          status: resolution.resolved ? 'resolved' : 'pending'
        }
      });

    } catch (error) {
      this.wsServer.sendToClient(clientId, {
        type: 'error:vote-failed',
        timestamp: new Date().toISOString(),
        data: { error: error.message }
      });
    }
  }

  /**
   * Handle presence update
   */
  handlePresenceUpdate(clientId, message) {
    const { glyphId, action, role } = message.data;

    if (!glyphId || !action) {
      return;
    }

    if (!this.userPresence.has(glyphId)) {
      this.userPresence.set(glyphId, new Set());
    }

    const presence = this.userPresence.get(glyphId);

    if (action === 'join') {
      presence.add({
        clientId,
        role,
        connectedAt: Date.now()
      });

      this.broadcastPresenceUpdate(glyphId, {
        action: 'user-joined',
        clientId,
        role,
        totalViewers: presence.size
      });

    } else if (action === 'leave') {
      // Remove from presence
      const userPresence = Array.from(presence).find(p => p.clientId === clientId);
      if (userPresence) {
        presence.delete(userPresence);
      }

      this.broadcastPresenceUpdate(glyphId, {
        action: 'user-left',
        clientId,
        totalViewers: presence.size
      });
    }
  }

  /**
   * Check for consensus among voters
   */
  checkForConsensus(conflictId) {
    const votingSession = this.votingSessions.get(conflictId);
    if (!votingSession) {
      return { resolved: false };
    }

    const votes = Array.from(votingSession.votes.values());

    // Need minimum stewards
    if (votes.length < this.config.minStewardsForResolution) {
      return { resolved: false };
    }

    // Check for unanimous decision
    const firstDecision = votes[0].decision;
    const allAgree = votes.every(v => v.decision === firstDecision);

    if (allAgree) {
      return {
        resolved: true,
        consensus: firstDecision,
        type: 'unanimous',
        voteCount: votes.length
      };
    }

    // Check for majority (>50%)
    const decideCounts = {};
    votes.forEach(v => {
      decideCounts[v.decision] = (decideCounts[v.decision] || 0) + 1;
    });

    const totalVotes = votes.length;
    for (const [decision, count] of Object.entries(decideCounts)) {
      if (count > totalVotes / 2) {
        return {
          resolved: true,
          consensus: decision,
          type: 'majority',
          voteCount: count,
          totalVotes
        };
      }
    }

    return { resolved: false };
  }

  /**
   * Resolve conflict with consensus
   */
  async resolveConflict(conflictId, resolution) {
    const conflict = this.activeConflicts.get(conflictId);
    const votingSession = this.votingSessions.get(conflictId);

    if (!conflict) return;

    // Apply resolution through governance API
    try {
      await this.governanceAPI.resolveConflict(
        conflict.glyphId,
        conflictId,
        resolution.consensus,
        {
          type: resolution.type,
          voterCount: resolution.voteCount,
          totalVoters: resolution.totalVotes || resolution.voteCount,
          votes: Array.from(votingSession.votes.entries())
        }
      );

      conflict.status = 'resolved';
      votingSession.resolved = true;
      votingSession.consensus = resolution.consensus;

      if (resolution.type === 'unanimous') {
        this.statistics.unanimousResolutions++;
      } else {
        this.statistics.majorityResolutions++;
      }

      // Broadcast resolution to all interested parties
      this.broadcastResolution(conflict.glyphId, {
        conflictId,
        resolution: resolution.consensus,
        type: resolution.type,
        voterCount: resolution.voteCount
      });

    } catch (error) {
      console.error('[Collaborative Conflict] Resolution failed:', error);
    }
  }

  /**
   * Resolve conflict by timeout
   */
  async resolveConflictByTimeout(conflictId) {
    const conflict = this.activeConflicts.get(conflictId);
    if (!conflict) return;

    // Default to 'pending' status when timeout
    try {
      await this.governanceAPI.escalateConflict(
        conflict.glyphId,
        conflictId,
        'timeout'
      );

      conflict.status = 'escalated';
      this.broadcastResolution(conflict.glyphId, {
        conflictId,
        resolution: 'escalated',
        reason: 'Voting timeout'
      });

    } catch (error) {
      console.error('[Collaborative Conflict] Timeout resolution failed:', error);
    }
  }

  /**
   * Broadcast conflict alert to stewards
   */
  broadcastConflictAlert(glyphId, conflictData) {
    const message = {
      id: this.generateMessageId(),
      type: 'conflict:alert',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...conflictData
      }
    };

    this.wsServer.broadcastToRole('steward', message);
  }

  /**
   * Broadcast vote update
   */
  broadcastVoteUpdate(glyphId, voteData) {
    const subscribers = this.userPresence.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'conflict:vote-update',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...voteData
      }
    };

    subscribers.forEach(user => {
      this.wsServer.sendToClient(user.clientId, message);
    });
  }

  /**
   * Broadcast presence update
   */
  broadcastPresenceUpdate(glyphId, presenceData) {
    const subscribers = this.userPresence.get(glyphId);
    if (!subscribers || subscribers.size === 0) return;

    const message = {
      id: this.generateMessageId(),
      type: 'presence:updated',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...presenceData
      }
    };

    subscribers.forEach(user => {
      this.wsServer.sendToClient(user.clientId, message);
    });
  }

  /**
   * Broadcast resolution
   */
  broadcastResolution(glyphId, resolutionData) {
    const message = {
      id: this.generateMessageId(),
      type: 'conflict:resolved',
      timestamp: new Date().toISOString(),
      data: {
        glyphId,
        ...resolutionData
      }
    };

    this.wsServer.broadcastToAll(message);
  }

  /**
   * Cleanup expired voting sessions
   */
  cleanupExpiredSessions() {
    const now = Date.now();
    const expired = [];

    this.votingSessions.forEach((session, conflictId) => {
      if (now > session.timeout && !session.resolved) {
        expired.push(conflictId);
      }
    });

    expired.forEach(conflictId => {
      this.resolveConflictByTimeout(conflictId);
      this.activeConflicts.delete(conflictId);
      this.votingSessions.delete(conflictId);
    });
  }

  /**
   * Get active conflicts
   */
  getActiveConflicts() {
    return Array.from(this.activeConflicts.values());
  }

  /**
   * Get user presence for glyph
   */
  getPresence(glyphId) {
    const presence = this.userPresence.get(glyphId);
    return presence ? Array.from(presence) : [];
  }

  /**
   * Get conflict details
   */
  getConflictDetails(conflictId) {
    return this.activeConflicts.get(conflictId);
  }

  /**
   * Get real-time statistics
   */
  getStats() {
    return {
      ...this.statistics,
      activeConflicts: this.activeConflicts.size,
      activeSessions: this.votingSessions.size,
      usersTracked: this.userPresence.size
    };
  }

  /**
   * Generate conflict ID
   */
  generateConflictId() {
    return `conflict-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Generate message ID
   */
  generateMessageId() {
    return `msg-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CollaborativeConflictModule;
}
