/**
 * LEDONOVA Evolution Rule Monitor — Phase 4
 * Monitors evolution triggers and applies rule updates
 *
 * Evolution driven by:
 * - Quest completion: +2 XP
 * - Activation events: +0.5 XP (×2-3 based on mode)
 * - Constellation membership: +3 XP (×1.2 if > 10 members)
 * - Daily interaction: +1 XP per day
 */

const EVOLUTION_MONITOR = (() => {
  // Evolution thresholds and stage definitions
  const EVOLUTION_STAGES = {
    0: { name: 'Emergence', xpRequired: 0, xpNext: 1, unlocks: ['basic_view'] },
    1: { name: 'Awakening', xpRequired: 1, xpNext: 3, unlocks: ['interaction', 'notes'] },
    2: { name: 'Resonance', xpRequired: 3, xpNext: 7, unlocks: ['quests', 'constellation_view'] },
    3: { name: 'Activation', xpRequired: 7, xpNext: 15, unlocks: ['constellation_create', 'sharing'] },
    4: { name: 'Harmonization', xpRequired: 15, xpNext: 31, unlocks: ['advanced_metrics', 'timeline_view'] },
    5: { name: 'Crystallization', xpRequired: 31, xpNext: 63, unlocks: ['editing', 'bulk_operations'] },
    6: { name: 'Apotheosis', xpRequired: 63, xpNext: 127, unlocks: ['creation', 'governance'] },
    7: { name: 'Transcendence', xpRequired: 127, xpNext: 255, unlocks: ['all'] }
  };

  // XP sources and multipliers
  const XP_SOURCES = {
    'quest-completion': { base: 2, multipliers: { easy: 0.7, normal: 1.0, hard: 1.5, expert: 2.0 } },
    'activation-event': { base: 0.5, multipliers: { dormant: 0.5, present: 1.0, resonant: 2.0, overdrive: 3.0 } },
    'constellation-join': { base: 3, multipliers: { small: 1.0, medium: 1.1, large: 1.2, massive: 1.5 } },
    'daily-interaction': { base: 1, multipliers: { consistent: 1.0, streak_week: 1.2, streak_month: 1.5 } },
    'achievement-unlock': { base: 5, multipliers: { rare: 2.0, epic: 3.0 } }
  };

  /**
   * Calculate current stage from XP
   */
  function calculateStage(xp) {
    for (let stage = 7; stage >= 0; stage--) {
      if (xp >= EVOLUTION_STAGES[stage].xpRequired) {
        return stage;
      }
    }
    return 0;
  }

  /**
   * Get stage info
   */
  function getStageInfo(stage) {
    if (!EVOLUTION_STAGES[stage]) {
      return null;
    }

    return EVOLUTION_STAGES[stage];
  }

  /**
   * Calculate progress to next stage
   */
  function getStageProgress(xp) {
    const currentStage = calculateStage(xp);
    const stageInfo = EVOLUTION_STAGES[currentStage];
    const nextStageInfo = EVOLUTION_STAGES[currentStage + 1];

    if (!nextStageInfo) {
      return {
        stage: currentStage,
        current: xp,
        nextRequired: null,
        progress: 1.0,
        progressPercent: 100,
        maxStage: true
      };
    }

    const xpInStage = xp - stageInfo.xpRequired;
    const xpToNext = nextStageInfo.xpRequired - stageInfo.xpRequired;
    const progress = xpInStage / xpToNext;

    return {
      stage: currentStage,
      stageName: stageInfo.name,
      current: xp,
      stageStart: stageInfo.xpRequired,
      nextRequired: nextStageInfo.xpRequired,
      xpInStage,
      xpToNext,
      progress: Math.min(1.0, progress),
      progressPercent: Math.round(Math.min(100, progress * 100)),
      maxStage: false
    };
  }

  /**
   * Apply XP gain from an event
   */
  function applyXPGain(glyph, eventType, metadata = {}) {
    if (!XP_SOURCES[eventType]) {
      return {
        success: false,
        error: `Unknown XP source: ${eventType}`
      };
    }

    const source = XP_SOURCES[eventType];
    let multiplier = 1.0;

    // Get multiplier based on metadata
    if (metadata.difficulty && source.multipliers[metadata.difficulty]) {
      multiplier = source.multipliers[metadata.difficulty];
    } else if (metadata.mode && source.multipliers[metadata.mode]) {
      multiplier = source.multipliers[metadata.mode];
    } else if (metadata.size && source.multipliers[metadata.size]) {
      multiplier = source.multipliers[metadata.size];
    } else if (metadata.streak && source.multipliers[metadata.streak]) {
      multiplier = source.multipliers[metadata.streak];
    }

    const xpGained = source.base * multiplier;
    const previousXP = glyph.storage.evolution.totalXP || 0;
    const newXP = previousXP + xpGained;

    const previousStage = calculateStage(previousXP);
    const newStage = calculateStage(newXP);
    const staged = newStage > previousStage;

    // Get unlocked features
    const unlockedFeatures = [];
    if (staged) {
      const newStageInfo = EVOLUTION_STAGES[newStage];
      unlockedFeatures.push(...newStageInfo.unlocks);
    }

    const updated = {
      ...glyph,
      storage: {
        ...glyph.storage,
        evolution: {
          ...glyph.storage.evolution,
          totalXP: newXP,
          currentStage: newStage
        }
      }
    };

    return {
      success: true,
      glyph: updated,
      xpGained: Math.round(xpGained * 100) / 100,
      previousXP,
      newXP,
      staged,
      stageTransition: staged ? { from: previousStage, to: newStage } : null,
      unlockedFeatures: staged ? unlockedFeatures : []
    };
  }

  /**
   * Check if glyph has unlocked a feature
   */
  function hasFeature(glyph, feature) {
    const currentStage = glyph.storage.evolution.currentStage || 0;
    const stageInfo = EVOLUTION_STAGES[currentStage];

    if (!stageInfo) return false;
    return stageInfo.unlocks.includes(feature) || stageInfo.unlocks.includes('all');
  }

  /**
   * Get all features available at current stage
   */
  function getAvailableFeatures(glyph) {
    const currentStage = glyph.storage.evolution.currentStage || 0;
    const features = new Set();

    for (let stage = 0; stage <= currentStage; stage++) {
      EVOLUTION_STAGES[stage].unlocks.forEach(f => features.add(f));
    }

    return Array.from(features);
  }

  /**
   * Calculate evolution bonuses
   */
  function getEvolutionBonus(glyph) {
    const stage = glyph.storage.evolution.currentStage || 0;

    return {
      stage,
      stageName: EVOLUTION_STAGES[stage]?.name || 'Unknown',
      bonuses: {
        activationMultiplier: 1.0 + (stage * 0.1),
        persistenceMultiplier: 1.0 + (stage * 0.05),
        xpMultiplier: 1.0 + (stage * 0.15),
        questRewardMultiplier: 1.0 + (stage * 0.2)
      }
    };
  }

  /**
   * Monitor glyph for evolution triggers
   */
  function monitorTriggers(glyph, events = []) {
    const triggers = [];

    events.forEach(event => {
      const result = applyXPGain(glyph, event.type, event.metadata || {});

      if (result.success) {
        triggers.push({
          event,
          xpGained: result.xpGained,
          staged: result.staged,
          stageTransition: result.stageTransition,
          unlockedFeatures: result.unlockedFeatures
        });

        // Update glyph for next event
        glyph = result.glyph;
      }
    });

    return {
      success: triggers.length > 0,
      triggers,
      finalGlyph: glyph,
      totalXPGained: triggers.reduce((sum, t) => sum + t.xpGained, 0)
    };
  }

  /**
   * Generate evolution report
   */
  function generateReport(glyph) {
    const xp = glyph.storage.evolution.totalXP || 0;
    const stage = glyph.storage.evolution.currentStage || 0;
    const progress = getStageProgress(xp);
    const bonus = getEvolutionBonus(glyph);
    const features = getAvailableFeatures(glyph);

    return {
      glyphId: glyph.id,
      glyphName: glyph.name,
      timestamp: new Date().toISOString(),
      evolution: {
        totalXP: xp,
        currentStage: stage,
        stageName: EVOLUTION_STAGES[stage]?.name || 'Unknown',
        progress,
        bonus
      },
      features: {
        available: features,
        count: features.length,
        nextFeatures: stage < 7 ? EVOLUTION_STAGES[stage + 1]?.unlocks : []
      },
      recommendations: generateRecommendations(glyph)
    };
  }

  /**
   * Generate recommendations for user
   */
  function generateRecommendations(glyph) {
    const stage = glyph.storage.evolution.currentStage || 0;
    const xp = glyph.storage.evolution.totalXP || 0;
    const nextStage = EVOLUTION_STAGES[stage + 1];

    const recommendations = [];

    if (stage < 7) {
      const xpNeeded = nextStage.xpRequired - xp;
      recommendations.push(`Earn ${xpNeeded} more XP to reach ${nextStage.name}`);
    }

    if (!hasFeature(glyph, 'quests') && stage < 2) {
      recommendations.push('Complete interactions to unlock quests');
    }

    if (!hasFeature(glyph, 'constellation_create') && stage < 3) {
      recommendations.push('Advance to Activation stage to create constellations');
    }

    if (stage === 7) {
      recommendations.push('Maximum evolution reached! You have unlocked all features.');
    }

    return recommendations;
  }

  /**
   * Get evolution statistics across all glyphs
   */
  function getStatistics(glyphs) {
    const stats = {
      totalGlyphs: glyphs.length,
      byStage: {},
      averageXP: 0,
      totalXP: 0,
      maxXP: 0,
      minXP: Infinity
    };

    for (let stage = 0; stage <= 7; stage++) {
      stats.byStage[stage] = 0;
    }

    glyphs.forEach(g => {
      const xp = g.storage.evolution.totalXP || 0;
      const stage = g.storage.evolution.currentStage || 0;

      stats.byStage[stage]++;
      stats.totalXP += xp;
      stats.maxXP = Math.max(stats.maxXP, xp);
      stats.minXP = Math.min(stats.minXP, xp);
    });

    stats.averageXP = glyphs.length > 0 ? stats.totalXP / glyphs.length : 0;
    if (stats.minXP === Infinity) stats.minXP = 0;

    return stats;
  }

  return {
    EVOLUTION_STAGES,
    XP_SOURCES,
    calculateStage,
    getStageInfo,
    getStageProgress,
    applyXPGain,
    hasFeature,
    getAvailableFeatures,
    getEvolutionBonus,
    monitorTriggers,
    generateReport,
    generateRecommendations,
    getStatistics
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EVOLUTION_MONITOR };
}

if (typeof window !== 'undefined') {
  window.EVOLUTION_MONITOR = EVOLUTION_MONITOR;
}
