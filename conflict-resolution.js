/**
 * LEDONOVA Conflict Resolution Engine — Phase 4
 * Detects, analyzes, and resolves conflicts in governance
 *
 * Conflict types:
 * - concurrent-edit: Multiple users editing simultaneously
 * - field-reversal: Change undone
 * - access-violation: Unauthorized access attempt
 * - approval-contradiction: Conflicting approvals
 */

const CONFLICT_RESOLUTION = (() => {
  // Resolution strategies
  const STRATEGIES = {
    'last-write-wins': { priority: 0, description: 'Keep most recent change' },
    'first-write-wins': { priority: 1, description: 'Keep original change' },
    'merge': { priority: 2, description: 'Merge conflicting changes' },
    'council-review': { priority: 3, description: 'Escalate to governance council' }
  };

  /**
   * Analyze conflict in change log
   */
  function analyzeConflict(glyph, conflictIndex) {
    const changeLog = glyph.governance.changeLog;

    if (conflictIndex < 1 || conflictIndex >= changeLog.length) {
      return {
        detected: false,
        reason: 'Invalid index'
      };
    }

    const prev = changeLog[conflictIndex - 1];
    const current = changeLog[conflictIndex];

    const timeDiff = new Date(current.timestamp) - new Date(prev.timestamp);

    // Detect concurrent edits
    if (prev.action === 'edited' && current.action === 'edited' &&
        prev.actor !== current.actor && timeDiff < 300000) {
      return {
        detected: true,
        type: 'concurrent-edit',
        severity: 'high',
        entries: [conflictIndex - 1, conflictIndex],
        actors: [prev.actor, current.actor],
        field: prev.metadata?.field,
        values: {
          previous: prev.metadata?.value,
          current: current.metadata?.value
        },
        timeDiff,
        canAutoResolve: false
      };
    }

    // Detect field reversals
    if (prev.action === 'edited' && current.action === 'edited' &&
        prev.metadata?.field === current.metadata?.field &&
        current.metadata?.value === prev.metadata?.oldValue) {
      return {
        detected: true,
        type: 'field-reversal',
        severity: 'medium',
        entries: [conflictIndex - 1, conflictIndex],
        actor: prev.actor,
        field: prev.metadata.field,
        suspectedReason: 'Possible undo operation',
        canAutoResolve: true,
        suggestedResolution: 'remove-reversal' // Remove the reverting change
      };
    }

    // Detect access violations
    if (prev.action === 'edited' && !prev.approved) {
      return {
        detected: true,
        type: 'unapproved-change',
        severity: 'medium',
        entries: [conflictIndex],
        actor: prev.actor,
        details: 'Change was not approved before being applied',
        canAutoResolve: true,
        suggestedResolution: 'request-approval'
      };
    }

    return {
      detected: false,
      reason: 'No conflict detected'
    };
  }

  /**
   * Suggest resolution strategy
   */
  function suggestResolution(conflict) {
    if (!conflict.detected) {
      return { strategy: null, reason: 'No conflict to resolve' };
    }

    let strategy = 'council-review'; // Default

    switch (conflict.type) {
      case 'concurrent-edit':
        // Can't auto-resolve conflicting edits
        strategy = 'council-review';
        break;

      case 'field-reversal':
        if (conflict.suspectedReason === 'Possible undo operation') {
          strategy = 'first-write-wins'; // Keep original
        }
        break;

      case 'unapproved-change':
        strategy = 'first-write-wins'; // Keep what was there before
        break;

      default:
        strategy = 'council-review';
    }

    return {
      strategy,
      reason: `${conflict.type}: ${conflict.severity} severity`,
      canAutoResolve: conflict.canAutoResolve || false,
      requiresApproval: strategy === 'council-review'
    };
  }

  /**
   * Apply resolution strategy
   */
  function applyResolution(glyph, conflict, strategy, resolver) {
    if (!conflict.detected) {
      return {
        success: false,
        error: 'No conflict to resolve'
      };
    }

    const changeLog = glyph.governance.changeLog;
    let updatedLog = [...changeLog];
    let action = 'none';

    switch (strategy) {
      case 'last-write-wins':
        // Keep current change, remove previous
        if (conflict.entries.length === 2) {
          updatedLog = changeLog.filter((_, i) => i !== conflict.entries[0]);
          action = 'remove-previous';
        }
        break;

      case 'first-write-wins':
        // Keep previous change, remove current
        if (conflict.entries.length === 2) {
          updatedLog = changeLog.filter((_, i) => i !== conflict.entries[1]);
          action = 'remove-current';
        }
        break;

      case 'merge':
        // Attempt to merge changes
        if (conflict.type === 'concurrent-edit') {
          // Create merged entry
          const merged = {
            timestamp: new Date().toISOString(),
            action: 'merged-edit',
            actor: 'system',
            details: `Merged edits from ${conflict.actors.join(' and ')}`,
            metadata: {
              mergedFrom: conflict.entries,
              field: conflict.field,
              values: conflict.values
            },
            approved: true,
            approvedBy: resolver
          };
          updatedLog = [
            ...changeLog.slice(0, conflict.entries[0]),
            merged,
            ...changeLog.slice(conflict.entries[1] + 1)
          ];
          action = 'merge-entries';
        }
        break;

      case 'council-review':
        // Escalate - no change to log yet
        return {
          success: true,
          action: 'escalate',
          message: 'Conflict escalated to governance council'
        };
    }

    if (action === 'none') {
      return {
        success: false,
        error: `Cannot apply strategy ${strategy} to ${conflict.type}`
      };
    }

    return {
      success: true,
      action,
      conflict,
      strategy,
      resolvedBy: resolver,
      resolvedAt: new Date().toISOString(),
      newChangeLog: updatedLog,
      removedEntries: action === 'remove-previous' ? [conflict.entries[0]] :
                      action === 'remove-current' ? [conflict.entries[1]] : [],
      message: `Conflict resolved using ${strategy} strategy`
    };
  }

  /**
   * Create conflict record
   */
  function createConflictRecord(conflict, resolution) {
    return {
      id: generateConflictId(),
      timestamp: new Date().toISOString(),
      type: conflict.type,
      severity: conflict.severity,
      entries: conflict.entries,
      description: conflict.description || conflict.type,
      resolution: {
        strategy: resolution.strategy,
        appliedAt: resolution.resolvedAt || null,
        appliedBy: resolution.resolvedBy || null,
        status: resolution.success ? 'resolved' : 'pending'
      },
      notes: resolution.message
    };
  }

  /**
   * Generate unique conflict ID
   */
  function generateConflictId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 9);
    return `CONF-${timestamp}-${random}`.toUpperCase();
  }

  /**
   * Get all conflicts in a glyph
   */
  function getAllConflicts(glyph) {
    const conflicts = [];
    const changeLog = glyph.governance.changeLog;

    for (let i = 1; i < changeLog.length; i++) {
      const conflict = analyzeConflict(glyph, i);
      if (conflict.detected) {
        conflicts.push(conflict);
      }
    }

    return conflicts;
  }

  /**
   * Check if glyph has unresolved conflicts
   */
  function hasUnresolvedConflicts(glyph) {
    const conflicts = getAllConflicts(glyph);
    return conflicts.length > 0;
  }

  /**
   * Get conflict impact score (0-1)
   */
  function getConflictImpact(conflict) {
    if (!conflict.detected) return 0;

    let score = 0;

    // Severity factor
    switch (conflict.severity) {
      case 'low': score += 0.2; break;
      case 'medium': score += 0.5; break;
      case 'high': score += 0.8; break;
      case 'critical': score += 1.0; break;
    }

    // Auto-resolvability factor
    if (conflict.canAutoResolve) {
      score *= 0.5;
    }

    return Math.min(1, score);
  }

  /**
   * Generate conflict report
   */
  function generateReport(glyph) {
    const conflicts = getAllConflicts(glyph);
    const criticalCount = conflicts.filter(c => c.severity === 'critical').length;
    const highCount = conflicts.filter(c => c.severity === 'high').length;

    const report = {
      glyphId: glyph.id,
      timestamp: new Date().toISOString(),
      summary: {
        totalConflicts: conflicts.length,
        critical: criticalCount,
        high: highCount,
        medium: conflicts.filter(c => c.severity === 'medium').length,
        low: conflicts.filter(c => c.severity === 'low').length
      },
      overallRisk: conflicts.length === 0 ? 'low' :
                   criticalCount > 0 ? 'critical' :
                   highCount > 0 ? 'high' : 'medium',
      conflicts: conflicts.map(c => ({
        type: c.type,
        severity: c.severity,
        suggestedResolution: suggestResolution(c).strategy,
        impact: getConflictImpact(c)
      })),
      recommendations: conflicts.length > 0 ?
        ['Review all conflicts before proceeding', 'Escalate critical conflicts to governance council'] :
        ['No conflicts detected', 'Glyph integrity is sound']
    };

    return report;
  }

  return {
    STRATEGIES,
    analyzeConflict,
    suggestResolution,
    applyResolution,
    createConflictRecord,
    generateConflictId,
    getAllConflicts,
    hasUnresolvedConflicts,
    getConflictImpact,
    generateReport
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CONFLICT_RESOLUTION };
}

if (typeof window !== 'undefined') {
  window.CONFLICT_RESOLUTION = CONFLICT_RESOLUTION;
}
