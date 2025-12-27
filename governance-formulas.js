/**
 * LEDONOVA Governance Formula Module — Phase 3
 * Implements governance rules, conflict resolution, and evolution enforcement
 *
 * Formulas:
 * - Integrity score: Iscore = vault_integrity + change_acceptance + audit_compliance
 * - Conflict resolution: based on threshold and council rules
 * - Evolution rules: XP gains from quests, activations, constellations
 */

const GOVERNANCE_FORMULAS = (() => {
  // Governance constants
  const GOVERNANCE_DEFAULTS = {
    initialIntegrityScore: 100,
    conflictThreshold: 0.5,
    changeApprovalWeight: 0.7,
    auditComplianceWeight: 0.3
  };

  // Evolution rules (XP multipliers)
  const EVOLUTION_RULES = {
    questCompletion: 2,        // XP per quest
    activationEvent: 0.5,      // XP per activation
    constellationAdd: 3,       // XP per constellation joined
    daysSinceCreation: 0.1     // XP per day
  };

  // Access control roles
  const ACCESS_ROLES = {
    public: { read: true, write: false, admin: false },
    viewer: { read: true, write: false, admin: false },
    editor: { read: true, write: true, admin: false },
    steward: { read: true, write: true, admin: true }
  };

  /**
   * Validate change log entry format
   * Returns true if entry is valid
   */
  function validateChangeLogEntry(entry) {
    const required = ['timestamp', 'action', 'actor', 'details', 'approved'];
    return required.every(field => field in entry) &&
           typeof entry.timestamp === 'string' &&
           typeof entry.action === 'string' &&
           typeof entry.approved === 'boolean';
  }

  /**
   * Add change log entry (append-only)
   * Returns updated change log
   */
  function addChangeLogEntry(currentLog, action, actor, details, approved = false) {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      actor,
      details,
      approved
    };

    if (!validateChangeLogEntry(entry)) {
      throw new Error('Invalid change log entry');
    }

    return [...currentLog, entry];
  }

  /**
   * Compute integrity score based on governance metrics
   * Formula: Iscore = α·vault + β·changes + γ·audit
   */
  function computeIntegrityScore(vaultIntegrity = 100, changeAcceptance = 1.0, auditCompliance = 1.0) {
    const vaultScore = vaultIntegrity * 0.5;
    const changeScore = (changeAcceptance * 100) * 0.3;
    const auditScore = (auditCompliance * 100) * 0.2;

    return Math.round(vaultScore + changeScore + auditScore);
  }

  /**
   * Compute change acceptance rate (0-1)
   * Based on ratio of approved to total changes
   */
  function computeChangeAcceptance(changeLog) {
    if (changeLog.length === 0) return 1.0;

    const approved = changeLog.filter(e => e.approved).length;
    const total = changeLog.length;

    return approved / total;
  }

  /**
   * Compute audit compliance (0-1)
   * Based on audit log completeness
   */
  function computeAuditCompliance(auditLog, changeCount) {
    if (changeCount === 0) return 1.0;

    // Expect roughly 1-2 audit entries per major change
    const expectedAudits = changeCount * 1.5;
    const actual = auditLog.length;

    return Math.min(1.0, actual / expectedAudits);
  }

  /**
   * Detect conflicts in change log
   * Returns conflicts if detected
   */
  function detectConflicts(changeLog) {
    const conflicts = [];

    // Check for conflicting actions
    for (let i = 1; i < changeLog.length; i++) {
      const prev = changeLog[i - 1];
      const current = changeLog[i];

      // Check for reversed actions (edit then delete)
      if (prev.action === 'edit' && current.action === 'delete') {
        conflicts.push({
          type: 'action-reversal',
          entries: [i - 1, i],
          severity: 'medium'
        });
      }

      // Check for conflicting edits by different actors
      if (prev.action === 'edit' && current.action === 'edit' &&
          prev.actor !== current.actor &&
          (new Date(current.timestamp) - new Date(prev.timestamp)) < 60000) { // Within 1 minute
        conflicts.push({
          type: 'concurrent-edit',
          entries: [i - 1, i],
          severity: 'high',
          actors: [prev.actor, current.actor]
        });
      }
    }

    return conflicts;
  }

  /**
   * Resolve conflict using governance council rules
   * Returns resolution recommendation
   */
  function resolveConflict(conflict, threshold = 0.5) {
    let severity = 0;

    switch (conflict.type) {
      case 'action-reversal':
        severity = 0.4;
        break;
      case 'concurrent-edit':
        severity = 0.8;
        break;
      default:
        severity = 0.5;
    }

    const requiresCouncil = severity > threshold;

    return {
      conflict: conflict.type,
      severity,
      requiresCouncilReview: requiresCouncil,
      recommendation: requiresCouncil ?
        "Escalate to governance council for review" :
        "Auto-resolve: Keep most recent entry"
    };
  }

  /**
   * Validate access control permission
   * Returns true if action is allowed
   */
  function validateAccessControl(accessControl, userRole, action = 'read') {
    // Determine effective role
    let effectiveRole = 'public';

    if (userRole === 'steward' && accessControl.stewards?.includes(userRole)) {
      effectiveRole = 'steward';
    } else if (userRole === 'editor' && accessControl.editors?.includes(userRole)) {
      effectiveRole = 'editor';
    } else if (accessControl.viewers !== 'all' && !accessControl.viewers?.includes(userRole)) {
      effectiveRole = 'public';
    }

    const role = ACCESS_ROLES[effectiveRole] || ACCESS_ROLES.public;

    switch (action) {
      case 'read':
        return role.read;
      case 'write':
        return role.write;
      case 'admin':
        return role.admin;
      default:
        return false;
    }
  }

  /**
   * Compute XP gains from interaction
   * Multiple sources: quests, activations, constellations, time
   */
  function computeXPGain(interactionType, metadata = {}) {
    let xp = 0;

    switch (interactionType) {
      case 'quest-completion':
        xp = EVOLUTION_RULES.questCompletion;
        if (metadata.difficulty === 'hard') xp *= 1.5;
        if (metadata.difficulty === 'easy') xp *= 0.7;
        break;

      case 'activation-event':
        xp = EVOLUTION_RULES.activationEvent;
        if (metadata.modeLevel === 'resonant') xp *= 2;
        if (metadata.modeLevel === 'overdrive') xp *= 3;
        break;

      case 'constellation-join':
        xp = EVOLUTION_RULES.constellationAdd;
        if (metadata.constellationSize > 10) xp *= 1.2;
        break;

      case 'daily-bonus':
        xp = 1;
        break;

      default:
        xp = 0;
    }

    return Math.round(xp * 100) / 100;
  }

  /**
   * Create audit log entry
   * Records actions for accountability
   */
  function createAuditEntry(action, actor, glyphId, details = '') {
    return {
      timestamp: new Date().toISOString(),
      action,
      actor,
      glyphId,
      details,
      hash: generateAuditHash(action + actor + glyphId + details)
    };
  }

  /**
   * Generate simple hash for audit entry
   */
  function generateAuditHash(input) {
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  /**
   * Apply governance formulas to all glyphs
   * Computes integrity scores, conflict checks, evolution rules
   */
  function applyGovernanceFormulas(glyphs) {
    console.log('[Governance] Computing governance metrics for 600 glyphs...');

    const enhanced = glyphs.map(glyph => {
      const { governance, storage, activation, routing } = glyph;

      // Compute change acceptance
      const changeAcceptance = computeChangeAcceptance(governance.changeLog);

      // Compute audit compliance
      const auditCompliance = computeAuditCompliance(governance.auditLog, governance.changeLog.length);

      // Compute integrity score
      const integrityScore = computeIntegrityScore(
        governance.integrityScore,
        changeAcceptance,
        auditCompliance
      );

      // Detect conflicts
      const conflicts = detectConflicts(governance.changeLog);

      // Compute XP from storage
      const totalXP = (storage.evolution?.totalXP || 0);

      // Compute evolution rule application
      const evolutionQuestXP = (storage.system.questCount || 0) * EVOLUTION_RULES.questCompletion;
      const evolutionActivationXP = (storage.system.activationCount || 0) * EVOLUTION_RULES.activationEvent;
      const evolutionConstellationXP = (storage.user.constellations?.length || 0) * EVOLUTION_RULES.constellationAdd;
      const evolutionDayXP = (storage.system.daysSinceCreation || 0) * EVOLUTION_RULES.daysSinceCreation;

      const totalEvolvedXP = evolutionQuestXP + evolutionActivationXP + evolutionConstellationXP + evolutionDayXP;

      return {
        ...glyph,
        governance: {
          accessControl: governance.accessControl,
          changeLog: governance.changeLog,
          lineageSignature: governance.lineageSignature,
          integrityScore: Math.min(100, integrityScore),
          auditLog: governance.auditLog,
          conflicts,
          metrics: {
            changeAcceptance: Math.round(changeAcceptance * 100) / 100,
            auditCompliance: Math.round(auditCompliance * 100) / 100,
            changeLogLength: governance.changeLog.length,
            auditLogLength: governance.auditLog.length
          },
          conflictResolution: {
            ...governance.conflictResolution,
            activeConflicts: conflicts.length,
            resolutions: conflicts.map(c => resolveConflict(c, governance.conflictResolution.threshold))
          },
          evolutionRules: {
            ...EVOLUTION_RULES,
            appliedXP: {
              questCompletion: evolutionQuestXP,
              activationEvent: evolutionActivationXP,
              constellationAdd: evolutionConstellationXP,
              daysSinceCreation: evolutionDayXP,
              total: totalEvolvedXP
            }
          },
          lastModified: governance.changeLog.length > 0 ?
            governance.changeLog[governance.changeLog.length - 1].timestamp :
            governance.changeLog[0]?.timestamp || null
        }
      };
    });

    console.log('[Governance] ✓ Governance formulas applied to all glyphs');
    return enhanced;
  }

  return {
    validateChangeLogEntry,
    addChangeLogEntry,
    computeIntegrityScore,
    computeChangeAcceptance,
    computeAuditCompliance,
    detectConflicts,
    resolveConflict,
    validateAccessControl,
    computeXPGain,
    createAuditEntry,
    applyGovernanceFormulas,
    GOVERNANCE_DEFAULTS,
    EVOLUTION_RULES,
    ACCESS_ROLES
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GOVERNANCE_FORMULAS };
}

if (typeof window !== 'undefined') {
  window.GOVERNANCE_FORMULAS = GOVERNANCE_FORMULAS;
}
