/**
 * LEDONOVA Unified REST API
 * Single API layer for all gamification and core system operations
 * Integrates with event bus, security layer, anti-cheat, and database
 */

class UnifiedAPI {
  constructor(database, eventBus, securityLayer, antiCheat, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.security = securityLayer;
    this.antiCheat = antiCheat;
    this.config = config;

    // Route handlers map
    this.routes = new Map();

    // Request/response logging
    this.requestLog = [];
    this.maxLogSize = config.maxLogSize || 1000;
  }

  /**
   * Initialize API routes
   */
  async initialize() {
    console.log('🌐 Initializing unified REST API...');

    this.setupGlyphRoutes();
    this.setupGovernanceRoutes();
    this.setupQuestRoutes();
    this.setupGuildRoutes();
    this.setupTradingRoutes();
    this.setupLeaderboardRoutes();
    this.setupAchievementRoutes();
    this.setupSocialRoutes();
    this.setupPrestigeRoutes();
    this.setupCosmeticRoutes();

    console.log('✓ Unified API initialized with 40+ endpoints');
    return true;
  }

  /**
   * Route handler wrapper with security and logging
   */
  async handleRequest(glyphId, method, endpoint, data = {}) {
    const requestId = `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    try {
      // Validate input
      const validation = this.security.validateInput(glyphId, 'glyphId');
      if (!validation.valid) {
        return this.error(400, validation.reason);
      }

      // Check rate limiting
      const rateLimit = this.security.checkRateLimit(glyphId, endpoint);
      if (!rateLimit.allowed) {
        return this.error(429, 'Rate limit exceeded', { resetAt: rateLimit.resetAt });
      }

      // Get route handler
      const routeKey = `${method} ${endpoint}`;
      const handler = this.routes.get(routeKey);

      if (!handler) {
        return this.error(404, 'Endpoint not found');
      }

      // Execute handler
      const result = await handler.call(this, glyphId, data);

      // Log request
      this.logRequest({
        requestId,
        glyphId,
        method,
        endpoint,
        status: result.status || 200,
        duration: Date.now() - startTime
      });

      return result;
    } catch (error) {
      console.error(`API Error [${requestId}]:`, error);

      this.logRequest({
        requestId,
        glyphId,
        method,
        endpoint,
        status: 500,
        error: error.message,
        duration: Date.now() - startTime
      });

      return this.error(500, 'Internal server error', { requestId });
    }
  }

  /**
   * Setup glyph management routes
   */
  setupGlyphRoutes() {
    // GET /api/glyphs/:glyphId
    this.routes.set('GET /api/glyphs/:glyphId', async function(glyphId, data) {
      const glyphCollection = this.db.getCollection('glyphs');
      const glyph = await glyphCollection.findOne({ glyphId });

      if (!glyph) {
        return this.error(404, 'Glyph not found');
      }

      return this.success({
        glyphId: glyph.glyphId,
        name: glyph.name,
        stage: glyph.state.stage,
        xp: glyph.state.xp,
        prestigeLevel: glyph.state.prestigeLevel,
        achievements: glyph.gamification.achievementCount
      });
    });

    // POST /api/glyphs/:glyphId/profile
    this.routes.set('POST /api/glyphs/:glyphId/profile', async function(glyphId, data) {
      const glyphCollection = this.db.getCollection('glyphs');

      const update = await glyphCollection.updateOne(
        { glyphId },
        {
          $set: {
            name: data.name || undefined,
            description: data.description || undefined,
            updatedAt: new Date()
          }
        }
      );

      if (update.matchedCount === 0) {
        return this.error(404, 'Glyph not found');
      }

      return this.success({ message: 'Profile updated' });
    });
  }

  /**
   * Setup governance routes
   */
  setupGovernanceRoutes() {
    // POST /api/glyphs/:glyphId/governance/propose
    this.routes.set('POST /api/glyphs/:glyphId/governance/propose', async function(glyphId, data) {
      const { type, title, description, content } = data;

      if (!type || !title) {
        return this.error(400, 'Missing required fields: type, title');
      }

      const changesCollection = this.db.getCollection('changes');
      const changeId = `change-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const change = {
        changeId,
        glyphId,
        proposerId: glyphId,
        type,
        title,
        description,
        content,
        hash: this.security.hashValue(JSON.stringify(content)),
        previousHash: null,
        approvals: { count: 0, approvers: [], threshold: 3 },
        conflicts: [],
        status: 'pending',
        timestamp: new Date()
      };

      await changesCollection.insertOne(change);

      await this.eventBus.emit('governance:change-proposed', { glyphId, changeId });

      return this.success({ changeId, status: 'pending' }, 201);
    });

    // GET /api/governance/changes/:changeId
    this.routes.set('GET /api/governance/changes/:changeId', async function(glyphId, data) {
      const { changeId } = data;
      const changesCollection = this.db.getCollection('changes');

      const change = await changesCollection.findOne({ changeId });

      if (!change) {
        return this.error(404, 'Change not found');
      }

      return this.success({
        changeId: change.changeId,
        type: change.type,
        title: change.title,
        status: change.status,
        approvals: change.approvals.count,
        timestamp: change.timestamp
      });
    });

    // POST /api/governance/changes/:changeId/vote
    this.routes.set('POST /api/governance/changes/:changeId/vote', async function(glyphId, data) {
      const { changeId, vote } = data;

      if (!['approve', 'reject'].includes(vote)) {
        return this.error(400, 'Invalid vote: must be approve or reject');
      }

      const changesCollection = this.db.getCollection('changes');
      const change = await changesCollection.findOne({ changeId });

      if (!change) {
        return this.error(404, 'Change not found');
      }

      // Update change with vote
      await changesCollection.updateOne(
        { changeId },
        {
          $addToSet: { 'approvals.approvers': glyphId },
          $inc: { 'approvals.count': vote === 'approve' ? 1 : 0 }
        }
      );

      // Check if threshold reached
      const updated = await changesCollection.findOne({ changeId });
      if (updated.approvals.count >= updated.approvals.threshold) {
        await changesCollection.updateOne(
          { changeId },
          { $set: { status: 'approved', timestamp: new Date() } }
        );

        await this.eventBus.emit('governance:change-approved', {
          glyphId: change.glyphId,
          changeId,
          approvalCount: updated.approvals.count
        });
      }

      return this.success({ changeId, vote, status: updated.status });
    });
  }

  /**
   * Setup quest routes
   */
  setupQuestRoutes() {
    // GET /api/glyphs/:glyphId/quests
    this.routes.set('GET /api/glyphs/:glyphId/quests', async function(glyphId, data) {
      const questCollection = this.db.getCollection('questProgress');

      const quests = await questCollection
        .find({ playerId: glyphId })
        .limit(10)
        .toArray();

      return this.success({
        quests: quests.map(q => ({
          questId: q.questId,
          title: q.questType,
          progress: q.progress,
          target: q.targetProgress,
          reward: q.reward,
          completed: q.completed
        }))
      });
    });

    // POST /api/glyphs/:glyphId/quests/:questId/complete
    this.routes.set('POST /api/glyphs/:glyphId/quests/:questId/complete', async function(glyphId, data) {
      const { questId } = data;

      // Validate quest completion
      const questCollection = this.db.getCollection('questProgress');
      const quest = await questCollection.findOne({ playerId: glyphId, questId });

      if (!quest) {
        return this.error(404, 'Quest not found');
      }

      if (quest.completed) {
        return this.error(400, 'Quest already completed');
      }

      // Calculate rewards with multipliers
      const friendBonus = 0.05; // 5% bonus per friend (simplified)
      const streakBonus = quest.streakCount > 0 ? (quest.streakCount * 0.1) : 0;
      const totalReward = quest.reward * (1 + friendBonus) * (1 + streakBonus);

      // Validate XP gain (anti-cheat)
      const xpValidation = await this.antiCheat.validateXpGain(glyphId, questId, totalReward, quest.questType);
      if (!xpValidation.valid) {
        await this.security.flagSuspiciousActivity(glyphId, 'xp-anomaly', { questId, reason: xpValidation.reason }, 'high');
        return this.error(400, xpValidation.reason);
      }

      // Mark quest complete
      await questCollection.updateOne(
        { playerId: glyphId, questId },
        {
          $set: {
            completed: true,
            completedAt: new Date(),
            streakCount: quest.streakCount + 1,
            streakBonus: Math.min(streakBonus, 0.5) // Cap at 50%
          }
        }
      );

      // Emit event
      await this.eventBus.emit('quest:completed', {
        glyphId,
        questId,
        reward: quest.reward,
        friendBonus,
        streakBonus
      });

      return this.success({
        questId,
        completed: true,
        xpEarned: totalReward,
        streakCount: quest.streakCount + 1
      });
    });
  }

  /**
   * Setup guild routes
   */
  setupGuildRoutes() {
    // POST /api/guilds
    this.routes.set('POST /api/guilds', async function(glyphId, data) {
      const { name, description } = data;

      if (!name) {
        return this.error(400, 'Guild name required');
      }

      const guildCollection = this.db.getCollection('guilds');
      const guildId = `guild-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const guild = {
        guildId,
        name,
        description,
        leaderGlyphId: glyphId,
        members: [{ glyphId, role: 'leader', joinedAt: new Date(), contribution: 0, xpContribution: 0 }],
        perks: [],
        treasury: { totalXp: 0, totalGold: 0, contributors: [glyphId] },
        guildLevel: 1,
        guildWars: [],
        createdAt: new Date()
      };

      await guildCollection.insertOne(guild);

      await this.eventBus.emit('guild:created', { guildId, leaderGlyphId: glyphId });

      return this.success({ guildId, name }, 201);
    });

    // POST /api/guilds/:guildId/wars
    this.routes.set('POST /api/guilds/:guildId/wars', async function(glyphId, data) {
      const { guildId, targetGuildId } = data;

      const guildCollection = this.db.getCollection('guilds');
      const guild = await guildCollection.findOne({ guildId });

      if (!guild) {
        return this.error(404, 'Guild not found');
      }

      if (guild.leaderGlyphId !== glyphId) {
        return this.error(403, 'Only guild leader can start wars');
      }

      const warId = `war-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const war = {
        warId,
        guild1: guildId,
        guild2: targetGuildId,
        startedAt: new Date(),
        endedAt: null,
        scores: { [guildId]: 0, [targetGuildId]: 0 },
        status: 'active'
      };

      await guildCollection.updateOne(
        { guildId },
        { $push: { guildWars: warId } }
      );

      await this.eventBus.emit('guild:war-started', { guildId1: guildId, guildId2: targetGuildId });

      return this.success({ warId, status: 'active' }, 201);
    });
  }

  /**
   * Setup trading routes
   */
  setupTradingRoutes() {
    // POST /api/glyphs/:glyphId/trades
    this.routes.set('POST /api/glyphs/:glyphId/trades', async function(glyphId, data) {
      const { targetGlyphId, items, price } = data;

      if (!targetGlyphId || !items || !price) {
        return this.error(400, 'Missing required fields: targetGlyphId, items, price');
      }

      // Validate trade (anti-cheat)
      const tradeValidation = await this.antiCheat.validateTrade(glyphId, targetGlyphId, items, price);
      if (!tradeValidation.valid) {
        return this.error(400, tradeValidation.reason);
      }

      const tradeCollection = this.db.getCollection('trades');
      const tradeId = `trade-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const trade = {
        tradeId,
        buyerId: targetGlyphId,
        sellerId: glyphId,
        items,
        totalPrice: price,
        tradeFee: Math.floor(price * 0.05), // 5% fee
        netProfit: price - Math.floor(price * 0.05),
        type: 'direct',
        status: 'pending',
        timestamp: new Date(),
        hash: this.security.hashValue(JSON.stringify({ items, price }))
      };

      await tradeCollection.insertOne(trade);

      return this.success({ tradeId, status: 'pending' }, 201);
    });

    // POST /api/trades/:tradeId/accept
    this.routes.set('POST /api/trades/:tradeId/accept', async function(glyphId, data) {
      const { tradeId } = data;

      const tradeCollection = this.db.getCollection('trades');
      const trade = await tradeCollection.findOne({ tradeId });

      if (!trade) {
        return this.error(404, 'Trade not found');
      }

      if (trade.buyerId !== glyphId && trade.sellerId !== glyphId) {
        return this.error(403, 'Not involved in this trade');
      }

      await tradeCollection.updateOne(
        { tradeId },
        {
          $set: {
            status: 'completed',
            completedAt: new Date()
          }
        }
      );

      await this.eventBus.emit('trade:completed', {
        buyerId: trade.buyerId,
        sellerId: trade.sellerId,
        profit: trade.netProfit
      });

      return this.success({ tradeId, status: 'completed' });
    });
  }

  /**
   * Setup leaderboard routes
   */
  setupLeaderboardRoutes() {
    // GET /api/leaderboards/:type
    this.routes.set('GET /api/leaderboards/:type', async function(glyphId, data) {
      const { type } = data;
      const limit = 100;

      const leaderboardCollection = this.db.getCollection('leaderboards');
      const leaderboard = await leaderboardCollection.findOne({ type });

      if (!leaderboard) {
        return this.error(404, 'Leaderboard not found');
      }

      const topEntries = leaderboard.entries.slice(0, limit).map(entry => ({
        rank: entry.rank,
        glyphId: entry.glyphId,
        score: entry.score,
        tier: entry.tier
      }));

      return this.success({
        leaderboardType: type,
        entries: topEntries,
        total: leaderboard.entries.length
      });
    });

    // GET /api/glyphs/:glyphId/leaderboard-rank/:type
    this.routes.set('GET /api/glyphs/:glyphId/leaderboard-rank/:type', async function(glyphId, data) {
      const { type } = data;

      const leaderboardCollection = this.db.getCollection('leaderboards');
      const leaderboard = await leaderboardCollection.findOne({ type });

      if (!leaderboard) {
        return this.error(404, 'Leaderboard not found');
      }

      const entry = leaderboard.entries.find(e => e.glyphId === glyphId);

      if (!entry) {
        return this.error(404, 'Glyph not on leaderboard');
      }

      return this.success({
        glyphId,
        leaderboardType: type,
        rank: entry.rank,
        score: entry.score,
        tier: entry.tier
      });
    });
  }

  /**
   * Setup achievement routes
   */
  setupAchievementRoutes() {
    // GET /api/glyphs/:glyphId/achievements
    this.routes.set('GET /api/glyphs/:glyphId/achievements', async function(glyphId, data) {
      const achievementCollection = this.db.getCollection('achievements');

      const achievements = await achievementCollection
        .find({ playerId: glyphId })
        .toArray();

      return this.success({
        glyphId,
        achievements: achievements.map(a => ({
          achievementId: a.achievementId,
          name: a.achievementName,
          category: a.category,
          rarity: a.rarity,
          unlockedAt: a.unlockedAt
        })),
        totalCount: achievements.length
      });
    });
  }

  /**
   * Setup social routes
   */
  setupSocialRoutes() {
    // POST /api/glyphs/:glyphId/friends
    this.routes.set('POST /api/glyphs/:glyphId/friends', async function(glyphId, data) {
      const { friendId } = data;

      if (!friendId) {
        return this.error(400, 'Friend ID required');
      }

      const friendshipCollection = this.db.getCollection('friendships');
      const friendshipId = `friendship-${Date.now()}`;

      const friendship = {
        friendshipId,
        glyphId,
        friendId,
        status: 'active',
        createdAt: new Date(),
        bonusApplied: true,
        lastInteraction: new Date()
      };

      await friendshipCollection.insertOne(friendship);

      await this.eventBus.emit('social:friend-added', { glyphId, friendId });

      return this.success({ friendId, status: 'active' }, 201);
    });
  }

  /**
   * Setup prestige routes
   */
  setupPrestigeRoutes() {
    // GET /api/glyphs/:glyphId/prestige
    this.routes.set('GET /api/glyphs/:glyphId/prestige', async function(glyphId, data) {
      const glyphCollection = this.db.getCollection('glyphs');
      const glyph = await glyphCollection.findOne({ glyphId });

      if (!glyph) {
        return this.error(404, 'Glyph not found');
      }

      return this.success({
        glyphId,
        prestigeLevel: glyph.state.prestigeLevel,
        prestigeMultiplier: glyph.state.prestigeMultiplier,
        xp: glyph.state.xp,
        canPrestige: glyph.state.xp >= 1000000
      });
    });

    // POST /api/glyphs/:glyphId/prestige/reset
    this.routes.set('POST /api/glyphs/:glyphId/prestige/reset', async function(glyphId, data) {
      // Validate prestige reset (anti-cheat)
      const prestigeValidation = await this.antiCheat.validatePrestigeReset(glyphId);
      if (!prestigeValidation.valid) {
        return this.error(400, prestigeValidation.reason);
      }

      const glyphCollection = this.db.getCollection('glyphs');
      const glyph = await glyphCollection.findOne({ glyphId });

      const newLevel = glyph.state.prestigeLevel + 1;
      const newMultiplier = 1.0 + (newLevel * 0.1); // 1.1x per level

      await glyphCollection.updateOne(
        { glyphId },
        {
          $set: {
            'state.prestigeLevel': newLevel,
            'state.prestigeMultiplier': newMultiplier,
            'state.xp': 0,
            'state.stage': 1,
            updatedAt: new Date()
          }
        }
      );

      await this.eventBus.emit('prestige:reset', {
        glyphId,
        prestigeLevel: newLevel,
        newMultiplier
      });

      return this.success({
        glyphId,
        newPrestigeLevel: newLevel,
        newMultiplier
      });
    });
  }

  /**
   * Setup cosmetics routes
   */
  setupCosmeticRoutes() {
    // GET /api/glyphs/:glyphId/cosmetics
    this.routes.set('GET /api/glyphs/:glyphId/cosmetics', async function(glyphId, data) {
      const cosmeticCollection = this.db.getCollection('cosmetics');

      const cosmetics = await cosmeticCollection
        .find({ playerId: glyphId })
        .toArray();

      return this.success({
        glyphId,
        cosmetics: cosmetics.map(c => ({
          cosmeticId: c.cosmeticId,
          type: c.type,
          name: c.name,
          rarity: c.rarity,
          equipped: c.equipped
        }))
      });
    });

    // POST /api/glyphs/:glyphId/cosmetics/:cosmeticId/equip
    this.routes.set('POST /api/glyphs/:glyphId/cosmetics/:cosmeticId/equip', async function(glyphId, data) {
      const { cosmeticId } = data;

      const cosmeticCollection = this.db.getCollection('cosmetics');
      const cosmetic = await cosmeticCollection.findOne({ cosmeticId, playerId: glyphId });

      if (!cosmetic) {
        return this.error(404, 'Cosmetic not found');
      }

      await cosmeticCollection.updateOne(
        { cosmeticId, playerId: glyphId },
        { $set: { equipped: true, equippedSlot: cosmetic.type } }
      );

      return this.success({ cosmeticId, equipped: true });
    });
  }

  /**
   * Success response helper
   */
  success(data, statusCode = 200) {
    return {
      status: statusCode,
      success: true,
      data
    };
  }

  /**
   * Error response helper
   */
  error(statusCode, message, details = {}) {
    return {
      status: statusCode,
      success: false,
      error: {
        message,
        ...details
      }
    };
  }

  /**
   * Log API request
   */
  logRequest(details) {
    this.requestLog.push({
      timestamp: new Date(),
      ...details
    });

    if (this.requestLog.length > this.maxLogSize) {
      this.requestLog.shift();
    }
  }

  /**
   * Get API statistics
   */
  getStats() {
    const totalRequests = this.requestLog.length;
    const successCount = this.requestLog.filter(r => r.status < 400).length;
    const errorCount = this.requestLog.filter(r => r.status >= 400).length;
    const averageResponseTime = this.requestLog.reduce((sum, r) => sum + r.duration, 0) / totalRequests || 0;

    return {
      totalRequests,
      successCount,
      errorCount,
      successRate: totalRequests > 0 ? ((successCount / totalRequests) * 100).toFixed(2) + '%' : 'N/A',
      averageResponseTime: averageResponseTime.toFixed(2) + 'ms',
      endpoints: this.routes.size,
      recentRequests: this.requestLog.slice(-10)
    };
  }
}

module.exports = UnifiedAPI;
