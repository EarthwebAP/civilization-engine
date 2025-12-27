/**
 * LEDONOVA Civilization Seeder
 * Populates test environment with realistic civilization data
 * Creates glyphs, guilds, trades, governance, and more
 */

class CivilizationSeeder {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      glyphCount: config.glyphCount || 500,
      guildCount: config.guildCount || 20,
      tradeCount: config.tradeCount || 1000,
      questProgressCount: config.questProgressCount || 5000,
      achievementCount: config.achievementCount || 2000,
      proposalCount: config.proposalCount || 10,
      ...config
    };

    // Name generators
    this.glyphNamePrefixes = ['Echo', 'Aether', 'Lux', 'Solace', 'Zenith', 'Arcane', 'Nova', 'Cipher', 'Prism', 'Stellar'];
    this.glyphNameSuffixes = ['ix', 'on', 'ae', 'us', 'or', 'id', 'ex', 'ian', 'ith', 'an'];

    this.guildNames = [
      'Celestial Order', 'Eternal Syndicate', 'Phoenix Rising', 'Midnight Vanguard',
      'Diamond Dynasty', 'Arcane Brotherhood', 'Shadow Council', 'Golden Realm',
      'Silver Storm', 'Crimson Legion', 'Emerald Covenant', 'Sapphire Alliance',
      'Thunder Collective', 'Mystic Circle', 'Iron Fortitude', 'Crystal Nexus',
      'Stellar Horizon', 'Obsidian Ascendancy', 'Radiant Assembly', 'Void Walkers'
    ];

    this.questNames = [
      'Explore {{location}}',
      'Defeat {{count}} enemies',
      'Collect {{item}}',
      'Trade with {{count}} merchants',
      'Reach stage {{stage}}',
      'Earn {{amount}} gold',
      'Complete {{count}} quests',
      'Unlock {{achievement}}'
    ];

    this.achievementNames = [
      'First Steps', 'Adventurer', 'Quest Master', 'Social Butterfly',
      'Trading Tycoon', 'Guild Leader', 'Governance Expert', 'Legend',
      'Prestige Master', 'Seasonal Champion', 'Collector', 'Philanthropist'
    ];

    this.seededData = {
      glyphs: [],
      guilds: [],
      trades: [],
      quests: [],
      achievements: [],
      proposals: [],
      votes: []
    };
  }

  /**
   * Main seeding function
   */
  async seed() {
    console.log(`
╔════════════════════════════════════════════════════════════════╗
║           LEDONOVA CIVILIZATION SEEDER                         ║
║              Populating Test Environment                        ║
╚════════════════════════════════════════════════════════════════╝
    `);

    try {
      console.log(`\n📋 SEEDING PLAN`);
      console.log(`  • Glyphs: ${this.config.glyphCount}`);
      console.log(`  • Guilds: ${this.config.guildCount}`);
      console.log(`  • Trades: ${this.config.tradeCount}`);
      console.log(`  • Quest Progress: ${this.config.questProgressCount}`);
      console.log(`  • Achievements: ${this.config.achievementCount}`);
      console.log(`  • Proposals: ${this.config.proposalCount}`);

      console.log(`\n🎮 PHASE 1: Seeding Glyphs`);
      await this.seedGlyphs();

      console.log(`\n🏛️  PHASE 2: Seeding Guilds`);
      await this.seedGuilds();

      console.log(`\n💰 PHASE 3: Seeding Trades`);
      await this.seedTrades();

      console.log(`\n⚔️  PHASE 4: Seeding Quests`);
      await this.seedQuestProgress();

      console.log(`\n🏆 PHASE 5: Seeding Achievements`);
      await this.seedAchievements();

      console.log(`\n🔗 PHASE 6: Creating Friendships`);
      await this.seedFriendships();

      console.log(`\n⚖️  PHASE 7: Seeding Governance`);
      await this.seedGovernance();

      console.log(`\n📊 PHASE 8: Seeding Analytics Data`);
      await this.seedAnalyticsData();

      console.log(`\n📈 PHASE 9: Building Leaderboards`);
      await this.buildLeaderboards();

      return this.generateReport();
    } catch (error) {
      console.error('❌ Seeding failed:', error.message);
      throw error;
    }
  }

  /**
   * Seed glyphs with varied progression
   */
  async seedGlyphs() {
    const glyphCollection = this.db.getCollection('glyphs');

    // Distribution: 50% beginners, 30% intermediate, 15% advanced, 5% experts
    const distributions = [
      { label: 'Beginner', count: Math.floor(this.config.glyphCount * 0.50), xpRange: [0, 10000], stageRange: [1, 5] },
      { label: 'Intermediate', count: Math.floor(this.config.glyphCount * 0.30), xpRange: [10000, 100000], stageRange: [5, 15] },
      { label: 'Advanced', count: Math.floor(this.config.glyphCount * 0.15), xpRange: [100000, 500000], stageRange: [15, 30] },
      { label: 'Expert', count: Math.floor(this.config.glyphCount * 0.05), xpRange: [500000, 2000000], stageRange: [30, 100] }
    ];

    let glyphId = 1;

    for (const distribution of distributions) {
      for (let i = 0; i < distribution.count; i++) {
        const xp = this.randomRange(...distribution.xpRange);
        const stage = this.randomRange(...distribution.stageRange);
        const prestige = Math.floor(xp / 1000000);

        const glyph = {
          glyphId: `glyph-${String(glyphId).padStart(6, '0')}`,
          glyphName: this.generateGlyphName(),
          state: {
            xp,
            stage,
            prestige,
            activated: true,
            constellation: this.randomElement(['Aurora', 'Nebula', 'Solaris', 'Aether', 'Zenith']),
            lastActivity: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000))
          },
          gamification: {
            questsCompleted: Math.floor(xp / 100),
            achievementCount: this.randomRange(5, Math.min(100, stage * 3)),
            friendCount: this.randomRange(0, 50),
            guildMembership: Math.random() > 0.3 ? true : false,
            loginStreak: this.randomRange(0, 30),
            cosmetics: this.generateCosmeticList()
          },
          stats: {
            totalPlaytime: Math.floor(xp / 10),
            averageSessionLength: this.randomRange(30, 300),
            preferredQuestType: this.randomElement(['exploration', 'challenge', 'social', 'economic']),
            tradesCompleted: this.randomRange(0, 50)
          },
          createdAt: new Date(Date.now() - this.randomRange(30 * 24 * 60 * 60 * 1000, 365 * 24 * 60 * 60 * 1000)),
          updatedAt: new Date()
        };

        this.seededData.glyphs.push(glyph);
        glyphId++;
      }

      console.log(`  ✅ ${distribution.label}: ${distribution.count} glyphs`);
    }

    // Insert into database
    await glyphCollection.insertMany(this.seededData.glyphs);
    console.log(`  ✅ Total: ${this.seededData.glyphs.length} glyphs seeded`);
  }

  /**
   * Seed guilds with members
   */
  async seedGuilds() {
    const guildCollection = this.db.getCollection('guilds');

    for (let i = 0; i < this.config.guildCount; i++) {
      const memberCount = this.randomRange(10, 500);
      const members = this.selectRandomGlyphs(memberCount);

      const guild = {
        guildId: `guild-${String(i + 1).padStart(4, '0')}`,
        name: this.guildNames[i % this.guildNames.length],
        description: `Guild dedicated to ${this.randomElement(['war', 'trading', 'exploration', 'community'])}`,
        leader: members[0],
        members: members.map(glyph => ({
          glyphId: glyph.glyphId,
          joinedAt: new Date(Date.now() - this.randomRange(0, 180 * 24 * 60 * 60 * 1000)),
          role: members.indexOf(glyph) === 0 ? 'leader' : this.randomElement(['officer', 'member', 'recruit'])
        })),
        treasury: {
          totalXp: this.randomRange(100000, 10000000),
          gold: this.randomRange(50000, 500000)
        },
        guildLevel: this.randomRange(1, 20),
        wars: this.generateGuildWars(),
        createdAt: new Date(Date.now() - this.randomRange(30 * 24 * 60 * 60 * 1000, 365 * 24 * 60 * 60 * 1000)),
        updatedAt: new Date()
      };

      this.seededData.guilds.push(guild);
    }

    await guildCollection.insertMany(this.seededData.guilds);
    console.log(`  ✅ ${this.config.guildCount} guilds seeded`);
  }

  /**
   * Seed trades
   */
  async seedTrades() {
    const tradeCollection = this.db.getCollection('trades');
    const items = ['Legendary Sword', 'Rare Helmet', 'Enchanted Staff', 'Shield of Valor', 'Boots of Speed'];

    for (let i = 0; i < this.config.tradeCount; i++) {
      const seller = this.randomElement(this.seededData.glyphs);
      const buyer = this.randomElement(this.seededData.glyphs);

      if (seller.glyphId === buyer.glyphId) continue;

      const trade = {
        tradeId: `trade-${i}`,
        sellerId: seller.glyphId,
        buyerId: buyer.glyphId,
        itemId: this.randomElement(items),
        quantity: this.randomRange(1, 10),
        price: this.randomRange(100, 50000),
        totalPrice: 0, // Will be calculated
        status: this.randomElement(['completed', 'pending', 'cancelled']),
        completedAt: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000)),
        createdAt: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000))
      };

      trade.totalPrice = trade.quantity * trade.price;
      this.seededData.trades.push(trade);
    }

    await tradeCollection.insertMany(this.seededData.trades);
    console.log(`  ✅ ${this.config.tradeCount} trades seeded`);
  }

  /**
   * Seed quest progress
   */
  async seedQuestProgress() {
    const questCollection = this.db.getCollection('questProgress');

    for (let i = 0; i < this.config.questProgressCount; i++) {
      const glyph = this.randomElement(this.seededData.glyphs);

      const quest = {
        questId: `quest-${i}`,
        glyphId: glyph.glyphId,
        questType: this.randomElement(['exploration', 'challenge', 'social', 'economic', 'seasonal']),
        title: this.questNames[i % this.questNames.length],
        progress: this.randomRange(0, 100),
        completed: Math.random() > 0.3,
        reward: this.randomRange(10, 100),
        timeSpent: this.randomRange(60, 3600),
        completedAt: Math.random() > 0.3 ? new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000)) : null,
        createdAt: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000))
      };

      this.seededData.quests.push(quest);
    }

    await questCollection.insertMany(this.seededData.quests);
    console.log(`  ✅ ${this.config.questProgressCount} quest progress entries seeded`);
  }

  /**
   * Seed achievements
   */
  async seedAchievements() {
    const achievementCollection = this.db.getCollection('achievements');

    let achievementId = 0;
    for (let i = 0; i < this.config.achievementCount; i++) {
      const glyph = this.randomElement(this.seededData.glyphs);

      const achievement = {
        achievementId: achievementId++,
        glyphId: glyph.glyphId,
        achievementTitle: this.randomElement(this.achievementNames),
        description: 'Achievement earned through gameplay',
        rarity: this.randomElement(['common', 'rare', 'epic', 'legendary']),
        unlockedAt: new Date(Date.now() - this.randomRange(0, 365 * 24 * 60 * 60 * 1000)),
        xpReward: this.randomRange(10, 1000)
      };

      this.seededData.achievements.push(achievement);
    }

    await achievementCollection.insertMany(this.seededData.achievements);
    console.log(`  ✅ ${this.config.achievementCount} achievements seeded`);
  }

  /**
   * Seed friendships
   */
  async seedFriendships() {
    const friendshipCollection = this.db.getCollection('friendships');
    const friendships = new Map();

    // Create friendships (10-20% of glyphs are friends)
    for (const glyph of this.seededData.glyphs) {
      if (Math.random() > 0.85) continue;

      const friendCount = this.randomRange(1, 10);
      const friends = this.selectRandomGlyphs(friendCount)
        .map(g => g.glyphId)
        .filter(id => id !== glyph.glyphId);

      if (friends.length > 0) {
        friendships.set(glyph.glyphId, {
          glyphId: glyph.glyphId,
          friends,
          createdAt: new Date(),
          updatedAt: new Date()
        });
      }
    }

    if (friendships.size > 0) {
      await friendshipCollection.insertMany(Array.from(friendships.values()));
      console.log(`  ✅ ${friendships.size} glyph friendships created`);
    }
  }

  /**
   * Seed governance data
   */
  async seedGovernance() {
    const changesCollection = this.db.getCollection('changes');
    const votesCollection = this.db.getCollection('votes');

    const proposalTypes = ['constitutional', 'economic', 'feature', 'guild'];
    const proposals = [];

    for (let i = 0; i < this.config.proposalCount; i++) {
      const proposer = this.randomElement(this.seededData.glyphs);

      const proposal = {
        changeId: `proposal-${i}`,
        proposerId: proposer.glyphId,
        type: this.randomElement(proposalTypes),
        title: `Proposal ${i + 1}`,
        description: `This is a ${proposalTypes[i % proposalTypes.length]} proposal`,
        status: this.randomElement(['active', 'passed', 'failed', 'pending']),
        votesYes: this.randomRange(10, 500),
        votesNo: this.randomRange(0, 300),
        createdAt: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000)),
        endsAt: new Date(Date.now() + this.randomRange(0, 7 * 24 * 60 * 60 * 1000))
      };

      proposals.push(proposal);
      this.seededData.proposals.push(proposal);
    }

    await changesCollection.insertMany(proposals);

    // Create votes
    const votes = [];
    for (const proposal of proposals) {
      const voterCount = this.randomRange(10, 100);
      const voters = this.selectRandomGlyphs(voterCount);

      for (const voter of voters) {
        votes.push({
          changeId: proposal.changeId,
          glyphId: voter.glyphId,
          vote: Math.random() > 0.3 ? 'yes' : 'no',
          weight: 1 + (Math.random() * 2),
          createdAt: new Date(Date.now() - this.randomRange(0, 7 * 24 * 60 * 60 * 1000))
        });
      }
    }

    if (votes.length > 0) {
      await votesCollection.insertMany(votes);
      this.seededData.votes = votes;
    }

    console.log(`  ✅ ${proposals.length} proposals with ${votes.length} votes seeded`);
  }

  /**
   * Seed analytics data
   */
  async seedAnalyticsData() {
    const auditTrailCollection = this.db.getCollection('auditTrail');

    const actions = ['quest-completed', 'achievement-unlocked', 'trade-completed', 'vote-cast', 'guild-joined'];
    const auditEntries = [];

    for (let i = 0; i < 1000; i++) {
      const glyph = this.randomElement(this.seededData.glyphs);

      auditEntries.push({
        glyphId: glyph.glyphId,
        action: this.randomElement(actions),
        timestamp: new Date(Date.now() - this.randomRange(0, 30 * 24 * 60 * 60 * 1000)),
        details: { value: this.randomRange(1, 1000) }
      });
    }

    await auditTrailCollection.insertMany(auditEntries);
    console.log(`  ✅ 1000 audit trail entries seeded`);
  }

  /**
   * Build leaderboards from seeded data
   */
  async buildLeaderboards() {
    const leaderboardCollection = this.db.getCollection('leaderboards');

    const leaderboards = {
      xp: this.buildXPLeaderboard(),
      stage: this.buildStageLeaderboard(),
      trading: this.buildTradingLeaderboard(),
      achievements: this.buildAchievementLeaderboard(),
      guild_xp: this.buildGuildLeaderboard(),
      seasonal: this.buildSeasonalLeaderboard()
    };

    for (const [type, entries] of Object.entries(leaderboards)) {
      await leaderboardCollection.insertOne({
        leaderboardType: type,
        entries: entries,
        lastUpdated: new Date(),
        season: 1
      });
    }

    console.log(`  ✅ 6 leaderboard types built`);
  }

  /**
   * Build XP leaderboard
   */
  buildXPLeaderboard() {
    return this.seededData.glyphs
      .map((g, idx) => ({
        rank: idx + 1,
        glyphId: g.glyphId,
        glyphName: g.glyphName,
        xp: g.state.xp,
        stage: g.state.stage
      }))
      .sort((a, b) => b.xp - a.xp)
      .slice(0, 100);
  }

  /**
   * Build stage leaderboard
   */
  buildStageLeaderboard() {
    return this.seededData.glyphs
      .map((g, idx) => ({
        rank: idx + 1,
        glyphId: g.glyphId,
        stage: g.state.stage,
        xp: g.state.xp
      }))
      .sort((a, b) => b.stage - a.stage)
      .slice(0, 100);
  }

  /**
   * Build trading leaderboard
   */
  buildTradingLeaderboard() {
    const traderStats = new Map();

    for (const trade of this.seededData.trades) {
      if (!traderStats.has(trade.buyerId)) {
        traderStats.set(trade.buyerId, { trades: 0, volume: 0 });
      }
      traderStats.get(trade.buyerId).trades++;
      traderStats.get(trade.buyerId).volume += trade.totalPrice;
    }

    return Array.from(traderStats.entries())
      .map(([glyphId, stats], idx) => ({
        rank: idx + 1,
        glyphId,
        trades: stats.trades,
        volume: stats.volume
      }))
      .sort((a, b) => b.volume - a.volume)
      .slice(0, 100);
  }

  /**
   * Build achievement leaderboard
   */
  buildAchievementLeaderboard() {
    const achievementCounts = new Map();

    for (const achievement of this.seededData.achievements) {
      if (!achievementCounts.has(achievement.glyphId)) {
        achievementCounts.set(achievement.glyphId, 0);
      }
      achievementCounts.set(achievement.glyphId, achievementCounts.get(achievement.glyphId) + 1);
    }

    return Array.from(achievementCounts.entries())
      .map(([glyphId, count], idx) => ({
        rank: idx + 1,
        glyphId,
        achievements: count
      }))
      .sort((a, b) => b.achievements - a.achievements)
      .slice(0, 100);
  }

  /**
   * Build guild leaderboard
   */
  buildGuildLeaderboard() {
    return this.seededData.guilds
      .map((g, idx) => ({
        rank: idx + 1,
        guildId: g.guildId,
        guildName: g.name,
        level: g.guildLevel,
        members: g.members.length,
        treasury: g.treasury.totalXp
      }))
      .sort((a, b) => b.treasury - a.treasury)
      .slice(0, 50);
  }

  /**
   * Build seasonal leaderboard
   */
  buildSeasonalLeaderboard() {
    return this.seededData.glyphs
      .slice(0, 100)
      .map((g, idx) => ({
        rank: idx + 1,
        glyphId: g.glyphId,
        seasonalXp: this.randomRange(1000, 100000),
        season: 'Spring'
      }));
  }

  /**
   * Helper functions
   */

  generateGlyphName() {
    const prefix = this.randomElement(this.glyphNamePrefixes);
    const suffix = this.randomElement(this.glyphNameSuffixes);
    return prefix + suffix;
  }

  generateCosmeticList() {
    const cosmetics = ['Classic Skin', 'Neon Glow', 'Crystalline', 'Shadow Form'];
    return [this.randomElement(cosmetics)];
  }

  generateGuildWars() {
    const wars = [];
    for (let i = 0; i < this.randomRange(0, 5); i++) {
      wars.push({
        enemyGuildId: `guild-${this.randomRange(1, this.config.guildCount)}`,
        status: this.randomElement(['active', 'completed', 'truce']),
        wins: this.randomRange(0, 10),
        losses: this.randomRange(0, 10)
      });
    }
    return wars;
  }

  selectRandomGlyphs(count) {
    const selected = [];
    const indices = new Set();

    while (selected.length < Math.min(count, this.seededData.glyphs.length)) {
      const idx = Math.floor(Math.random() * this.seededData.glyphs.length);
      if (!indices.has(idx)) {
        indices.add(idx);
        selected.push(this.seededData.glyphs[idx]);
      }
    }

    return selected;
  }

  randomElement(array) {
    return array[Math.floor(Math.random() * array.length)];
  }

  randomRange(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generate comprehensive report
   */
  generateReport() {
    const report = {
      timestamp: new Date(),
      glyphsSeeded: this.seededData.glyphs.length,
      guildsSeeded: this.seededData.guilds.length,
      tradesSeeded: this.seededData.trades.length,
      questsSeeded: this.seededData.quests.length,
      achievementsSeeded: this.seededData.achievements.length,
      proposalsSeeded: this.seededData.proposals.length,
      votesSeeded: this.seededData.votes.length,
      statistics: this.calculateStatistics()
    };

    console.log(`
╔════════════════════════════════════════════════════════════════╗
║                  SEEDING COMPLETE ✅                           ║
╚════════════════════════════════════════════════════════════════╝

📊 CIVILIZATION STATISTICS

Glyphs:
  Total: ${report.glyphsSeeded}
  Beginner: ${Math.floor(report.glyphsSeeded * 0.50)}
  Intermediate: ${Math.floor(report.glyphsSeeded * 0.30)}
  Advanced: ${Math.floor(report.glyphsSeeded * 0.15)}
  Expert: ${Math.floor(report.glyphsSeeded * 0.05)}

Guilds: ${report.guildsSeeded}
  Average members: ${Math.floor(this.seededData.glyphs.length / report.guildsSeeded)}
  Total treasury: ${this.seededData.guilds.reduce((sum, g) => sum + g.treasury.totalXp, 0).toLocaleString()}

Trading:
  Trades: ${report.tradesSeeded}
  Total volume: ${this.seededData.trades.reduce((sum, t) => sum + t.totalPrice, 0).toLocaleString()}
  Average price: ${Math.floor(this.seededData.trades.reduce((sum, t) => sum + t.price, 0) / report.tradesSeeded)}

Governance:
  Proposals: ${report.proposalsSeeded}
  Total votes: ${report.votesSeeded}
  Average votes/proposal: ${Math.floor(report.votesSeeded / Math.max(1, report.proposalsSeeded))}

Quests & Achievements:
  Quest progress: ${report.questsSeeded}
  Achievements: ${report.achievementsSeeded}
  Completion rate: ${((this.seededData.quests.filter(q => q.completed).length / report.questsSeeded) * 100).toFixed(1)}%

Leaderboards:
  XP: Built (top 100)
  Stage: Built (top 100)
  Trading: Built (top 100)
  Achievements: Built (top 100)
  Guild XP: Built (top 50)
  Seasonal: Built (top 100)

🎯 TOP GLYPHS

XP Leaders:
${this.seededData.glyphs
  .sort((a, b) => b.state.xp - a.state.xp)
  .slice(0, 3)
  .map((g, i) => `  ${i + 1}. ${g.glyphName} - ${g.state.xp.toLocaleString()} XP (Stage ${g.state.stage})`)
  .join('\n')}

Stage Leaders:
${this.seededData.glyphs
  .sort((a, b) => b.state.stage - a.state.stage)
  .slice(0, 3)
  .map((g, i) => `  ${i + 1}. ${g.glyphName} - Stage ${g.state.stage}`)
  .join('\n')}

Achievement Leaders:
${this.calculateTopAchievers()
  .slice(0, 3)
  .map((stat, i) => `  ${i + 1}. ${stat.glyphId} - ${stat.count} achievements`)
  .join('\n')}

🏛️ TOP GUILDS

${this.seededData.guilds
  .sort((a, b) => b.treasury.totalXp - a.treasury.totalXp)
  .slice(0, 3)
  .map((g, i) => `  ${i + 1}. ${g.name} (Level ${g.guildLevel}) - ${g.members.length} members`)
  .join('\n')}

═══════════════════════════════════════════════════════════════════

Test civilization ready for gameplay testing!
    `);

    return report;
  }

  /**
   * Calculate statistics
   */
  calculateStatistics() {
    const totalXP = this.seededData.glyphs.reduce((sum, g) => sum + g.state.xp, 0);
    const avgXP = totalXP / this.seededData.glyphs.length;
    const totalTradingVolume = this.seededData.trades.reduce((sum, t) => sum + t.totalPrice, 0);

    return {
      totalXPInCirculation: totalXP,
      averageGlyphXP: Math.floor(avgXP),
      totalTradingVolume,
      averageTradeValue: Math.floor(totalTradingVolume / this.seededData.trades.length),
      achievementDensity: (this.seededData.achievements.length / this.seededData.glyphs.length).toFixed(2)
    };
  }

  /**
   * Get top achievers
   */
  calculateTopAchievers() {
    const achievementCounts = new Map();

    for (const achievement of this.seededData.achievements) {
      achievementCounts.set(
        achievement.glyphId,
        (achievementCounts.get(achievement.glyphId) || 0) + 1
      );
    }

    return Array.from(achievementCounts.entries())
      .map(([glyphId, count]) => ({ glyphId, count }))
      .sort((a, b) => b.count - a.count);
  }
}

module.exports = CivilizationSeeder;

// Standalone execution
if (require.main === module) {
  // Simple mock database for testing
  const mockDB = {
    getCollection: (name) => {
      return {
        insertMany: async (docs) => {
          console.log(`Inserted ${docs.length} documents into ${name}`);
          return { insertedCount: docs.length };
        },
        insertOne: async (doc) => {
          return { insertedId: 'mock-id' };
        }
      };
    }
  };

  const mockEventBus = {
    emit: async (event, data) => {}
  };

  const seeder = new CivilizationSeeder(mockDB, mockEventBus, {
    glyphCount: 500,
    guildCount: 20,
    tradeCount: 1000,
    questProgressCount: 5000,
    achievementCount: 2000,
    proposalCount: 10
  });

  seeder.seed()
    .catch(err => {
      console.error('Seeding failed:', err);
      process.exit(1);
    });
}
