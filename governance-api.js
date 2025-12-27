/**
 * LEDONOVA Governance API — Phase 4
 * Unified API for all governance operations
 *
 * Endpoints:
 * - glyph operations (read, edit, interact)
 * - approval workflows (submit, review, approve)
 * - evolution tracking (gain XP, stage up)
 * - audit & reporting (logs, analytics)
 */

const GOVERNANCE_API = (() => {
  // API request/response types
  const OPERATIONS = {
    EDIT_GLYPH: 'edit',
    INTERACT: 'interact',
    CREATE_QUEST: 'create_quest',
    COMPLETE_QUEST: 'complete_quest',
    JOIN_CONSTELLATION: 'join_constellation',
    ACTIVATION_EVENT: 'activation_event'
  };

  /**
   * Execute glyph edit operation
   */
  function editGlyph(glyph, user, updates, governanceEngine, rbac) {
    // Check access
    const access = rbac.checkAccess(user, glyph, 'edit');
    if (!access.allowed) {
      return {
        success: false,
        error: access.reason
      };
    }

    // Create change record
    const change = governanceEngine.createChangeRecord(
      glyph.id,
      'edited',
      user.userId,
      `Updated fields: ${Object.keys(updates).join(', ')}`,
      { updates }
    );

    // Apply change
    const result = governanceEngine.applyChange(glyph, change);

    if (!result.success) {
      return {
        success: false,
        error: result.error
      };
    }

    // Apply updates to glyph
    const updated = { ...result.updated };
    Object.keys(updates).forEach(key => {
      updated[key] = updates[key];
    });

    return {
      success: true,
      operation: 'edit_glyph',
      glyphId: glyph.id,
      changHash: change.hash,
      updated,
      change
    };
  }

  /**
   * Execute interaction operation
   */
  function interact(glyph, user, rbac, evolutionMonitor) {
    // Check access
    const access = rbac.checkAccess(user, glyph, 'interact');
    if (!access.allowed) {
      return {
        success: false,
        error: access.reason
      };
    }

    // Award daily XP
    const xpResult = evolutionMonitor.applyXPGain(glyph, 'daily-interaction');

    if (!xpResult.success) {
      return {
        success: false,
        error: xpResult.error
      };
    }

    return {
      success: true,
      operation: 'interact',
      glyphId: glyph.id,
      userId: user.userId,
      xpGained: xpResult.xpGained,
      staged: xpResult.staged,
      unlockedFeatures: xpResult.unlockedFeatures,
      updated: xpResult.glyph
    };
  }

  /**
   * Complete quest operation
   */
  function completeQuest(glyph, user, questId, difficulty = 'normal', governanceEngine, evolutionMonitor, rbac) {
    // Check access
    const access = rbac.checkAccess(user, glyph, 'interact');
    if (!access.allowed) {
      return {
        success: false,
        error: access.reason
      };
    }

    // Create change record
    const change = governanceEngine.createChangeRecord(
      glyph.id,
      'quest_completed',
      user.userId,
      `Completed quest ${questId}`,
      { questId, difficulty }
    );

    // Apply change
    const changeResult = governanceEngine.applyChange(glyph, change);
    if (!changeResult.success) {
      return {
        success: false,
        error: changeResult.error
      };
    }

    let updated = changeResult.updated;

    // Award XP
    const xpResult = evolutionMonitor.applyXPGain(updated, 'quest-completion', { difficulty });

    if (!xpResult.success) {
      return {
        success: false,
        error: xpResult.error
      };
    }

    updated = xpResult.glyph;

    return {
      success: true,
      operation: 'complete_quest',
      glyphId: glyph.id,
      questId,
      xpGained: xpResult.xpGained,
      staged: xpResult.staged,
      change,
      updated
    };
  }

  /**
   * Join constellation operation
   */
  function joinConstellation(glyph, user, constellationId, constellationSize = 1, governanceEngine, evolutionMonitor, rbac) {
    // Check access
    const access = rbac.checkAccess(user, glyph, 'interact');
    if (!access.allowed) {
      return {
        success: false,
        error: access.reason
      };
    }

    // Create change record
    const change = governanceEngine.createChangeRecord(
      glyph.id,
      'constellation_joined',
      user.userId,
      `Joined constellation ${constellationId}`,
      { constellationId }
    );

    // Apply change
    let updated = governanceEngine.applyChange(glyph, change).updated;

    // Update storage
    if (!updated.storage.user.constellations) {
      updated.storage.user.constellations = [];
    }
    updated.storage.user.constellations.push(constellationId);

    // Award XP (with size bonus)
    const sizeBonus = constellationSize > 10 ? 'large' : constellationSize > 5 ? 'medium' : 'small';
    const xpResult = evolutionMonitor.applyXPGain(updated, 'constellation-join', { size: sizeBonus });

    if (!xpResult.success) {
      return {
        success: false,
        error: xpResult.error
      };
    }

    updated = xpResult.glyph;

    return {
      success: true,
      operation: 'join_constellation',
      glyphId: glyph.id,
      constellationId,
      xpGained: xpResult.xpGained,
      staged: xpResult.staged,
      change,
      updated
    };
  }

  /**
   * Activation event operation
   */
  function activationEvent(glyph, mode = 'present', governanceEngine, evolutionMonitor) {
    // Create change record
    const change = governanceEngine.createChangeRecord(
      glyph.id,
      'activation_event',
      'system',
      `Activation event in ${mode} mode`,
      { mode }
    );

    // Apply change
    let updated = governanceEngine.applyChange(glyph, change).updated;

    // Award XP based on mode
    const xpResult = evolutionMonitor.applyXPGain(updated, 'activation-event', { mode });

    if (!xpResult.success) {
      return {
        success: false,
        error: xpResult.error
      };
    }

    updated = xpResult.glyph;

    return {
      success: true,
      operation: 'activation_event',
      glyphId: glyph.id,
      mode,
      xpGained: xpResult.xpGained,
      staged: xpResult.staged,
      change,
      updated
    };
  }

  /**
   * Request approval for edit
   */
  function requestApproval(glyph, change, stewardWorkflows) {
    const workflow = stewardWorkflows.createWorkflow(glyph.id, change, 'medium');

    return {
      success: true,
      workflow,
      message: 'Approval request created. Awaiting steward review.'
    };
  }

  /**
   * Submit steward review
   */
  function submitReview(workflow, stewardId, decision, comments, stewardWorkflows) {
    const result = stewardWorkflows.submitReview(workflow, stewardId, decision, comments);

    return result;
  }

  /**
   * Get glyph access status
   */
  function getAccessStatus(glyph, user, rbac) {
    const access = rbac.checkAccess(user, glyph, 'read');

    return {
      glyphId: glyph.id,
      userId: user.userId,
      userRole: user.role,
      canRead: rbac.checkAccess(user, glyph, 'read').allowed,
      canInteract: rbac.checkAccess(user, glyph, 'interact').allowed,
      canEdit: rbac.checkAccess(user, glyph, 'edit').allowed,
      canApprove: rbac.checkAccess(user, glyph, 'approve').allowed,
      details: access
    };
  }

  /**
   * Get glyph evolution status
   */
  function getEvolutionStatus(glyph, evolutionMonitor) {
    return evolutionMonitor.generateReport(glyph);
  }

  /**
   * Get glyph governance status
   */
  function getGovernanceStatus(glyph, conflictResolution) {
    const conflicts = conflictResolution.getAllConflicts(glyph);

    return {
      glyphId: glyph.id,
      integrity: glyph.governance.integrityScore,
      changeCount: glyph.governance.changeLog.length,
      pendingChanges: glyph.governance.changeLog.filter(c => !c.approved).length,
      conflicts: {
        count: conflicts.length,
        details: conflicts
      },
      accessControl: glyph.governance.accessControl,
      lastModified: glyph.governance.lastModified
    };
  }

  /**
   * Batch operation processor
   */
  function processBatch(glyphs, operations, user, engines) {
    const results = [];
    const errors = [];

    operations.forEach((op, idx) => {
      try {
        let result;

        switch (op.type) {
          case 'interact':
            result = interact(glyphs[idx], user, engines.rbac, engines.evolution);
            break;
          case 'complete_quest':
            result = completeQuest(glyphs[idx], user, op.questId, op.difficulty, engines.governance, engines.evolution, engines.rbac);
            break;
          case 'join_constellation':
            result = joinConstellation(glyphs[idx], user, op.constellationId, op.size, engines.governance, engines.evolution, engines.rbac);
            break;
          default:
            result = { success: false, error: `Unknown operation: ${op.type}` };
        }

        if (result.success) {
          results.push(result);
        } else {
          errors.push({
            index: idx,
            operation: op.type,
            error: result.error
          });
        }
      } catch (e) {
        errors.push({
          index: idx,
          operation: op.type,
          error: e.message
        });
      }
    });

    return {
      totalOperations: operations.length,
      successful: results.length,
      failed: errors.length,
      results,
      errors
    };
  }

  return {
    OPERATIONS,
    editGlyph,
    interact,
    completeQuest,
    joinConstellation,
    activationEvent,
    requestApproval,
    submitReview,
    getAccessStatus,
    getEvolutionStatus,
    getGovernanceStatus,
    processBatch
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GOVERNANCE_API };
}

if (typeof window !== 'undefined') {
  window.GOVERNANCE_API = GOVERNANCE_API;
}
