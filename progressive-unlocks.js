/**
 * LEDONOVA Progressive Feature Unlocks
 * Gate features by progression to prevent overwhelming new users
 * Features unlock as players progress through stages
 */

class ProgressiveUnlocks {
  constructor(database, config = {}) {
    this.db = database;

    this.config = {
      trackUnlocks: config.trackUnlocks !== false,
      enableNotifications: config.enableNotifications !== false,
      ...config
    };

    // Feature unlock gates by stage
    this.featureGates = {
      day1: {
        stage: 1,
        features: ['quests', 'xp-tracking', 'leaderboards'],
        description: 'Day 1: First Steps'
      },
      day3: {
        stage: 2,
        features: ['achievements', 'cosmetics', 'customization'],
        description: 'Day 3: Personal Expression'
      },
      day7: {
        stage: 4,
        features: ['guilds', 'trading', 'collaboration'],
        description: 'Day 7: Community'
      },
      day14: {
        stage: 8,
        features: ['guild-wars', 'advanced-trading', 'tournaments'],
        description: 'Day 14: Competition'
      },
      day30: {
        stage: 16,
        features: ['prestige-reset', 'seasonal-events', 'full-governance'],
        description: 'Day 30: Mastery'
      },
      endgame: {
        stage: 32,
        features: ['ml-recommendations', 'advanced-analytics', 'world-events'],
        description: 'Endgame: Evolution'
      }
    };

    // Track unlocks per glyph
    this.unlockHistory = new Map();
  }

  /**
   * Initialize unlock system
   */
  async initialize() {
    console.log('🔓 Initializing progressive feature unlocks...');
    console.log('✓ Progressive unlock system initialized');
    return true;
  }

  /**
   * Check what features are unlocked for glyph
   */
  async getUnlockedFeatures(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return { glyphId, unlocked: [], locked: [] };
    }

    const stage = glyph.state?.stage || 1;
    const unlockedFeatures = [];
    const lockedFeatures = [];

    for (const [key, gate] of Object.entries(this.featureGates)) {
      if (stage >= gate.stage) {
        unlockedFeatures.push(...gate.features);
      } else {
        lockedFeatures.push(...gate.features);
      }
    }

    // Deduplicate
    const unique Unlocked = [...new Set(unlockedFeatures)];
    const uniqueLocked = [...new Set(lockedFeatures)];

