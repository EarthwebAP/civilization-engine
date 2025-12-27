/**
 * LEDONOVA Emergent Behavior Detection System
 * Identifies unexpected civilization patterns and responds adaptively
 * Detects: trading cartels, alliances, hierarchies, meta-strategies, social clusters
 */

class EmergentBehaviorTracker {
  constructor(database, eventBus, civilizationAnalytics, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.analytics = civilizationAnalytics;

    this.config = {
      enableEmergenceBehaviorTracking: config.enableEmergenceBehaviorTracking !== false,
      analysisInterval: config.analysisInterval || 24 * 60 * 60 * 1000, // Daily
      carttelThreshold: config.carttelThreshold || 5, // 5+ coordinated traders = cartel
      allianceMinSize: config.allianceMinSize || 3, // 3+ glyphs = alliance
      metaStrategyThreshold: config.metaStrategyThreshold || 0.7, // 70% using same strategy
      clusteringThreshold: config.clusteringThreshold || 0.6, // Similarity threshold
      ...config
    };

    // Detected emergent behaviors
    this.detectedBehaviors = new Map(); // { behaviorId: behavior }

    // Behavioral patterns history
    this.behaviorHistory = [];

    // Civilization narrative tracking
    this.civilizationNarrative = {
      majorEvents: [],
      behavioralShifts: [],
      emergentStructures: [],
      playerFactions: []
    };

    // Response system for emergent behaviors
    this.behaviorResponses = new Map();
  }

  /**
   * Initialize emergent behavior tracking
   */
  async initialize() {
    console.log('🔮 Initializing emergent behavior tracker...');

    // Start analysis scheduler
    this.startAnalysisScheduler();

    console.log('✓ Emergent behavior tracker initialized');
    return true;
  }

  /**
   * Detect all emergent behaviors
   */
  async detectEmergentBehaviors() {
    console.log('🔍 Scanning for emergent civilization behaviors...');

    const behaviors = [];

    // 1. Detect trading cartels
    const cartels = await this.detectTradingCartels();
    behaviors.push(...cartels);

    // 2. Detect guild alliances and conflicts
    const alliances = await this.detectGuildAlliances();
    behaviors.push(...alliances);

    // 3. Detect social hierarchies
    const hierarchies = await this.detectSocialHierarchies();
    behaviors.push(...hierarchies);

    // 4. Detect achievement meta-strategies
    const metaStrategies = await this.detectAchievementMetaStrategies();
    behaviors.push(...metaStrategies);

    // 5. Detect social network clusters
    const clusters = await this.detectSocialClusters();
    behaviors.push(...clusters);

    // 6. Detect trading network communities
    const tradingCommunities = await this.detectTradingCommunities();
    behaviors.push(...tradingCommunities);

    // 7. Detect emergent quest preferences
    const questPreferences = await this.detectEmergentQuestPreferences();
    behaviors.push(...questPreferences);

    // 8. Detect wealth accumulation patterns
    const wealthPatterns = await this.detectWealthAccumulationPatterns();
    behaviors.push(...wealthPatterns);

    return behaviors;
  }

