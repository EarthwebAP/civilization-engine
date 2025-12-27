/**
 * LEDONOVA RBAC (Role-Based Access Control) System — Phase 4
 * Manages user roles, permissions, and access control lists
 *
 * Roles: public, user, editor, steward, system
 * Scope: Per-glyph and global permissions
 */

const RBAC_SYSTEM = (() => {
  // Role definitions with capabilities
  const ROLES = {
    public: {
      level: 0,
      capabilities: ['read', 'interact'],
      description: 'Public access - view and interact only'
    },
    user: {
      level: 1,
      capabilities: ['read', 'interact', 'bookmark', 'note'],
      description: 'Authenticated user - can interact and take notes'
    },
    editor: {
      level: 2,
      capabilities: ['read', 'interact', 'bookmark', 'note', 'create', 'edit', 'manage_tags'],
      description: 'Editor - can create and edit glyph content'
    },
    steward: {
      level: 3,
      capabilities: ['read', 'interact', 'bookmark', 'note', 'create', 'edit', 'manage_tags', 'approve', 'audit', 'manage_access'],
      description: 'Steward - full governance authority'
    },
    system: {
      level: 4,
      capabilities: ['*'], // All capabilities
      description: 'System - unrestricted access'
    }
  };

  // Permission matrix
  const PERMISSIONS = {
    read: ['public', 'user', 'editor', 'steward', 'system'],
    interact: ['public', 'user', 'editor', 'steward', 'system'],
    bookmark: ['user', 'editor', 'steward', 'system'],
    note: ['user', 'editor', 'steward', 'system'],
    create: ['editor', 'steward', 'system'],
    edit: ['editor', 'steward', 'system'],
    manage_tags: ['editor', 'steward', 'system'],
    approve: ['steward', 'system'],
    audit: ['steward', 'system'],
    manage_access: ['steward', 'system'],
    delete: ['steward', 'system'],
    archive: ['steward', 'system']
  };

  /**
   * Create user identity with role
   */
  function createUser(userId, role = 'public', metadata = {}) {
    if (!ROLES[role]) {
      throw new Error(`Invalid role: ${role}`);
    }

    return {
      userId,
      role,
      level: ROLES[role].level,
      capabilities: ROLES[role].capabilities,
      createdAt: new Date().toISOString(),
      metadata,
      isActive: true
    };
  }

  /**
   * Check if user has capability
   */
  function hasCapability(user, capability) {
    if (!ROLES[user.role]) return false;

    const roleCapabilities = ROLES[user.role].capabilities;
    if (roleCapabilities.includes('*')) return true; // System role has all
    return roleCapabilities.includes(capability);
  }

  /**
   * Check if user can perform action
   */
  function canPerform(user, action) {
    if (!user.isActive) return false;
    if (!PERMISSIONS[action]) return false;

    const allowedRoles = PERMISSIONS[action];
    return allowedRoles.includes(user.role);
  }

  /**
   * Enforce access control on glyph
   */
  function checkAccess(user, glyph, action = 'read') {
    // Check permission
    if (!canPerform(user, action)) {
      return {
        allowed: false,
        reason: `${user.role} role cannot perform ${action}`
      };
    }

    // Check glyph-level access control
    const access = glyph.governance.accessControl;

    // If steward, always allow
    if (user.role === 'steward' || user.role === 'system') {
      return { allowed: true };
    }

    // Check public flag
    if (action === 'read' && access.public) {
      return { allowed: true };
    }

    // Check viewer list
    if (access.viewers === 'all') {
      return { allowed: true };
    }

    if (Array.isArray(access.viewers) && access.viewers.includes(user.userId)) {
      return { allowed: true };
    }

    // Check editor list (for edit action)
    if (action === 'edit' && Array.isArray(access.editors)) {
      if (access.editors.includes(user.userId)) {
        return { allowed: true };
      }
    }

    // Check steward list
    if (Array.isArray(access.stewards) && access.stewards.includes(user.userId)) {
      return { allowed: true };
    }

    return {
      allowed: false,
      reason: `User ${user.userId} not in access list for ${action}`
    };
  }

  /**
   * Grant access to a glyph
   */
  function grantAccess(glyph, userId, level = 'viewer') {
    const updated = {
      ...glyph,
      governance: {
        ...glyph.governance,
        accessControl: { ...glyph.governance.accessControl }
      }
    };

    if (level === 'viewer') {
      if (!Array.isArray(updated.governance.accessControl.viewers)) {
        updated.governance.accessControl.viewers = [];
      }
      if (!updated.governance.accessControl.viewers.includes(userId)) {
        updated.governance.accessControl.viewers.push(userId);
      }
    } else if (level === 'editor') {
      if (!Array.isArray(updated.governance.accessControl.editors)) {
        updated.governance.accessControl.editors = [];
      }
      if (!updated.governance.accessControl.editors.includes(userId)) {
        updated.governance.accessControl.editors.push(userId);
      }
    } else if (level === 'steward') {
      if (!Array.isArray(updated.governance.accessControl.stewards)) {
        updated.governance.accessControl.stewards = [];
      }
      if (!updated.governance.accessControl.stewards.includes(userId)) {
        updated.governance.accessControl.stewards.push(userId);
      }
    }

    return updated;
  }

  /**
   * Revoke access to a glyph
   */
  function revokeAccess(glyph, userId) {
    const updated = {
      ...glyph,
      governance: {
        ...glyph.governance,
        accessControl: { ...glyph.governance.accessControl }
      }
    };

    if (Array.isArray(updated.governance.accessControl.viewers)) {
      updated.governance.accessControl.viewers = updated.governance.accessControl.viewers.filter(id => id !== userId);
    }
    if (Array.isArray(updated.governance.accessControl.editors)) {
      updated.governance.accessControl.editors = updated.governance.accessControl.editors.filter(id => id !== userId);
    }
    if (Array.isArray(updated.governance.accessControl.stewards)) {
      updated.governance.accessControl.stewards = updated.governance.accessControl.stewards.filter(id => id !== userId);
    }

    return updated;
  }

  /**
   * Get user's glyphs (filtered by access)
   */
  function getUserGlyphs(user, glyphs, action = 'read') {
    return glyphs.filter(glyph => {
      const access = checkAccess(user, glyph, action);
      return access.allowed;
    });
  }

  /**
   * Escalate user role
   */
  function escalateRole(user, newRole, approver) {
    if (!ROLES[newRole]) {
      return {
        success: false,
        error: `Invalid role: ${newRole}`
      };
    }

    if (ROLES[newRole].level <= ROLES[user.role].level) {
      return {
        success: false,
        error: `Cannot escalate to lower or same level role`
      };
    }

    return {
      success: true,
      user: {
        ...user,
        role: newRole,
        level: ROLES[newRole].level,
        capabilities: ROLES[newRole].capabilities,
        escalatedAt: new Date().toISOString(),
        escalatedBy: approver
      }
    };
  }

  /**
   * Create session token for user
   */
  function createSession(user, expiresIn = 24 * 60 * 60 * 1000) { // 24 hours default
    const token = generateSessionToken();
    const expiresAt = new Date(Date.now() + expiresIn);

    return {
      token,
      userId: user.userId,
      role: user.role,
      issuedAt: new Date().toISOString(),
      expiresAt: expiresAt.toISOString(),
      isValid: true
    };
  }

  /**
   * Generate secure session token
   */
  function generateSessionToken() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let token = '';
    for (let i = 0; i < 32; i++) {
      token += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return token;
  }

  /**
   * Validate session token
   */
  function validateSession(session) {
    const now = new Date();
    const expiresAt = new Date(session.expiresAt);

    return {
      valid: session.isValid && expiresAt > now,
      expired: expiresAt <= now,
      expiresIn: Math.max(0, expiresAt - now)
    };
  }

  /**
   * Audit access log
   */
  function logAccess(user, glyph, action, allowed) {
    return {
      timestamp: new Date().toISOString(),
      userId: user.userId,
      userRole: user.role,
      glyphId: glyph.id,
      action,
      allowed,
      ipAddress: null, // Would be populated from request context
      userAgent: null  // Would be populated from request context
    };
  }

  /**
   * Get RBAC statistics
   */
  function getStatistics(users, glyphs) {
    const stats = {
      totalUsers: users.length,
      usersByRole: {},
      publicGlyphs: 0,
      restrictedGlyphs: 0,
      activeUsers: 0,
      inactiveUsers: 0
    };

    // Count users by role
    users.forEach(user => {
      stats.usersByRole[user.role] = (stats.usersByRole[user.role] || 0) + 1;
      if (user.isActive) stats.activeUsers++;
      else stats.inactiveUsers++;
    });

    // Count glyphs by access level
    glyphs.forEach(glyph => {
      if (glyph.governance.accessControl.public) {
        stats.publicGlyphs++;
      } else {
        stats.restrictedGlyphs++;
      }
    });

    return stats;
  }

  return {
    ROLES,
    PERMISSIONS,
    createUser,
    hasCapability,
    canPerform,
    checkAccess,
    grantAccess,
    revokeAccess,
    getUserGlyphs,
    escalateRole,
    createSession,
    generateSessionToken,
    validateSession,
    logAccess,
    getStatistics
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { RBAC_SYSTEM };
}

if (typeof window !== 'undefined') {
  window.RBAC_SYSTEM = RBAC_SYSTEM;
}