    return {
      glyphId,
      stage,
      unlockedFeatures: uniqueUnlocked,
      lockedFeatures: uniqueLocked,
      nextUnlockAt: this.getNextUnlockStage(stage)
    };
  }

  /**
   * Check if feature is unlocked
   */
  async isFeatureUnlocked(glyphId, featureName) {
    const unlockedData = await this.getUnlockedFeatures(glyphId);
    return unlockedData.unlockedFeatures.includes(featureName);
  }

  /**
   * Get next unlock information
   */
  getNextUnlockStage(currentStage) {
    let nextStage = null;
    let nextFeatures = [];
    let nextDescription = null;

    for (const [key, gate] of Object.entries(this.featureGates)) {
      if (gate.stage > currentStage) {
        if (!nextStage || gate.stage < nextStage) {
          nextStage = gate.stage;
          nextFeatures = gate.features;
          nextDescription = gate.description;
        }
      }
    }

    if (!nextStage) {
      return {
        unlocked: true,
        message: 'All features unlocked!'
      };
    }

    return {
      nextStage,
      nextFeatures,
      description: nextDescription,
      stagesRemaining: nextStage - currentStage
    };
  }

  /**
   * Track unlock event
   */
  async recordUnlock(glyphId, features, stage) {
    if (!this.unlockHistory.has(glyphId)) {
      this.unlockHistory.set(glyphId, []);
    }

    const unlock = {
      features,
      stage,
      unlockedAt: new Date()
    };

    this.unlockHistory.get(glyphId).push(unlock);
  }

  /**
   * Get unlock progression for UI
   */
  async getUnlockProgression(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return { glyphId, progression: [] };
    }

    const stage = glyph.state?.stage || 1;
    const progression = [];

    for (const [key, gate] of Object.entries(this.featureGates)) {
      const isUnlocked = stage >= gate.stage;
      const percentage = Math.min(100, (stage / gate.stage) * 100);

      progression.push({
        milestone: key,
        stage: gate.stage,
        description: gate.description,
        features: gate.features,
        unlocked: isUnlocked,
        progress: percentage.toFixed(0) + '%'
      });
    }

    return {
      glyphId,
      currentStage: stage,
      progression
    };
  }

  /**
   * Check for new unlocks on stage up
   */
  async checkForNewUnlocks(glyphId, newStage) {
    const previousUnlocked = await this.getUnlockedFeatures(glyphId);

    // Simulate glyph stage increase for checking
    const tempCollection = this.db.getCollection('glyphs');
    const currentGlyph = await tempCollection.findOne({ glyphId });
    const oldStage = currentGlyph.state.stage;

    // Manually check what's newly unlocked
    const newlyUnlocked = [];

    for (const [key, gate] of Object.entries(this.featureGates)) {
      // Feature unlocks at this gate's stage
      if (newStage >= gate.stage && oldStage < gate.stage) {
        newlyUnlocked.push({
          features: gate.features,
          milestone: key,
          description: gate.description
        });
      }
    }

    if (newlyUnlocked.length > 0) {
      await this.recordUnlock(glyphId, newlyUnlocked.flatMap(u => u.features), newStage);

      return {
        unlocked: true,
        newUnlocks: newlyUnlocked,
        notification: `Stage up! New features unlocked: ${newlyUnlocked.flatMap(u => u.features).join(', ')}`
      };
    }

    return {
      unlocked: false,
      newUnlocks: []
    };
  }

  /**
   * Get unlock milestone descriptions
   */
  getUnlockDescriptions() {
    return {
      day1: {
        title: 'Day 1: First Steps',
        description: 'You\'ve awakened in LEDONOVA. Learn to complete quests and track your progress on the leaderboard.',
        unlocks: ['quests', 'xp-tracking', 'leaderboards']
      },
      day3: {
        title: 'Day 3: Personal Expression',
        description: 'Customize your appearance with cosmetics and start building your unique identity.',
        unlocks: ['achievements', 'cosmetics', 'customization']
      },
      day7: {
        title: 'Day 7: Community',
        description: 'Join guilds, trade with others, and collaborate on challenges.',
        unlocks: ['guilds', 'trading', 'collaboration']
      },
      day14: {
        title: 'Day 14: Competition',
        description: 'Test your guild in epic wars and compete in tournaments.',
        unlocks: ['guild-wars', 'advanced-trading', 'tournaments']
      },
      day30: {
        title: 'Day 30: Mastery',
        description: 'Reset and prestige, shape seasonal events, and gain full governance powers.',
        unlocks: ['prestige-reset', 'seasonal-events', 'full-governance']
      },
      endgame: {
        title: 'Endgame: Evolution',
        description: 'Access ML-driven recommendations, advanced analytics, and world events.',
        unlocks: ['ml-recommendations', 'advanced-analytics', 'world-events']
      }
    };
  }

  /**
   * Get unlock stats
   */
  getUnlockStats() {
    let totalUnlocks = 0;
    const uniqueGlyphsWithUnlocks = this.unlockHistory.size;

    for (const glyphUnlocks of this.unlockHistory.values()) {
      totalUnlocks += glyphUnlocks.length;
    }

    return {
      timestamp: new Date(),
      glyphsTracked: uniqueGlyphsWithUnlocks,
      totalUnlockEvents: totalUnlocks,
      totalFeatureGates: Object.keys(this.featureGates).length,
      totalFeatures: Object.values(this.featureGates).reduce((sum, gate) => sum + gate.features.length, 0)
    };
  }
}

module.exports = ProgressiveUnlocks;