  /**
   * Detect trading cartels (coordinated price-fixing)
   */
  async detectTradingCartels() {
    const tradeCollection = this.db.getCollection('trades');

    // Find glyphs trading same items at same prices
    const trades = await tradeCollection.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: { itemId: '$itemId', price: '$price' },
          traders: { $addToSet: '$sellerId' },
          tradeCount: { $sum: 1 },
          volumeSum: { $sum: '$quantity' }
        }
      },
      { $match: { tradeCount: { $gte: this.config.carttelThreshold } } }
    ]).toArray();

    return trades.map((trade, idx) => ({
      behaviorId: `cartel-${Date.now()}-${idx}`,
      type: 'trading-cartel',
      severity: 'medium',
      description: `Trading cartel detected: ${trade.traders.length} glyphs coordinating on item trades`,
      participants: trade.traders,
      details: {
        itemId: trade._id.itemId,
        coordinatedPrice: trade._id.price,
        tradeCount: trade.tradeCount,
        totalVolume: trade.volumeSum
      },
      detectedAt: new Date(),
      status: 'monitoring',
      action: 'Create trade audit, monitor for price manipulation'
    }));
  }

  /**
   * Detect guild alliances and conflicts
   */
  async detectGuildAlliances() {
    const guildCollection = this.db.getCollection('guilds');
    const changeCollection = this.db.getCollection('changes');

    const guilds = await guildCollection.find({}).toArray();

    if (guilds.length < 2) {
      return [];
    }

    const behaviors = [];

    // Detect shared enemy wars
    const warMap = new Map();
    for (const guild of guilds) {
      const wars = guild.wars || [];
      for (const war of wars) {
        const enemyId = war.enemyGuildId;
        if (!warMap.has(enemyId)) {
          warMap.set(enemyId, []);
        }
        warMap.get(enemyId).push(guild.guildId);
      }
    }

    // Guilds fighting same enemy = potential alliance
    for (const [enemy, allies] of warMap) {
      if (allies.length >= this.config.allianceMinSize) {
        behaviors.push({
          behaviorId: `alliance-${Date.now()}-${enemy}`,
          type: 'guild-alliance',
          severity: 'low',
          description: `Emergent alliance detected: ${allies.length} guilds coordinating against guild ${enemy}`,
          participants: allies,
          details: {
            commonEnemy: enemy,
            allianceStrength: allies.length,
            potentialOutcome: 'Enemy guild may be defeated or disbanded'
          },
          detectedAt: new Date(),
          status: 'monitoring',
          action: 'Monitor alliance cohesion, may trigger balance changes'
        });
      }
    }

    // Detect guilds with zero wars (peaceful faction)
    const peacefulGuilds = guilds.filter(g => (!g.wars || g.wars.length === 0));
    if (peacefulGuilds.length >= 2) {
      behaviors.push({
        behaviorId: `peace-faction-${Date.now()}`,
        type: 'peaceful-faction',
        severity: 'low',
        description: `Peaceful faction detected: ${peacefulGuilds.length} guilds choosing trade/culture over war`,
        participants: peacefulGuilds.map(g => g.guildId),
        details: {
          factionSize: peacefulGuilds.length,
          strategy: 'Economics and culture',
          influence: 'May shift civilization toward peace'
        },
        detectedAt: new Date(),
        status: 'monitoring',
        action: 'Create peaceful faction achievements, support cultural events'
      });
    }

    return behaviors;
  }

  /**
   * Detect emergent social hierarchies
   */
  async detectSocialHierarchies() {
    const glyphCollection = this.db.getCollection('glyphs');
    const friendshipCollection = this.db.getCollection('friendships') || glyphCollection;

    // Find highly connected glyphs (social hubs)
    const glyphs = await glyphCollection.find({})
      .project({ glyphId: 1, 'state.xp': 1 })
      .toArray();

    if (glyphs.length < 10) {
      return [];
    }

    // Calculate friend count for each glyph
    const socialScores = new Map();
    for (const glyph of glyphs) {
      socialScores.set(glyph.glyphId, {
        glyphId: glyph.glyphId,
        xp: glyph.state?.xp || 0,
        connections: 0 // Would query from actual friendship data
      });
    }

    // Identify social leaders (high XP + many connections)
    const socialLeaders = Array.from(socialScores.values())
      .sort((a, b) => (b.connections + b.xp / 10000) - (a.connections + a.xp / 10000))
      .slice(0, Math.ceil(glyphs.length * 0.1)); // Top 10%

    if (socialLeaders.length >= 2) {
      return [{
        behaviorId: `hierarchy-${Date.now()}`,
        type: 'social-hierarchy',
        severity: 'low',
        description: `Social hierarchy detected: ${socialLeaders.length} influential glyphs emerging as civilization leaders`,
        participants: socialLeaders.map(l => l.glyphId),
        details: {
          leaders: socialLeaders,
          hierarchyDepth: 3,
          influence: 'These glyphs shape civilization direction'
        },
        detectedAt: new Date(),
        status: 'monitoring',
        action: 'Monitor for power consolidation, create leadership achievements'
      }];
    }

    return [];
  }

  /**
   * Detect achievement meta-strategies
   */
  async detectAchievementMetaStrategies() {
    const achievementCollection = this.db.getCollection('achievements');

    // Find most commonly unlocked achievement sequences
    const achievements = await achievementCollection.aggregate([
      {
        $group: {
          _id: '$achievementId',
          unlockedCount: { $sum: 1 },
          unlockers: { $push: '$glyphId' }
        }
      },
      { $sort: { unlockedCount: -1 } },
      { $limit: 10 }
    ]).toArray();

    const behaviors = [];

    // Check if many glyphs unlock same achievements
    for (const achievement of achievements) {
      const metaPercentage = achievement.unlockedCount / Math.max(1, achievement.unlockers.length);

      if (metaPercentage >= this.config.metaStrategyThreshold) {
        behaviors.push({
          behaviorId: `meta-${achievement._id}-${Date.now()}`,
          type: 'achievement-meta-strategy',
          severity: 'low',
          description: `Meta-strategy detected: ${achievement.unlockedCount} glyphs using same strategy for achievement`,
          details: {
            achievementId: achievement._id,
            adopters: achievement.unlockedCount,
            concentration: (metaPercentage * 100).toFixed(1) + '%'
          },
          detectedAt: new Date(),
          status: 'monitoring',
          action: 'Create counter-strategies or new alternative achievements'
        });
      }
    }

    return behaviors;
  }

  /**
   * Detect social network clusters
   */
  async detectSocialClusters() {
    const glyphCollection = this.db.getCollection('glyphs');

    const glyphs = await glyphCollection.find({})
      .project({ glyphId: 1, 'state.constellation': 1, 'state.stage': 1 })
      .toArray();

    if (glyphs.length < 5) {
      return [];
    }

    // Group by constellation (rough clustering)
    const constellationMap = new Map();
    for (const glyph of glyphs) {
      const constellation = glyph.state?.constellation || 'unaffiliated';
      if (!constellationMap.has(constellation)) {
        constellationMap.set(constellation, []);
      }
      constellationMap.get(constellation).push(glyph.glyphId);
    }

    const behaviors = [];

    // Detect strong clusters
    for (const [constellation, members] of constellationMap) {
      if (members.length >= this.config.allianceMinSize && constellation !== 'unaffiliated') {
        behaviors.push({
          behaviorId: `cluster-${constellation}-${Date.now()}`,
          type: 'social-cluster',
          severity: 'low',
          description: `Social cluster: ${members.length} glyphs forming strong ${constellation} community`,
          participants: members,
          details: {
            constellation,
            clusterSize: members.length,
            cohesion: 'High'
          },
          detectedAt: new Date(),
          status: 'monitoring',
          action: 'Create constellation-specific events and achievements'
        });
      }
    }

    return behaviors;
  }

  /**
   * Detect trading network communities
   */
  async detectTradingCommunities() {
    const tradeCollection = this.db.getCollection('trades');

    // Find glyphs who frequently trade with each other
    const trades = await tradeCollection.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: {
            trader1: { $min: ['$sellerId', '$buyerId'] },
            trader2: { $max: ['$sellerId', '$buyerId'] }
          },
          tradeCount: { $sum: 1 },
          totalVolume: { $sum: '$totalPrice' }
        }
      },
      { $match: { tradeCount: { $gte: 3 } } }, // 3+ trades = relationship
      { $sort: { tradeCount: -1 } },
      { $limit: 20 }
    ]).toArray();

    // Build trading network graph
    const network = new Map();
    for (const trade of trades) {
      const trader1 = trade._id.trader1;
      const trader2 = trade._id.trader2;

      if (!network.has(trader1)) network.set(trader1, []);
      if (!network.has(trader2)) network.set(trader2, []);

      network.get(trader1).push({ partner: trader2, trades: trade.tradeCount });
      network.get(trader2).push({ partner: trader1, trades: trade.tradeCount });
    }

    // Detect connected communities
    const behaviors = [];
    const visited = new Set();

    for (const [trader, connections] of network) {
      if (visited.has(trader) || connections.length < 2) continue;

      const community = new Set([trader]);
      const stack = [trader];

      while (stack.length > 0) {
        const current = stack.pop();
        if (visited.has(current)) continue;

        visited.add(current);
        community.add(current);

        if (network.has(current)) {
          for (const connection of network.get(current)) {
            if (!visited.has(connection.partner) && connection.trades >= 2) {
              stack.push(connection.partner);
            }
          }
        }
      }

      if (community.size >= this.config.allianceMinSize) {
        behaviors.push({
          behaviorId: `trade-community-${Date.now()}`,
          type: 'trading-community',
          severity: 'low',
          description: `Trading community: ${community.size} glyphs forming an interconnected trade network`,
          participants: Array.from(community),
          details: {
            communitySize: community.size,
            networkDensity: (trades.length / (community.size * (community.size - 1) / 2)).toFixed(2),
            economicPower: 'High'
          },
          detectedAt: new Date(),
          status: 'monitoring',
          action: 'Create trading rewards, monitor for monopolies'
        });
      }
    }

    return behaviors;
  }

  /**
   * Detect emergent quest type preferences
   */
  async detectEmergentQuestPreferences() {
    const questCollection = this.db.getCollection('questProgress');

    // Find preferred quest types
    const preferences = await questCollection.aggregate([
      {
        $group: {
          _id: '$questType',
          completions: { $sum: 1 },
          avgTime: { $avg: '$timeSpent' },
          completionRate: { $avg: '$completed' }
        }
      },
      { $sort: { completions: -1 } }
    ]).toArray();

    const behaviors = [];

    // Check for preference shifts
    if (preferences.length > 0) {
      const mostPopular = preferences[0];
      const popularityGap = preferences.length > 1
        ? (mostPopular.completions - preferences[1].completions) / preferences[1].completions
        : 0;

      if (popularityGap > 0.5) {
        behaviors.push({
          behaviorId: `quest-preference-${Date.now()}`,
          type: 'quest-preference-shift',
          severity: 'low',
          description: `Quest preference shift: Civilization heavily favoring ${mostPopular._id} quests`,
          details: {
            preferredType: mostPopular._id,
            completions: mostPopular.completions,
            completionRate: (mostPopular.completionRate * 100).toFixed(1) + '%',
            polarization: (popularityGap * 100).toFixed(1) + '%'
          },
          detectedAt: new Date(),
          status: 'monitoring',
          action: 'Rebalance quest rewards, introduce counter-preference quests'
        });
      }
    }

    return behaviors;
  }

  /**
   * Detect wealth accumulation patterns
   */
  async detectWealthAccumulationPatterns() {
    const glyphCollection = this.db.getCollection('glyphs');

    const glyphs = await glyphCollection.aggregate([
      { $match: { 'state.xp': { $exists: true } } },
      {
        $group: {
          _id: null,
          glyphs: { $push: { glyphId: '$glyphId', xp: '$state.xp' } },
          totalXp: { $sum: '$state.xp' },
          avgXp: { $avg: '$state.xp' },
          maxXp: { $max: '$state.xp' }
        }
      }
    ]).toArray();

    if (glyphs.length === 0) {
      return [];
    }

    const data = glyphs[0];
    const topPercent = Math.ceil(data.glyphs.length * 0.1);
    const topGlyphs = data.glyphs.sort((a, b) => b.xp - a.xp).slice(0, topPercent);
    const topWealthShare = topGlyphs.reduce((sum, g) => sum + g.xp, 0) / data.totalXp;

    const behaviors = [];

    if (topWealthShare > 0.5) {
      behaviors.push({
        behaviorId: `wealth-concentration-${Date.now()}`,
        type: 'wealth-concentration',
        severity: 'medium',
        description: `Wealth concentration: Top ${topPercent} glyphs hold ${(topWealthShare * 100).toFixed(1)}% of civilization XP`,
        participants: topGlyphs.map(g => g.glyphId),
        details: {
          topGlyphsCount: topPercent,
          wealthShare: (topWealthShare * 100).toFixed(1) + '%',
          maxXp: data.maxXp,
          averageXp: Math.floor(data.avgXp)
        },
        detectedAt: new Date(),
        status: 'warning',
        action: 'Consider wealth redistribution mechanisms, boost lower-tier progression'
      });
    }

    return behaviors;
  }

  /**
   * Record detected behavior in civilization narrative
   */
  async recordBehavior(behavior) {
    const behaviorId = behavior.behaviorId;

    this.detectedBehaviors.set(behaviorId, behavior);
    this.civilizationNarrative.emergentStructures.push(behavior);

    // Emit event for other systems
    await this.eventBus.emit('behavior:emergent-detected', {
      behaviorId,
      type: behavior.type,
      severity: behavior.severity,
      participants: behavior.participants,
      description: behavior.description
    });

    console.log(`🔮 Emergent behavior detected: ${behavior.type} (${behaviorId})`);

    // Trigger response
    await this.respondToEmergence(behavior);

    return {
      success: true,
      behaviorId,
      recorded: true
    };
  }

  /**
   * Respond to detected emergent behavior
   */
  async respondToEmergence(behavior) {
    const responseId = `response-${behavior.behaviorId}`;

    let response = {
      responseId,
      behaviorId: behavior.behaviorId,
      type: behavior.type,
      actions: []
    };

    switch (behavior.type) {
      case 'trading-cartel':
        response.actions.push({
          action: 'audit-trades',
          description: 'Audit recent trades by cartel members'
        });
        response.actions.push({
          action: 'create-achievement',
          achievementId: 'cartel-breaker',
          title: 'Cartel Breaker',
          description: 'Trade successfully outside detected cartels'
        });
        break;

      case 'guild-alliance':
        response.actions.push({
          action: 'create-event',
          eventType: 'diplomatic-summit',
          description: 'Create diplomatic events for alliances'
        });
        response.actions.push({
          action: 'enable-diplomacy-feature',
          feature: 'treaty-system'
        });
        break;

      case 'peaceful-faction':
        response.actions.push({
          action: 'create-achievement',
          achievementId: 'peace-keeper',
          title: 'Peace Keeper',
          description: 'Guild maintains peace for 30 days'
        });
        response.actions.push({
          action: 'create-quest',
          questType: 'cultural-exchange'
        });
        break;

      case 'social-hierarchy':
        response.actions.push({
          action: 'create-titles',
          titles: ['Chancellor', 'Senator', 'Councilor']
        });
        response.actions.push({
          action: 'create-achievement',
          achievementId: 'leader-of-leaders',
          title: 'Leader of Leaders'
        });
        break;

      case 'trading-community':
        response.actions.push({
          action: 'create-achievement',
          achievementId: 'trade-partner',
          title: 'Trade Partner'
        });
        response.actions.push({
          action: 'enable-feature',
          feature: 'trade-routes'
        });
        break;

      case 'wealth-concentration':
        response.actions.push({
          action: 'boost-lower-tier-rewards',
          description: 'Increase quest rewards for lower-tier glyphs'
        });
        response.actions.push({
          action: 'create-guild-tax',
          description: 'Allow guilds to redistribute wealth'
        });
        break;

      default:
        response.actions.push({
          action: 'monitor',
          description: 'Continue monitoring behavior'
        });
    }

    this.behaviorResponses.set(responseId, response);

    // Emit response event
    await this.eventBus.emit('behavior:response-activated', {
      responseId,
      behaviorId: behavior.behaviorId,
      actions: response.actions
    });

    return response;
  }

  /**
   * Get civilization narrative
   */
  getCivilizationNarrative() {
    return {
      timestamp: new Date(),
      emergentStructures: this.civilizationNarrative.emergentStructures.length,
      recentBehaviors: Array.from(this.detectedBehaviors.values())
        .sort((a, b) => b.detectedAt - a.detectedAt)
        .slice(0, 20),
      narrative: {
        title: 'Civilization Evolution',
        description: 'The LEDONOVA civilization is evolving with emergent structures and behaviors',
        structures: this.civilizationNarrative.emergentStructures.map(s => s.description),
        majorThemes: this.identifyMajorThemes()
      }
    };
  }

  /**
   * Identify major themes in civilization behavior
   */
  identifyMajorThemes() {
    const themes = new Map();

    for (const behavior of this.civilizationNarrative.emergentStructures) {
      const theme = behavior.type.split('-')[0];
      themes.set(theme, (themes.get(theme) || 0) + 1);
    }

    return Array.from(themes.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([theme, count]) => ({ theme, prevalence: count }));
  }

  /**
   * Start analysis scheduler
   */
  startAnalysisScheduler() {
    setInterval(async () => {
      try {
        const behaviors = await this.detectEmergentBehaviors();

        for (const behavior of behaviors) {
          await this.recordBehavior(behavior);
        }

        // Keep narrative manageable
        if (this.civilizationNarrative.emergentStructures.length > 100) {
          this.civilizationNarrative.emergentStructures = this.civilizationNarrative.emergentStructures.slice(-100);
        }
      } catch (error) {
        console.error('Emergent behavior detection failed:', error);
      }
    }, this.config.analysisInterval);
  }

  /**
   * Get behavior report
   */
  getBehaviorReport() {
    const behaviors = Array.from(this.detectedBehaviors.values());

    return {
      timestamp: new Date(),
      totalDetected: behaviors.length,
      byType: this.groupBehaviorsByType(behaviors),
      bySeverity: this.groupBehaviorsBySeverity(behaviors),
      activeResponses: this.behaviorResponses.size,
      civilizationNarrative: this.getCivilizationNarrative()
    };
  }

  /**
   * Group behaviors by type
   */
  groupBehaviorsByType(behaviors) {
    const groups = new Map();

    for (const behavior of behaviors) {
      if (!groups.has(behavior.type)) {
        groups.set(behavior.type, []);
      }
      groups.get(behavior.type).push(behavior);
    }

    return Object.fromEntries(groups);
  }

  /**
   * Group behaviors by severity
   */
  groupBehaviorsBySeverity(behaviors) {
    const severities = { low: [], medium: [], high: [] };

    for (const behavior of behaviors) {
      if (severities[behavior.severity]) {
        severities[behavior.severity].push(behavior);
      }
    }

    return severities;
  }

  /**
   * Document behavior for civilization history
   */
  documentBehavior(behavior) {
    return {
      timestamp: behavior.detectedAt,
      type: behavior.type,
      description: behavior.description,
      participants: behavior.participants,
      impact: behavior.severity,
      historicalSignificance: this.assessHistoricalSignificance(behavior)
    };
  }

  /**
   * Assess historical significance of behavior
   */
  assessHistoricalSignificance(behavior) {
    const severityScore = {
      low: 1,
      medium: 2,
      high: 3
    };

    const typeScore = {
      'trading-cartel': 2,
      'guild-alliance': 3,
      'peaceful-faction': 3,
      'social-hierarchy': 2,
      'achievement-meta-strategy': 1,
      'social-cluster': 1,
      'trading-community': 2,
      'quest-preference-shift': 1,
      'wealth-concentration': 3
    };

    const score = (severityScore[behavior.severity] || 1) * (typeScore[behavior.type] || 1);

    if (score >= 6) return 'civilization-altering';
    if (score >= 4) return 'significant';
    return 'notable';
  }
}

module.exports = EmergentBehaviorTracker;
