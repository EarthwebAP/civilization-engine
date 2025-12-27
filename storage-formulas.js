/**
 * LEDONOVA Storage Formula Module — Phase 3
 * Computes persistence scores, evolution stages, and storage quotas
 *
 * Formulas:
 * - Persistence score: Pscore = α·vault + β·user + γ·system
 * - Evolution stage: Estage = floor(log2(XP + 1))
 * - Storage quota: SQ = base + (XP × quotaPerXP)
 * - Archive policy: based on access patterns
 */

const STORAGE_FORMULAS = (() => {
  // Coefficients for persistence score
  const PERSISTENCE_WEIGHTS = {
    vault: 0.6,        // α - canonical storage weight
    user: 0.25,        // β - user interaction weight
    system: 0.15       // γ - system metrics weight
  };

  // Storage quota configuration
  const STORAGE_QUOTA = {
    baseQuota: 100,           // Base KB
    quotaPerXP: 0.5,          // KB per XP
    maxQuota: 10000,          // Max KB
    archiveThreshold: 2,      // Years before archival
    deletionThreshold: 5      // Years before deletion
  };

  /**
   * Compute vault persistence (canonical storage)
   * Based on glyph score and integrity
   */
  function computeVaultPersistence(score, integrityScore = 100) {
    // Higher score = more persistent in vault
    const scoreFactor = (score / 86); // Normalize to max observed score
    const integrityFactor = integrityScore / 100;

    return Math.round(scoreFactor * integrityFactor * 100) / 100;
  }

  /**
   * Compute user persistence (user interaction)
   * Based on interaction count and recency
   */
  function computeUserPersistence(questCount = 0, viewCount = 0, daysSinceLastView = 999) {
    // Activity factor
    const totalActivity = questCount + Math.floor(viewCount / 5);
    const activityFactor = Math.min(1, totalActivity / 20);

    // Recency factor (exponential decay)
    const recencyFactor = Math.exp(-daysSinceLastView / 365);

    return Math.round((activityFactor + recencyFactor) / 2 * 100) / 100;
  }

  /**
   * Compute system persistence (system metrics)
   * Based on activation count and network importance
   */
  function computeSystemPersistence(activationCount = 0, networkDensity = 0) {
    // Activation factor
    const activationFactor = Math.min(1, activationCount / 100);

    // Network importance (how central to network)
    const networkFactor = networkDensity;

    return Math.round((activationFactor + networkFactor) / 2 * 100) / 100;
  }

  /**
   * Compute total persistence score
   * Pscore = α·vault + β·user + γ·system
   */
  function computePersistenceScore(vaultPersistence, userPersistence, systemPersistence) {
    const score = (PERSISTENCE_WEIGHTS.vault * vaultPersistence) +
                  (PERSISTENCE_WEIGHTS.user * userPersistence) +
                  (PERSISTENCE_WEIGHTS.system * systemPersistence);

    return Math.round(score * 100) / 100;
  }

  /**
   * Compute evolution stage from experience points
   * Formula: Estage = floor(log2(XP + 1))
   * XP = activations + (quests × 2) + (constellations × 3) + (days × 0.1)
   */
  function computeEvolutionStage(activationCount = 0, questCount = 0, constellationCount = 0, daysSinceCreation = 0) {
    // Compute total XP
    const activationXP = activationCount * 1;
    const questXP = questCount * 2;
    const constellationXP = constellationCount * 3;
    const dayXP = Math.floor(daysSinceCreation * 0.1);

    const totalXP = activationXP + questXP + constellationXP + dayXP;

    // Compute stage
    const stage = Math.floor(Math.log2(totalXP + 1));

    return stage;
  }

  /**
   * Compute storage quota based on XP
   * SQ = baseQuota + (XP × quotaPerXP), capped at maxQuota
   */
  function computeStorageQuota(totalXP = 0) {
    const quota = STORAGE_QUOTA.baseQuota + (totalXP * STORAGE_QUOTA.quotaPerXP);
    return Math.min(quota, STORAGE_QUOTA.maxQuota);
  }

  /**
   * Compute evolution thresholds
   * Returns stage and progression to next stage
   */
  function computeEvolutionThresholds(currentStage) {
    // XP required for current stage
    const xpForStage = Math.pow(2, currentStage) - 1;

    // XP required for next stage
    const xpForNextStage = Math.pow(2, currentStage + 1) - 1;

    // Progress to next stage (0-1)
    const xpInStage = xpForNextStage - xpForStage;

    return {
      currentStage,
      xpRequiredForCurrent: xpForStage,
      xpRequiredForNext: xpForNextStage,
      xpToNextLevel: xpInStage,
      nextStageThreshold: xpForNextStage
    };
  }

  /**
   * Determine archival status based on access patterns
   * Returns archival recommendation
   */
  function determineArchivalStatus(daysSinceLastAccess, accessCount) {
    const archiveThreshold = STORAGE_QUOTA.archiveThreshold * 365;
    const deleteThreshold = STORAGE_QUOTA.deletionThreshold * 365;

    if (daysSinceLastAccess > deleteThreshold) {
      return {
        status: "delete",
        recommendation: "Archive and consider deletion",
        priority: "high"
      };
    } else if (daysSinceLastAccess > archiveThreshold) {
      return {
        status: "archive",
        recommendation: "Move to cold storage",
        priority: "medium"
      };
    } else {
      return {
        status: "active",
        recommendation: "Keep in active storage",
        priority: "low"
      };
    }
  }

  /**
   * Apply storage formulas to all glyphs
   * Computes persistence scores, evolution stages, quotas
   */
  function applyStorageFormulas(glyphs) {
    console.log('[Storage] Computing storage metrics for 600 glyphs...');

    const currentDate = new Date();

    const enhanced = glyphs.map(glyph => {
      const { storage, activation, praw } = glyph;
      const { system } = storage;

      // Get metrics from glyph
      const activationCount = system.activationCount || 0;
      const questCount = system.questCount || 0;
      const constellationCount = storage.user.constellations?.length || 0;
      const createdDate = new Date(storage.canonical.created);
      const daysSinceCreation = Math.floor((currentDate - createdDate) / (1000 * 60 * 60 * 24));

      // Compute vault persistence
      const vaultPersistence = computeVaultPersistence(praw.P + praw.R + praw.A + praw.W);

      // Compute user persistence (default: minimal for new glyphs)
      const userPersistence = computeUserPersistence(questCount, system.viewCount || 0, daysSinceCreation);

      // Compute system persistence
      const systemPersistence = computeSystemPersistence(
        activationCount,
        glyph.routing?.networkDensity || 0
      );

      // Compute persistence score
      const persistenceScore = computePersistenceScore(vaultPersistence, userPersistence, systemPersistence);

      // Compute XP
      const totalXP = (activationCount * 1) + (questCount * 2) + (constellationCount * 3) + Math.floor(daysSinceCreation * 0.1);

      // Compute evolution stage
      const evolutionStage = computeEvolutionStage(activationCount, questCount, constellationCount, daysSinceCreation);

      // Compute evolution thresholds
      const evolutionThresholds = computeEvolutionThresholds(evolutionStage);

      // Compute storage quota
      const storageQuota = computeStorageQuota(totalXP);

      // Compute archival status
      const archivalStatus = determineArchivalStatus(daysSinceCreation, system.accessLog?.length || 0);

      // Compute storage usage (estimate)
      const estimatedUsage = Math.min(JSON.stringify(glyph).length / 1024, storageQuota);

      return {
        ...glyph,
        storage: {
          canonical: storage.canonical,
          user: storage.user,
          system: {
            ...system,
            activationCount,
            questCount,
            constellationCount,
            daysSinceCreation
          },
          persistence: {
            vaultFactor: Math.round(vaultPersistence * 100) / 100,
            userFactor: Math.round(userPersistence * 100) / 100,
            systemFactor: Math.round(systemPersistence * 100) / 100,
            totalScore: Math.round(persistenceScore * 100) / 100
          },
          evolution: {
            totalXP: totalXP,
            currentStage: evolutionStage,
            ...evolutionThresholds,
            stageProgress: Math.round((totalXP - evolutionThresholds.xpRequiredForCurrent) / evolutionThresholds.xpToNextLevel * 100) / 100
          },
          quota: {
            allocated: Math.round(storageQuota),
            used: Math.round(estimatedUsage),
            percentUsed: Math.round((estimatedUsage / storageQuota) * 100)
          },
          archival: archivalStatus,
          persistenceScore: Math.round(persistenceScore * 100) / 100
        }
      };
    });

    console.log('[Storage] ✓ Storage formulas applied to all glyphs');
    return enhanced;
  }

  return {
    computeVaultPersistence,
    computeUserPersistence,
    computeSystemPersistence,
    computePersistenceScore,
    computeEvolutionStage,
    computeStorageQuota,
    computeEvolutionThresholds,
    determineArchivalStatus,
    applyStorageFormulas,
    PERSISTENCE_WEIGHTS,
    STORAGE_QUOTA
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { STORAGE_FORMULAS };
}

if (typeof window !== 'undefined') {
  window.STORAGE_FORMULAS = STORAGE_FORMULAS;
}
