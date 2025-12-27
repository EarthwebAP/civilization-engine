/**
 * LEDONOVA Governance Enforcement Engine — Phase 4
 * Implements real-time governance validation, change tracking, and conflict resolution
 *
 * Core responsibilities:
 * - Validate all changes against governance rules
 * - Maintain append-only change logs
 * - Enforce role-based access control
 * - Detect and resolve conflicts
 * - Monitor evolution rule triggers
 */

const GOVERNANCE_ENGINE = (() => {
  // Change types and validation rules
  const CHANGE_TYPES = {
    created: { immediate: true, requiresApproval: false, xpAward: 0 },
    edited: { immediate: false, requiresApproval: true, xpAward: 0 },
    interacted: { immediate: true, requiresApproval: false, xpAward: 1 },
    quest_completed: { immediate: true, requiresApproval: false, xpAward: 2 },
    constellation_joined: { immediate: true, requiresApproval: false, xpAward: 3 },
    activation_event: { immediate: true, requiresApproval: false, xpAward: 0.5 },
    evolved: { immediate: true, requiresApproval: false, xpAward: 0 },
    archived: { immediate: false, requiresApproval: true, xpAward: 0 }
  };

  // Role permissions
  const ROLE_PERMISSIONS = {
    public: { read: true, interact: true, create: false, edit: false, approve: false, delete: false },
    user: { read: true, interact: true, create: false, edit: false, approve: false, delete: false },
    editor: { read: true, interact: true, create: true, edit: true, approve: false, delete: false },
    steward: { read: true, interact: true, create: true, edit: true, approve: true, delete: true },
    system: { read: true, interact: true, create: true, edit: true, approve: true, delete: true }
  };

  /**
   * Validate that a user has permission for an action
   */
  function validatePermission(userRole, action) {
    const role = ROLE_PERMISSIONS[userRole] || ROLE_PERMISSIONS.public;
    return role[action] === true;
  }

  /**
   * Create a change record with validation
   */
  function createChangeRecord(glyphId, changeType, actor, details, metadata = {}) {
    if (!CHANGE_TYPES[changeType]) {
      throw new Error(`Invalid change type: ${changeType}`);
    }

    return {
      timestamp: new Date().toISOString(),
      glyphId,
      action: changeType,
      actor,
      details,
      metadata,
      approved: CHANGE_TYPES[changeType].immediate,
      approvedBy: CHANGE_TYPES[changeType].immediate ? 'system' : null,
      approvedAt: CHANGE_TYPES[changeType].immediate ? new Date().toISOString() : null,
      hash: generateChangeHash(glyphId, changeType, actor, new Date().toISOString())
    };
  }

  /**
   * Generate hash for change record (for tamper detection)
   */
  function generateChangeHash(glyphId, changeType, actor, timestamp) {
    const input = `${glyphId}|${changeType}|${actor}|${timestamp}`;
    let hash = 0;

    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(16).padStart(16, '0');
  }

  /**
   * Validate change log integrity (append-only)
   */
  function validateChangeLogIntegrity(changeLog) {
    const errors = [];

    for (let i = 1; i < changeLog.length; i++) {
      const prev = changeLog[i - 1];
      const current = changeLog[i];

      // Check timestamp ordering
      if (new Date(current.timestamp) < new Date(prev.timestamp)) {
        errors.push({
          index: i,
          type: 'timestamp-disorder',
          message: `Change ${i} has earlier timestamp than ${i - 1}`
        });
      }

      // Check that entries are not deleted (append-only)
      if (current.deleted) {
        errors.push({
          index: i,
          type: 'deletion-attempt',
          message: `Change ${i} marked as deleted (violations append-only rule)`
        });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      integrityScore: Math.max(0, 100 - (errors.length * 10))
    };
  }

  /**
   * Apply a change to a glyph (with full validation)
   */
  function applyChange(glyph, changeRecord, validator = null) {
    // Validate permissions
    if (!validatePermission(changeRecord.actor, changeRecord.action)) {
      return {
        success: false,
        error: `Permission denied: ${changeRecord.actor} cannot perform ${changeRecord.action}`,
        change: null
      };
    }

    // Validate change type is legal
    if (!CHANGE_TYPES[changeRecord.action]) {
      return {
        success: false,
        error: `Invalid change type: ${changeRecord.action}`,
        change: null
      };
    }

    // Append to change log
    const newChangeLog = [...glyph.governance.changeLog, changeRecord];

    // Validate integrity after append
    const integrityCheck = validateChangeLogIntegrity(newChangeLog);
    if (!integrityCheck.valid) {
      return {
        success: false,
        error: `Change log integrity violation: ${integrityCheck.errors[0].message}`,
        change: null
      };
    }

    // Run custom validator if provided
    if (validator) {
      const validationResult = validator(glyph, changeRecord);
      if (!validationResult.valid) {
        return {
          success: false,
          error: validationResult.error,
          change: null
        };
      }
    }

    // Compute XP award
    const xpAward = CHANGE_TYPES[changeRecord.action].xpAward;

    // Build updated glyph
    const updated = {
      ...glyph,
      governance: {
        ...glyph.governance,
        changeLog: newChangeLog,
        lastModified: changeRecord.timestamp
      }
    };

    // Apply XP if awarded
    if (xpAward > 0) {
      updated.storage.evolution.totalXP = (updated.storage.evolution.totalXP || 0) + xpAward;
    }

    return {
      success: true,
      change: changeRecord,
      updated,
      xpAwarded: xpAward
    };
  }

  /**
   * Request approval for a change (steward review)
   */
  function requestApproval(glyphId, changeRecord, steward = null) {
    const requiresApproval = !CHANGE_TYPES[changeRecord.action]?.immediate;

    if (!requiresApproval) {
      return {
        approved: true,
        requiresReview: false,
        message: 'Change approved automatically'
      };
    }

    return {
      approved: false,
      requiresReview: true,
      changeRecord,
      pendingStewards: [steward || 'governance-council'],
      expiresAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() // 48 hours
    };
  }

  /**
   * Approve a pending change (steward action)
   */
  function approveChange(changeRecord, steward, notes = '') {
    if (changeRecord.approved) {
      return {
        success: false,
        error: 'Change already approved'
      };
    }

    return {
      success: true,
      approvalRecord: {
        timestamp: new Date().toISOString(),
        changeId: changeRecord.hash,
        approvedBy: steward,
        notes,
        signature: generateChangeHash(changeRecord.hash, 'approval', steward, new Date().toISOString())
      },
      changedRecord: {
        ...changeRecord,
        approved: true,
        approvedBy: steward,
        approvedAt: new Date().toISOString()
      }
    };
  }

  /**
   * Reject a pending change (steward action)
   */
  function rejectChange(changeRecord, steward, reason = '') {
    if (changeRecord.approved) {
      return {
        success: false,
        error: 'Cannot reject already approved change'
      };
    }

    return {
      success: true,
      rejectionRecord: {
        timestamp: new Date().toISOString(),
        changeId: changeRecord.hash,
        rejectedBy: steward,
        reason,
        signature: generateChangeHash(changeRecord.hash, 'rejection', steward, new Date().toISOString())
      },
      result: 'change_rejected'
    };
  }

  /**
   * Check for conflicts in change log
   */
  function detectChangeConflicts(changeLog) {
    const conflicts = [];

    // Check for rapid conflicting edits
    for (let i = 1; i < changeLog.length; i++) {
      const prev = changeLog[i - 1];
      const current = changeLog[i];

      // Detect concurrent edits by different actors
      if (prev.action === 'edited' && current.action === 'edited' &&
          prev.actor !== current.actor) {
        const timeDiff = new Date(current.timestamp) - new Date(prev.timestamp);
        if (timeDiff < 300000) { // Within 5 minutes
          conflicts.push({
            type: 'concurrent-edit',
            entries: [i - 1, i],
            actors: [prev.actor, current.actor],
            timeGap: timeDiff,
            severity: 'medium'
          });
        }
      }

      // Detect action reversals (edit then undo)
      if (prev.action === 'edited' && current.action === 'edited' &&
          prev.metadata?.field === current.metadata?.field &&
          current.metadata?.value === prev.metadata?.oldValue) {
        conflicts.push({
          type: 'field-reversal',
          entries: [i - 1, i],
          field: prev.metadata.field,
          severity: 'low'
        });
      }
    }

    return {
      hasConflicts: conflicts.length > 0,
      conflicts,
      count: conflicts.length
    };
  }

  /**
   * Audit trail query - get all actions by a user
   */
  function auditQuery(glyphs, actor = null, startDate = null, endDate = null) {
    const now = new Date();
    const start = startDate ? new Date(startDate) : new Date(now - 30 * 24 * 60 * 60 * 1000); // Default: 30 days
    const end = endDate ? new Date(endDate) : now;

    const entries = [];

    glyphs.forEach(glyph => {
      glyph.governance.changeLog.forEach(change => {
        const changeDate = new Date(change.timestamp);

        // Apply filters
        if (actor && change.actor !== actor) return;
        if (changeDate < start || changeDate > end) return;

        entries.push({
          timestamp: change.timestamp,
          glyphId: glyph.id,
          glyphName: glyph.name,
          actor: change.actor,
          action: change.action,
          details: change.details,
          approved: change.approved,
          hash: change.hash
        });
      });
    });

    // Sort by timestamp descending
    entries.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return {
      totalEntries: entries.length,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      actor: actor || 'all',
      entries
    };
  }

  /**
   * Export governance metrics across all glyphs
   */
  function exportGovernanceMetrics(glyphs) {
    const metrics = {
      totalGlyphs: glyphs.length,
      totalChanges: 0,
      approvedChanges: 0,
      pendingChanges: 0,
      integrityScores: [],
      changesByType: {},
      changesByActor: {},
      conflictCount: 0,
      averageIntegrity: 0
    };

    glyphs.forEach(glyph => {
      metrics.integrityScores.push(glyph.governance.integrityScore);

      glyph.governance.changeLog.forEach(change => {
        metrics.totalChanges++;
        if (change.approved) metrics.approvedChanges++;
        else metrics.pendingChanges++;

        // Count by type
        metrics.changesByType[change.action] = (metrics.changesByType[change.action] || 0) + 1;

        // Count by actor
        metrics.changesByActor[change.actor] = (metrics.changesByActor[change.actor] || 0) + 1;
      });

      // Count conflicts
      const conflicts = detectChangeConflicts(glyph.governance.changeLog);
      metrics.conflictCount += conflicts.count;
    });

    // Calculate average integrity
    metrics.averageIntegrity = metrics.integrityScores.length > 0
      ? Math.round(metrics.integrityScores.reduce((a, b) => a + b) / metrics.integrityScores.length)
      : 0;

    return metrics;
  }

  return {
    CHANGE_TYPES,
    ROLE_PERMISSIONS,
    validatePermission,
    createChangeRecord,
    generateChangeHash,
    validateChangeLogIntegrity,
    applyChange,
    requestApproval,
    approveChange,
    rejectChange,
    detectChangeConflicts,
    auditQuery,
    exportGovernanceMetrics
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GOVERNANCE_ENGINE };
}

if (typeof window !== 'undefined') {
  window.GOVERNANCE_ENGINE = GOVERNANCE_ENGINE;
}
