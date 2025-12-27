/**
 * LEDONOVA Glyph Activation System
 * Transform static glyph data into living civilization entities
 * Initialize all systems and bring glyphs online
 */

class GlyphActivationSystem {
  constructor(database, eventBus, stateManager, securityLayer, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.stateManager = stateManager;
    this.security = securityLayer;

    this.config = {
      starterXp: config.starterXp || 0,
      starterStage: config.starterStage || 1,
      starterCosmetics: config.starterCosmetics || ['skin-classic', 'title-awakened'],
      initialFriendsLimit: config.initialFriendsLimit || 500,
      initialLeaderboardTier: config.initialLeaderboardTier || 'bronze',
      activationEventEnabled: config.activationEventEnabled !== false,
      ...config
    };

    this.activationLog = [];
    this.activationMetrics = {
      totalActivated: 0,
      successfulActivations: 0,
      failedActivations: 0,
      averageActivationTime: 0
    };
  }

  /**
   * Initialize activation system
   */
  async initialize() {
    console.log('⚡ Initializing glyph activation system...');

    console.log('✓ Glyph activation system initialized');
    return true;
  }

  /**
   * Activate a single glyph
   */
  async activateGlyph(glyphId) {
    const startTime = Date.now();
    const activationId = `activation-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    console.log(`⚡ Activating glyph: ${glyphId}`);

    try {
      const glyphCollection = this.db.getCollection('glyphs');
      const glyph = await glyphCollection.findOne({ glyphId });

      if (!glyph) {
        throw new Error('Glyph not found');
      }

      if (glyph.state?.activated) {
        return {
          success: false,
          reason: 'Glyph already activated',
          glyphId
        };
      }

      // 1. Initialize governance state
      await this.initializeGovernance(glyphId);

      // 2. Initialize evolution progression
      await this.initializeEvolution(glyphId);

      // 3. Create leaderboard entries
      await this.registerLeaderboards(glyphId);

      // 4. Initialize achievement tracking
      await this.initializeAchievements(glyphId);

      // 5. Create quest progress
      await this.initializeQuests(glyphId);

      // 6. Setup social profile
      await this.initializeSocialProfile(glyphId);

      // 7. Grant starter cosmetics
      await this.grantStarterCosmetics(glyphId);

      // 8. Update main glyph state
      await glyphCollection.updateOne(
        { glyphId },
        {
          $set: {
            'state.activated': true,
            'state.activatedAt': new Date(),
            'state.activationId': activationId,
            'state.xp': this.config.starterXp,
            'state.stage': this.config.starterStage,
            'state.prestigeLevel': 0,
            'state.prestigeMultiplier': 1.0,
            'state.nextStageXp': this.calculateNextStageXp(this.config.starterStage),
            updatedAt: new Date()
          }
        }
      );

      // 9. Initialize state manager state
      await this.stateManager.applyChange(glyphId, {
        changeId: activationId,
        type: 'activation',
        data: {
          activatedAt: new Date(),
          stage: this.config.starterStage,
          cosmetics: this.config.starterCosmetics
        }
      });

      // 10. Emit activation event
      if (this.config.activationEventEnabled) {
        await this.eventBus.emit('glyph:activated', {
          glyphId,
          activationId,
          timestamp: new Date(),
          starterCosmetics: this.config.starterCosmetics
        });
      }

      // Log activation
      const activationTime = Date.now() - startTime;
      this.recordActivation({
        glyphId,
        activationId,
        success: true,
        duration: activationTime
      });

      console.log(`✓ Glyph activated: ${glyphId} (${activationTime}ms)`);

      return {
        success: true,
        glyphId,
        activationId,
        activatedAt: new Date(),
        cosmetics: this.config.starterCosmetics
      };
    } catch (error) {
      console.error(`✗ Activation failed for ${glyphId}:`, error);

      this.recordActivation({
        glyphId,
        activationId,
        success: false,
        error: error.message
      });

      return {
        success: false,
        glyphId,
        reason: error.message
      };
    }
  }

  /**
   * Initialize governance state
   */
  async initializeGovernance(glyphId) {
    const changesCollection = this.db.getCollection('changes');

    // Create genesis change (the activation itself)
    const genesisChange = {
      changeId: `genesis-${glyphId}-${Date.now()}`,
      glyphId,
      proposerId: glyphId,
      type: 'governance',
      title: 'Glyph Genesis',
      description: `Glyph ${glyphId} enters the civilization`,
      hash: this.security.hashValue(JSON.stringify({ glyphId, type: 'genesis' })),
      previousHash: null,
      approvals: { count: 1, approvers: ['SYSTEM'], threshold: 1 }, // Auto-approve genesis
      conflicts: [],
      status: 'approved',
      timestamp: new Date(),
      resolvedAt: new Date()
    };

    await changesCollection.insertOne(genesisChange);

    // Initialize glyph governance state
    const glyphCollection = this.db.getCollection('glyphs');
    await glyphCollection.updateOne(
      { glyphId },
      {
        $set: {
          'governance.changes': [genesisChange.changeId],
          'governance.approvalCount': 0,
          'governance.conflictCount': 0,
          'governance.resolutions': [],
          'governance.reputationScore': 0
        }
      }
    );
  }

  /**
   * Initialize evolution progression
   */
  async initializeEvolution(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');

    await glyphCollection.updateOne(
      { glyphId },
      {
        $set: {
          'evolution.phase': 1,
          'evolution.completedUpdates': 0,
          'evolution.failedUpdates': 0,
          'evolution.adaptationHistory': []
        }
      }
    );
  }

  /**
   * Register glyphs on all leaderboards
   */
  async registerLeaderboards(glyphId) {
    const leaderboardCollection = this.db.getCollection('leaderboards');

    const leaderboardTypes = ['xp', 'stage', 'constellation', 'steward', 'conflicts', 'net-worth', 'seasonal'];

    for (const type of leaderboardTypes) {
      const leaderboard = await leaderboardCollection.findOne({ type });

      if (leaderboard) {
        // Add entry
        const newEntry = {
          rank: leaderboard.entries.length + 1,
          glyphId,
          score: this.config.starterXp,
          tier: this.config.initialLeaderboardTier,
          previousRank: null,
          promoted: false,
          demoted: false,
          updatedAt: new Date()
        };

        await leaderboardCollection.updateOne(
          { type },
          { $push: { entries: newEntry } }
        );
      }
    }
  }

  /**
   * Initialize achievement tracking
   */
  async initializeAchievements(glyphId) {
    const achievementCollection = this.db.getCollection('achievements');

    // Award "First Awakening" achievement
    const firstAwakening = {
      achievementId: `achievement-${Date.now()}`,
      playerId: glyphId,
      achievementName: 'First Awakening',
      category: 'progression',
      rarity: 'common',
      points: 10,
      progress: 1,
      targetProgress: 1,
      unlockedAt: new Date(),
      reward: {
        xp: 50,
        cosmetic: 'title-awakened'
      }
    };

    await achievementCollection.insertOne(firstAwakening);

    // Update glyph
    const glyphCollection = this.db.getCollection('glyphs');
    await glyphCollection.updateOne(
      { glyphId },
      {
        $set: {
          'gamification.achievementCount': 1
        }
      }
    );
  }

  /**
   * Initialize quest progress
   */
  async initializeQuests(glyphId) {
    const questCollection = this.db.getCollection('questProgress');

    // Initialize first 5 daily quests
    const dailyQuests = [
      { questId: 'daily-1', title: 'First Quest', reward: 10 },
      { questId: 'daily-2', title: 'Explorer', reward: 15 },
      { questId: 'daily-3', title: 'Learner', reward: 20 },
      { questId: 'daily-4', title: 'Achiever', reward: 25 },
      { questId: 'daily-5', title: 'Master', reward: 30 }
    ];

    for (const quest of dailyQuests) {
      const progress = {
        progressId: `quest-progress-${glyphId}-${quest.questId}`,
        playerId: glyphId,
        questId: quest.questId,
        questType: 'daily',
        completed: false,
        completedAt: null,
        progress: 0,
        targetProgress: 1,
        reward: quest.reward,
        streakCount: 0,
        streakBonus: 0,
        lastCompletedAt: null
      };

      await questCollection.insertOne(progress);
    }

    // Initialize campaign chapter 1
    const chapter1 = {
      progressId: `chapter-${glyphId}-1`,
      playerId: glyphId,
      questId: 'campaign-chapter-1',
      questType: 'campaign',
      completed: false,
      completedAt: null,
      progress: 0,
      targetProgress: 1,
      reward: 100,
      campaignChapter: 1,
      choices: []
    };

    await questCollection.insertOne(chapter1);

    // Update glyph
    const glyphCollection = this.db.getCollection('glyphs');
    await glyphCollection.updateOne(
      { glyphId },
      {
        $set: {
          'gamification.questProgress': dailyQuests.map(q => q.questId),
          'gamification.dailyStreak': 0
        }
      }
    );
  }

  /**
   * Initialize social profile
   */
  async initializeSocialProfile(glyphId) {
    const friendshipCollection = this.db.getCollection('friendships');

    // Create initial friend list (empty)
    // Friends are added when user makes connections

    // Update glyph
    const glyphCollection = this.db.getCollection('glyphs');
    await glyphCollection.updateOne(
      { glyphId },
      {
        $set: {
          'gamification.friends': [],
          'gamification.friendRequests': [],
          'gamification.friendBonus': 0
        }
      }
    );
  }

  /**
   * Grant starter cosmetics
   */
  async grantStarterCosmetics(glyphId) {
    const cosmeticCollection = this.db.getCollection('cosmetics');

    for (const cosmeticId of this.config.starterCosmetics) {
      const cosmetic = {
        cosmeticId: `cosmetic-${glyphId}-${cosmeticId}`,
        playerId: glyphId,
        type: this.getCosmeticType(cosmeticId),
        name: this.getCosmeticName(cosmeticId),
        rarity: 'common',
        source: 'starter',
        equipped: true,
        equippedSlot: this.getCosmeticType(cosmeticId),
        unlockedAt: new Date()
      };

      await cosmeticCollection.insertOne(cosmetic);
    }
  }

  /**
   * Activate multiple glyphs (batch)
   */
  async activateGlyphs(glyphIds) {
    console.log(`⚡ Batch activating ${glyphIds.length} glyphs...`);

    const results = [];
    const activationStart = Date.now();

    for (const glyphId of glyphIds) {
      const result = await this.activateGlyph(glyphId);
      results.push(result);
    }

    const activationTime = Date.now() - activationStart;
    const successCount = results.filter(r => r.success).length;
    const failureCount = results.filter(r => !r.success).length;

    console.log(`✓ Batch activation complete: ${successCount} success, ${failureCount} failed (${activationTime}ms)`);

    return {
      total: results.length,
      successful: successCount,
      failed: failureCount,
      duration: activationTime,
      averagePerGlyph: (activationTime / results.length).toFixed(2) + 'ms',
      results
    };
  }

  /**
   * Get activation status
   */
  async getActivationStatus(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph) {
      return { exists: false };
    }

    return {
      glyphId,
      activated: glyph.state?.activated || false,
      activatedAt: glyph.state?.activatedAt || null,
      activationId: glyph.state?.activationId || null,
      stage: glyph.state?.stage || 0,
      xp: glyph.state?.xp || 0,
      achievements: glyph.gamification?.achievementCount || 0
    };
  }

  /**
   * Helper: Calculate next stage XP requirement
   */
  calculateNextStageXp(currentStage) {
    // Formula: 100 * stage^2
    return 100 * Math.pow(currentStage + 1, 2);
  }

  /**
   * Helper: Get cosmetic type
   */
  getCosmeticType(cosmeticId) {
    if (cosmeticId.includes('skin')) return 'skin';
    if (cosmeticId.includes('title')) return 'title';
    if (cosmeticId.includes('badge')) return 'badge';
    if (cosmeticId.includes('frame')) return 'frame';
    if (cosmeticId.includes('emote')) return 'emote';
    return 'skin'; // Default
  }

  /**
   * Helper: Get cosmetic display name
   */
  getCosmeticName(cosmeticId) {
    const names = {
      'skin-classic': 'Classic Glyph Skin',
      'title-awakened': 'The Awakened'
    };
    return names[cosmeticId] || cosmeticId;
  }

  /**
   * Record activation for analytics
   */
  recordActivation(data) {
    this.activationLog.push({
      timestamp: new Date(),
      ...data
    });

    if (data.success) {
      this.activationMetrics.successfulActivations++;
    } else {
      this.activationMetrics.failedActivations++;
    }

    this.activationMetrics.totalActivated++;

    if (data.duration) {
      const totalTime = (this.activationMetrics.averageActivationTime * (this.activationMetrics.totalActivated - 1)) + data.duration;
      this.activationMetrics.averageActivationTime = totalTime / this.activationMetrics.totalActivated;
    }

    // Keep only recent logs
    if (this.activationLog.length > 1000) {
      this.activationLog.shift();
    }
  }

  /**
   * Get activation metrics
   */
  getActivationMetrics() {
    const successRate = this.activationMetrics.totalActivated > 0
      ? (this.activationMetrics.successfulActivations / this.activationMetrics.totalActivated * 100).toFixed(2) + '%'
      : 'N/A';

    return {
      timestamp: new Date(),
      totalActivated: this.activationMetrics.totalActivated,
      successfulActivations: this.activationMetrics.successfulActivations,
      failedActivations: this.activationMetrics.failedActivations,
      successRate,
      averageActivationTime: this.activationMetrics.averageActivationTime.toFixed(2) + 'ms'
    };
  }

  /**
   * Get activation report
   */
  getActivationReport() {
    const recentActivations = this.activationLog.slice(-20);

    return {
      timestamp: new Date(),
      metrics: this.getActivationMetrics(),
      recentActivations,
      recommendations: [
        'Monitor activation failures',
        'Track cosmetic unlock rates',
        'Measure first-quest completion rate',
        'Track user retention post-activation'
      ]
    };
  }
}

module.exports = GlyphActivationSystem;
