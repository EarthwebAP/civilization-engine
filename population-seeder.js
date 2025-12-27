/**
 * LEDONOVA Population Seeder
 * Bootstrap civilization with Genesis Glyphs, initial guilds, and leaderboards
 * Seeds 100-1000 glyphs with varied progression states
 */

class PopulationSeeder {
  constructor(database, eventBus, glyphActivation, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.glyphActivation = glyphActivation;

    this.config = {
      minGenesisGlyphs: config.minGenesisGlyphs || 100,
      maxGenesisGlyphs: config.maxGenesisGlyphs || 1000,
      initialGuilds: config.initialGuilds || 20,
      seed: config.seed || Math.random(),
      distributionStrategy: config.distributionStrategy || 'exponential', // exponential, linear, normal
      ...config
    };

    this.seedingLog = [];
    this.seedingMetrics = {
      glyphsCreated: 0,
      guildsCreated: 0,
      leaderboardsPopulated: 0,
      totalTime: 0
    };
  }

  /**
   * Initialize seeder
   */
  async initialize() {
    console.log('🌱 Initializing population seeder...');
    console.log('✓ Population seeder initialized');
    return true;
  }

  /**
   * Seed civilization with Genesis Glyphs
   */
  async seedCivilization(glyphCount = 500) {
    const startTime = Date.now();
    console.log(`🌱 Seeding civilization with ${glyphCount} Genesis Glyphs...`);

    try {
      const glyphCollection = this.db.getCollection('glyphs');

      // Generate glyph distribution
      const distribution = this.generateGlyphDistribution(glyphCount);

      let createdCount = 0;
      const genesisGlyphs = [];

      for (let i = 0; i < glyphCount; i++) {
        const glyphId = `genesis-glyph-${i + 1}`;
        const xp = distribution[i].xp;
        const stage = distribution[i].stage;

        const glyph = {
          glyphId,
          name: `Genesis ${i + 1}`,
          description: `An early denizen of LEDONOVA (seed: ${i})`,
          data: {
            content: [],
            metadata: { role: 'genesis', seedIndex: i },
            formulas: []
          },
          state: {
            xp,
            stage,
            nextStageXp: this.calculateNextStageXp(stage),
            prestigeLevel: 0,
            prestigeMultiplier: 1.0,
            activated: true,
            activatedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000) // Random time in past 30 days
          },
          governance: {
            changes: [],
            approvalCount: Math.floor(Math.random() * 10),
            conflictCount: Math.floor(Math.random() * 2),
            resolutions: [],
            reputationScore: Math.floor(Math.random() * 100)
          },
          evolution: {
            phase: Math.min(stage, 7),
            completedUpdates: stage,
            failedUpdates: 0,
            adaptationHistory: []
          },
          gamification: {
            questProgress: [],
            dailyStreak: Math.floor(Math.random() * 30),
            achievementCount: Math.floor(Math.random() * 10),
            leaderboardRank: Math.floor(Math.random() * glyphCount)
          },
          auditLog: [],
          version: 1,
          createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
          updatedAt: new Date(),
          lastBackupAt: new Date()
        };

        await glyphCollection.insertOne(glyph);
        genesisGlyphs.push(glyph);
        createdCount++;

        if ((i + 1) % 50 === 0) {
          console.log(`  → Created ${i + 1} glyphs...`);
        }
      }

      this.seedingMetrics.glyphsCreated = createdCount;

      // Populate leaderboards
      await this.populateLeaderboards(genesisGlyphs);

      // Create initial guilds
      const guildCount = await this.createInitialGuilds(Math.min(this.config.initialGuilds, Math.floor(glyphCount / 10)));

      this.seedingMetrics.guildsCreated = guildCount;

      const totalTime = Date.now() - startTime;
      this.seedingMetrics.totalTime = totalTime;

      console.log(`✓ Civilization seeding complete:`);
      console.log(`  • ${createdCount} Genesis Glyphs created`);
      console.log(`  • ${guildCount} guilds formed`);
      console.log(`  • Leaderboards populated`);
      console.log(`  • Total time: ${(totalTime / 1000).toFixed(2)}s`);

      return {
        success: true,
        glyphsCreated: createdCount,
        guildsCreated: guildCount,
        duration: totalTime
      };
    } catch (error) {
      console.error('Seeding failed:', error);
      return {
        success: false,
        reason: error.message
      };
    }
  }

  /**
   * Generate glyph XP/stage distribution
   */
  generateGlyphDistribution(count) {
    const distribution = [];

    for (let i = 0; i < count; i++) {
      let xp, stage;

      if (this.config.distributionStrategy === 'exponential') {
        // Most glyphs have low XP, few have high XP
        const percentile = Math.pow(Math.random(), 2); // Skew toward low
        const maxXp = 1000000;
        xp = Math.floor(maxXp * percentile);
      } else if (this.config.distributionStrategy === 'linear') {
        // Evenly distributed
        xp = Math.floor((Math.random() * 1000000));
      } else {
        // Normal distribution (bell curve)
        xp = this.normalRandom(500000, 250000);
      }

      stage = Math.max(1, Math.floor((Math.log(xp + 1) / Math.log(100)) + 1));

      distribution.push({ xp, stage });
    }

    return distribution;
  }

  /**
   * Populate leaderboards with genesis glyphs
   */
  async populateLeaderboards(glyphs) {
    const leaderboardCollection = this.db.getCollection('leaderboards');
    const types = ['xp', 'stage', 'constellation', 'steward'];

    for (const type of types) {
      const entries = glyphs.map((glyph, index) => ({
        rank: index + 1,
        glyphId: glyph.glyphId,
        score: type === 'xp' ? glyph.state.xp : (type === 'stage' ? glyph.state.stage : Math.random() * 100),
        tier: this.calculateTier(glyph.state.xp),
        previousRank: null,
        promoted: false,
        demoted: false,
        updatedAt: new Date()
      }));

      // Sort by score descending
      entries.sort((a, b) => b.score - a.score);

      // Update ranks after sort
      entries.forEach((entry, index) => {
        entry.rank = index + 1;
      });

      const leaderboard = {
        leaderboardId: `leaderboard-${type}-genesis`,
        type,
        season: 1,
        entries,
        lastUpdated: new Date(),
        resetAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      };

      await leaderboardCollection.insertOne(leaderboard);
    }

    this.seedingMetrics.leaderboardsPopulated = types.length;
  }

  /**
   * Create initial guilds
   */
  async createInitialGuilds(count) {
    const guildCollection = this.db.getCollection('guilds');
    const glyphCollection = this.db.getCollection('glyphs');

    const allGlyphs = await glyphCollection.find({}).limit(count * 20).toArray(); // Get plenty of glyphs

    let guildsCreated = 0;

    for (let i = 0; i < count; i++) {
      const leaderGlyphId = allGlyphs[i * 20].glyphId;

      // Select random members
      const memberIndices = [];
      for (let j = 0; j < 20; j++) {
        if (i * 20 + j < allGlyphs.length) {
          memberIndices.push(i * 20 + j);
        }
      }

      const members = memberIndices.map(idx => ({
        glyphId: allGlyphs[idx].glyphId,
        role: idx === (i * 20) ? 'leader' : (Math.random() < 0.2 ? 'officer' : 'member'),
        joinedAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        contribution: Math.floor(Math.random() * 10000),
        xpContribution: Math.floor(Math.random() * 100000)
      }));

      const guild = {
        guildId: `genesis-guild-${i + 1}`,
        name: `Genesis Guild ${i + 1}`,
        description: `One of the founding guilds of LEDONOVA`,
        leaderGlyphId,
        members,
        perks: [
          { name: 'XP Boost', bonus: 0.05, type: 'xp' }
        ],
        treasury: {
          totalXp: Math.floor(Math.random() * 1000000),
          totalGold: Math.floor(Math.random() * 100000),
          contributors: members.map(m => m.glyphId)
        },
        guildLevel: Math.floor(Math.random() * 10) + 1,
        guildWars: [],
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)
      };

      await guildCollection.insertOne(guild);
      guildsCreated++;

      if ((i + 1) % 5 === 0) {
        console.log(`  → Created ${i + 1} guilds...`);
      }
    }

    return guildsCreated;
  }

  /**
   * Helper: Calculate tier from XP
   */
  calculateTier(xp) {
    if (xp >= 500000) return 'diamond';
    if (xp >= 250000) return 'platinum';
    if (xp >= 100000) return 'gold';
    if (xp >= 25000) return 'silver';
    return 'bronze';
  }

  /**
   * Helper: Calculate next stage XP
   */
  calculateNextStageXp(stage) {
    return 100 * Math.pow(stage + 1, 2);
  }

  /**
   * Helper: Normal random distribution
   */
  normalRandom(mean = 0, stdev = 1) {
    const u = 0.5 - Math.random();
    const v = 0.5 - Math.random();
    const z = Math.sqrt(-2.0 * Math.log(Math.abs(u))) * Math.cos(2.0 * Math.PI * v);
    return Math.floor(mean + z * stdev);
  }

  /**
   * Get seeding statistics
   */
  getSeedingStats() {
    return {
      timestamp: new Date(),
      glyphsCreated: this.seedingMetrics.glyphsCreated,
      guildsCreated: this.seedingMetrics.guildsCreated,
      leaderboardsPopulated: this.seedingMetrics.leaderboardsPopulated,
      totalTime: (this.seedingMetrics.totalTime / 1000).toFixed(2) + 's',
      averageTimePerGlyph: (this.seedingMetrics.totalTime / this.seedingMetrics.glyphsCreated).toFixed(2) + 'ms'
    };
  }

  /**
   * Reset all seed data
   */
  async resetSeedData() {
    const glyphCollection = this.db.getCollection('glyphs');
    const guildCollection = this.db.getCollection('guilds');
    const leaderboardCollection = this.db.getCollection('leaderboards');

    // Delete genesis glyphs
    await glyphCollection.deleteMany({ 'data.metadata.role': 'genesis' });

    // Delete genesis guilds
    await guildCollection.deleteMany({ guildId: { $regex: 'genesis-guild' } });

    // Delete genesis leaderboards
    await leaderboardCollection.deleteMany({ leaderboardId: { $regex: 'genesis' } });

    console.log('✓ Seed data reset');

    return { success: true };
  }
}

module.exports = PopulationSeeder;
