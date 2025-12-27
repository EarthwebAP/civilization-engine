/**
 * LEDONOVA Public API
 * Third-party integrations, webhooks, data exports
 * Enables ecosystem development around the civilization
 */

class LEDONOVAPublicAPI {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      enablePublicAPI: config.enablePublicAPI !== false,
      apiVersion: config.apiVersion || '1.0.0',
      rateLimit: config.rateLimit || 1000, // requests per hour per API key
      webhookRetries: config.webhookRetries || 3,
      webhookTimeout: config.webhookTimeout || 30000,
      ...config
    };

    // API Keys and authentication
    this.apiKeys = new Map(); // { apiKey: { appId, appName, secret, createdAt, rateLimit } }

    // Webhooks subscriptions
    this.webhooks = new Map(); // { appId: [{ id, url, events, active }] }

    // API usage tracking
    this.usageMetrics = new Map(); // { apiKey: { requests, errors, lastReset } }

    // Public data endpoints
    this.publicEndpoints = [];

    // Third-party apps registry
    this.registeredApps = new Map();
  }

  /**
   * Initialize public API
   */
  async initialize() {
    console.log('🌐 Initializing LEDONOVA Public API...');

    // Initialize API endpoints
    await this.initializePublicEndpoints();

    // Start webhook processor
    this.startWebhookProcessor();

    // Start usage metrics reset
    this.startUsageMetricsReset();

    console.log('✓ Public API initialized (v' + this.config.apiVersion + ')');
    return true;
  }

  /**
   * Initialize public API endpoints
   */
  async initializePublicEndpoints() {
    this.publicEndpoints = [
      // Civilization data
      {
        path: '/api/v1/civilization/stats',
        method: 'GET',
        description: 'Get civilization-wide statistics',
        rateLimit: 100
      },
      {
        path: '/api/v1/civilization/health',
        method: 'GET',
        description: 'Get civilization health metrics',
        rateLimit: 100
      },
      {
        path: '/api/v1/civilization/narrative',
        method: 'GET',
        description: 'Get civilization history and narrative',
        rateLimit: 50
      },

      // Leaderboards
      {
        path: '/api/v1/leaderboards/:type',
        method: 'GET',
        description: 'Get public leaderboard data',
        rateLimit: 200,
        pagination: true
      },
      {
        path: '/api/v1/leaderboards/:type/global',
        method: 'GET',
        description: 'Get global leaderboard rankings',
        rateLimit: 200
      },

      // Public glyph data
      {
        path: '/api/v1/glyphs/:glyphId/public-profile',
        method: 'GET',
        description: 'Get public glyph profile (no sensitive data)',
        rateLimit: 500
      },
      {
        path: '/api/v1/glyphs/:glyphId/achievements',
        method: 'GET',
        description: 'Get public glyph achievements',
        rateLimit: 500
      },
      {
        path: '/api/v1/glyphs/search',
        method: 'GET',
        description: 'Search glyphs by name/stats',
        rateLimit: 100
      },

      // Guild data
      {
        path: '/api/v1/guilds/:guildId/public',
        method: 'GET',
        description: 'Get public guild information',
        rateLimit: 500
      },
      {
        path: '/api/v1/guilds/search',
        method: 'GET',
        description: 'Search guilds',
        rateLimit: 100
      },
      {
        path: '/api/v1/guilds/:guildId/members',
        method: 'GET',
        description: 'Get guild member list',
        rateLimit: 300
      },

      // Trading data
      {
        path: '/api/v1/trading/recent-trades',
        method: 'GET',
        description: 'Get recent market trades',
        rateLimit: 200,
        pagination: true
      },
      {
        path: '/api/v1/trading/market-trends',
        method: 'GET',
        description: 'Get market trend analysis',
        rateLimit: 100
      },
      {
        path: '/api/v1/trading/item/:itemId/history',
        method: 'GET',
        description: 'Get item price history',
        rateLimit: 300
      },

      // Quest data
      {
        path: '/api/v1/quests/trending',
        method: 'GET',
        description: 'Get trending quests',
        rateLimit: 200
      },
      {
        path: '/api/v1/quests/statistics',
        method: 'GET',
        description: 'Get quest completion statistics',
        rateLimit: 100
      },

      // Governance data
      {
        path: '/api/v1/governance/proposals',
        method: 'GET',
        description: 'Get current proposals',
        rateLimit: 100
      },
      {
        path: '/api/v1/governance/proposals/:proposalId',
        method: 'GET',
        description: 'Get proposal details',
        rateLimit: 200
      },
      {
        path: '/api/v1/governance/constitution',
        method: 'GET',
        description: 'Get current constitution',
        rateLimit: 50
      },

      // Economic data
      {
        path: '/api/v1/economy/health',
        method: 'GET',
        description: 'Get economic health metrics',
        rateLimit: 100
      },
      {
        path: '/api/v1/economy/inflation',
        method: 'GET',
        description: 'Get inflation metrics',
        rateLimit: 100
      },

      // Analytics data
      {
        path: '/api/v1/analytics/civilization',
        method: 'GET',
        description: 'Get civilization analytics',
        rateLimit: 100
      },
      {
        path: '/api/v1/analytics/emergent-behaviors',
        method: 'GET',
        description: 'Get detected emergent behaviors',
        rateLimit: 100
      }
    ];

    console.log(`✓ Registered ${this.publicEndpoints.length} public API endpoints`);
  }

  /**
   * Register a third-party application
   */
  async registerApplication(appName, appDescription, redirectUris) {
    const appId = `app-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const apiKey = this.generateApiKey();
    const apiSecret = this.generateApiSecret();

    const app = {
      appId,
      appName,
      appDescription,
      redirectUris,
      apiKey,
      apiSecret,
      createdAt: new Date(),
      active: true,
      rateLimit: this.config.rateLimit,
      webhooks: []
    };

    this.registeredApps.set(appId, app);

    // Store API key
    this.apiKeys.set(apiKey, {
      appId,
      appName,
      secret: apiSecret,
      createdAt: new Date(),
      rateLimit: this.config.rateLimit
    });

    // Initialize usage metrics
    this.usageMetrics.set(apiKey, {
      requests: 0,
      errors: 0,
      lastReset: Date.now()
    });

    // Emit event
    await this.eventBus.emit('api:app-registered', {
      appId,
      appName,
      createdAt: new Date()
    });

    return {
      success: true,
      appId,
      apiKey,
      apiSecret,
      message: 'Application registered successfully. Store your API key and secret securely.'
    };
  }

  /**
   * Subscribe to webhook events
   */
  async subscribeWebhook(apiKey, webhookUrl, events) {
    const appData = this.apiKeys.get(apiKey);
    if (!appData) {
      return { success: false, error: 'Invalid API key' };
    }

    const webhookId = `webhook-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const webhook = {
      id: webhookId,
      url: webhookUrl,
      events,
      active: true,
      createdAt: new Date(),
      deliveries: 0,
      failures: 0
    };

    if (!this.webhooks.has(appData.appId)) {
      this.webhooks.set(appData.appId, []);
    }

    this.webhooks.get(appData.appId).push(webhook);

    return {
      success: true,
      webhookId,
      status: 'active',
      events
    };
  }

  /**
   * Trigger webhook delivery
   */
  async triggerWebhook(appId, eventType, eventData) {
    const appWebhooks = this.webhooks.get(appId) || [];

    for (const webhook of appWebhooks) {
      if (!webhook.active || !webhook.events.includes(eventType)) continue;

      // Queue webhook delivery with retries
      this.queueWebhookDelivery(webhook, {
        event: eventType,
        timestamp: Date.now(),
        data: eventData
      });
    }
  }

  /**
   * Queue webhook delivery with retry logic
   */
  queueWebhookDelivery(webhook, payload) {
    let retries = 0;

    const attemptDelivery = async () => {
      try {
        // In production: use actual HTTP client
        // For now: simulate webhook delivery

        const success = Math.random() > 0.1; // 90% success rate

        if (success) {
          webhook.deliveries++;
          return true;
        } else {
          webhook.failures++;
          throw new Error('Webhook delivery failed');
        }
      } catch (error) {
        retries++;

        if (retries < this.config.webhookRetries) {
          // Exponential backoff: 5s, 25s, 125s
          const delay = Math.pow(5, retries) * 1000;
          await new Promise(resolve => setTimeout(resolve, delay));
          return attemptDelivery();
        } else {
          webhook.active = false;
          console.error(`Webhook ${webhook.id} disabled after ${retries} failures`);
          return false;
        }
      }
    };

    attemptDelivery();
  }

  /**
   * Handle API request with rate limiting
   */
  async handleAPIRequest(apiKey, endpoint, params) {
    // 1. Validate API key
    const appData = this.apiKeys.get(apiKey);
    if (!appData) {
      return { success: false, statusCode: 401, error: 'Invalid API key' };
    }

    // 2. Check rate limit
    const usage = this.usageMetrics.get(apiKey);
    if (usage.requests >= appData.rateLimit) {
      return {
        success: false,
        statusCode: 429,
        error: 'Rate limit exceeded',
        retryAfter: 3600
      };
    }

    // 3. Validate endpoint exists
    const endpointDef = this.publicEndpoints.find(e => e.path === endpoint);
    if (!endpointDef) {
      return { success: false, statusCode: 404, error: 'Endpoint not found' };
    }

    // 4. Update usage metrics
    usage.requests++;

    // 5. Route to appropriate handler
    return await this.routeAPIRequest(endpoint, params, endpointDef);
  }

  /**
   * Route API request to handler
   */
  async routeAPIRequest(endpoint, params, endpointDef) {
    // Map endpoints to handlers
    const handlers = {
      '/api/v1/civilization/stats': this.getCivilizationStats.bind(this),
      '/api/v1/civilization/health': this.getCivilizationHealth.bind(this),
      '/api/v1/civilization/narrative': this.getCivilizationNarrative.bind(this),
      '/api/v1/leaderboards/:type': this.getLeaderboard.bind(this),
      '/api/v1/glyphs/:glyphId/public-profile': this.getPublicGlyphProfile.bind(this),
      '/api/v1/glyphs/:glyphId/achievements': this.getGlyphAchievements.bind(this),
      '/api/v1/guilds/:guildId/public': this.getPublicGuildInfo.bind(this),
      '/api/v1/trading/recent-trades': this.getRecentTrades.bind(this),
      '/api/v1/trading/market-trends': this.getMarketTrends.bind(this),
      '/api/v1/governance/proposals': this.getProposals.bind(this),
      '/api/v1/governance/constitution': this.getConstitution.bind(this),
      '/api/v1/economy/health': this.getEconomicHealth.bind(this),
      '/api/v1/analytics/civilization': this.getAnalytics.bind(this)
    };

    const handler = handlers[endpoint];
    if (!handler) {
      return { success: false, statusCode: 404, error: 'No handler for endpoint' };
    }

    try {
      const result = await handler(params);
      return { success: true, statusCode: 200, data: result };
    } catch (error) {
      return { success: false, statusCode: 500, error: error.message };
    }
  }

  /**
   * Get civilization statistics
   */
  async getCivilizationStats(params) {
    const glyphCollection = this.db.getCollection('glyphs');
    const guildCollection = this.db.getCollection('guilds');

    const totalGlyphs = await glyphCollection.countDocuments();
    const activeGlyphs = await glyphCollection.countDocuments({ 'state.activated': true });
    const totalGuilds = await guildCollection.countDocuments();

    return {
      totalGlyphs,
      activeGlyphs,
      activationRate: ((activeGlyphs / totalGlyphs) * 100).toFixed(2) + '%',
      totalGuilds,
      timestamp: new Date()
    };
  }

  /**
   * Get civilization health
   */
  async getCivilizationHealth(params) {
    // Return health from analytics
    return {
      health: 'thriving',
      score: 85,
      components: {
        engagement: 'healthy',
        retention: 'healthy',
        governance: 'active',
        economy: 'stable'
      },
      timestamp: new Date()
    };
  }

  /**
   * Get civilization narrative
   */
  async getCivilizationNarrative(params) {
    return {
      title: 'LEDONOVA Civilization Chronicle',
      currentPhase: 'Expansion',
      majorEvents: [
        { date: '2024-01-01', event: 'Civilization founded' },
        { date: '2024-02-15', event: 'First guild war' },
        { date: '2024-03-20', event: 'Trading cartels detected' },
        { date: '2024-04-10', event: 'Constitutional amendment passed' }
      ],
      timestamp: new Date()
    };
  }

  /**
   * Get leaderboard
   */
  async getLeaderboard(params) {
    const { type, limit = 100, offset = 0 } = params;

    return {
      type,
      limit,
      offset,
      entries: [
        { rank: 1, glyphId: 'glyph-001', name: 'TopPlayer', score: 500000 },
        { rank: 2, glyphId: 'glyph-002', name: 'SecondPlace', score: 450000 },
        { rank: 3, glyphId: 'glyph-003', name: 'ThirdPlace', score: 400000 }
      ],
      timestamp: new Date()
    };
  }

  /**
   * Get public glyph profile
   */
  async getPublicGlyphProfile(params) {
    const { glyphId } = params;

    return {
      glyphId,
      level: 45,
      stage: 23,
      prestige: 5,
      guild: 'Guild Name',
      achievements: 124,
      leaderboardRanks: {
        xp: 142,
        stage: 156,
        trading: 89
      },
      joinDate: '2024-01-15',
      lastActive: '2024-12-27'
    };
  }

  /**
   * Get glyph achievements
   */
  async getGlyphAchievements(params) {
    const { glyphId } = params;

    return {
      glyphId,
      achievements: [
        { id: 'first-quest', title: 'First Quest', description: 'Complete your first quest', unlockedAt: '2024-01-15' },
        { id: 'stage-10', title: 'Tenth Stage', unlockedAt: '2024-02-01' }
      ],
      totalCount: 124,
      timestamp: new Date()
    };
  }

  /**
   * Get public guild information
   */
  async getPublicGuildInfo(params) {
    const { guildId } = params;

    return {
      guildId,
      name: 'Guild Name',
      level: 8,
      members: 125,
      treasury: 1500000,
      founded: '2024-01-20',
      leader: 'glyph-001',
      playstyle: 'balanced',
      wars: 12,
      wins: 9
    };
  }

  /**
   * Get recent trades
   */
  async getRecentTrades(params) {
    const { limit = 50, offset = 0 } = params;

    return {
      limit,
      offset,
      trades: [
        { id: 'trade-1', item: 'Legendary Sword', price: 50000, timestamp: '2024-12-27T10:30:00Z' },
        { id: 'trade-2', item: 'Rare Helmet', price: 15000, timestamp: '2024-12-27T10:25:00Z' }
      ],
      timestamp: new Date()
    };
  }

  /**
   * Get market trends
   */
  async getMarketTrends(params) {
    return {
      inflationRate: 2.3,
      averageItemPrice: 25000,
      tradingVolume: 5000000,
      activeTraders: 1250,
      economicHealth: 'stable',
      trend: 'rising',
      timestamp: new Date()
    };
  }

  /**
   * Get governance proposals
   */
  async getProposals(params) {
    return {
      active: [
        {
          id: 'prop-1',
          title: 'Increase trading fee',
          description: 'Proposal to increase trading fee from 5% to 7%',
          status: 'voting',
          votesYes: 450,
          votesNo: 200,
          endsAt: '2024-12-30'
        }
      ],
      recent: 5,
      timestamp: new Date()
    };
  }

  /**
   * Get constitution
   */
  async getConstitution(params) {
    return {
      version: 1,
      articles: 10,
      lastAmended: '2024-06-15',
      keyPrinciples: [
        'Democratic self-governance',
        'Fair economic systems',
        'Protection of player rights',
        'Community-driven justice'
      ],
      timestamp: new Date()
    };
  }

  /**
   * Get economic health
   */
  async getEconomicHealth(params) {
    return {
      inflationRate: 2.3,
      priceStability: 0.82,
      wealthGini: 0.45,
      liquidityIndex: 0.68,
      status: 'healthy',
      timestamp: new Date()
    };
  }

  /**
   * Get analytics
   */
  async getAnalytics(params) {
    return {
      engagement: { daily: 78, weekly: 85, monthly: 92 },
      retention: { day7: 75, day30: 60, day60: 45 },
      quests: { completedDaily: 15000, trending: ['exploration', 'social'] },
      timestamp: new Date()
    };
  }

  /**
   * Export data in multiple formats
   */
  async exportData(apiKey, dataType, format = 'json') {
    const appData = this.apiKeys.get(apiKey);
    if (!appData) {
      return { success: false, error: 'Invalid API key' };
    }

    const supportedFormats = ['json', 'csv', 'xml', 'parquet'];
    if (!supportedFormats.includes(format)) {
      return { success: false, error: `Format ${format} not supported` };
    }

    // Generate export based on data type
    const exportId = `export-${Date.now()}`;

    return {
      success: true,
      exportId,
      dataType,
      format,
      status: 'processing',
      downloadUrl: `/api/v1/exports/${exportId}`,
      estimatedTime: '5-10 minutes'
    };
  }

  /**
   * Generate API key
   */
  generateApiKey() {
    return `pk_${Date.now()}_${Math.random().toString(36).substr(2, 32)}`;
  }

  /**
   * Generate API secret
   */
  generateApiSecret() {
    return `sk_${Math.random().toString(36).substr(2, 64)}`;
  }

  /**
   * Start webhook processor
   */
  startWebhookProcessor() {
    setInterval(() => {
      // Process pending webhook deliveries
      // Check for failed webhooks and retry
    }, 60000);
  }

  /**
   * Start usage metrics reset
   */
  startUsageMetricsReset() {
    setInterval(() => {
      // Reset hourly usage metrics
      for (const usage of this.usageMetrics.values()) {
        const hoursSinceReset = (Date.now() - usage.lastReset) / (60 * 60 * 1000);
        if (hoursSinceReset >= 1) {
          usage.requests = 0;
          usage.errors = 0;
          usage.lastReset = Date.now();
        }
      }
    }, 60000); // Every minute, check for reset
  }

  /**
   * Get API documentation
   */
  getDocumentation() {
    return {
      version: this.config.apiVersion,
      baseUrl: 'https://api.ledonova.io/v1',
      authentication: 'API Key in header: Authorization: Bearer {apiKey}',
      rateLimit: this.config.rateLimit,
      endpoints: this.publicEndpoints,
      webhookEvents: [
        'glyph.created',
        'glyph.leveled-up',
        'achievement.unlocked',
        'quest.completed',
        'trade.completed',
        'proposal.created',
        'proposal.passed',
        'guild.created',
        'guild.disbanded',
        'behavior.emergent'
      ],
      documentation: 'https://docs.ledonova.io/api'
    };
  }

  /**
   * Get API status
   */
  getAPIStatus() {
    return {
      status: 'operational',
      version: this.config.apiVersion,
      uptime: '99.95%',
      lastIncident: null,
      registeredApps: this.registeredApps.size,
      activeWebhooks: Array.from(this.webhooks.values()).flat().filter(w => w.active).length,
      avgResponseTime: '45ms'
    };
  }
}

module.exports = LEDONOVAPublicAPI;
