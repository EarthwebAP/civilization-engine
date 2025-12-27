/**
 * LEDONOVA Adaptive Economy System
 * Dynamically adjusts economic parameters based on civilization trends
 * Prevents inflation/deflation, maintains balanced supply/demand
 * Governed democratically via proposals
 */

class AdaptiveEconomySystem {
  constructor(database, eventBus, civilizationAnalytics, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.analytics = civilizationAnalytics;

    this.config = {
      enableAdaptiveEconomy: config.enableAdaptiveEconomy !== false,
      analysisInterval: config.analysisInterval || 60 * 60 * 1000, // 1 hour
      inflationThreshold: config.inflationThreshold || 0.15, // 15% inflation
      deflationThreshold: config.deflationThreshold || -0.15, // -15% deflation
      minTradingFee: config.minTradingFee || 1, // 1% minimum
      maxTradingFee: config.maxTradingFee || 15, // 15% maximum
      baseTradingFee: config.baseTradingFee || 5, // 5% default
      ...config
    };

    // Economic state tracking
    this.economicState = {
      currentTradingFee: this.config.baseTradingFee,
      guildTreasuryTax: 0,
      itemSinks: {
        achievementCost: 0, // Cost to reset achievement progress
        prestigeResetCost: 1000000, // XP cost to reset prestige
        cosmetics: {} // Cosmetic pricing
      },
      currencySinks: [
        // Activities that remove XP/items from circulation
      ],
      currencyGenerators: [
        // Activities that create new XP/items
      ]
    };

    // Economic metrics history (last 7 days)
    this.economicHistory = [];

    // Proposed economic changes
    this.proposedChanges = new Map();

    // Economic health indicators
    this.healthIndicators = {
      inflationRate: 0,
      priceStability: 1.0, // 1.0 = perfectly stable
      tradingVolume: 0,
      averageItemPrice: 0,
      liquidityIndex: 0,
      wealthGini: 0 // Wealth inequality (0 = equal, 1 = one player has all)
    };
  }

  /**
   * Initialize adaptive economy system
   */
  async initialize() {
    console.log('💰 Initializing adaptive economy system...');

    // Load current economic state
    await this.loadEconomicState();

    // Start analysis scheduler
    this.startAnalysisScheduler();

    console.log('✓ Adaptive economy system initialized');
    return true;
  }

  /**
   * Analyze current economic health
   */
  async analyzeEconomicHealth() {
    console.log('📊 Analyzing civilization economic health...');

    const tradeCollection = this.db.getCollection('trades');
    const glyphCollection = this.db.getCollection('glyphs');

    // 1. Calculate inflation rate
    const inflationRate = await this.calculateInflationRate();

    // 2. Analyze trading patterns
    const tradingMetrics = await this.analyzeTradingMetrics(tradeCollection);

    // 3. Calculate wealth distribution
    const wealthMetrics = await this.analyzeWealthDistribution(glyphCollection);

    // 4. Assess price stability
    const priceStability = await this.calculatePriceStability(tradeCollection);

    // 5. Calculate liquidity index
    const liquidityIndex = await this.calculateLiquidityIndex(tradingMetrics);

    // Update health indicators
    this.healthIndicators = {
      inflationRate,
      priceStability,
      tradingVolume: tradingMetrics.totalVolume,
      averageItemPrice: tradingMetrics.averagePrice,
      liquidityIndex,
      wealthGini: wealthMetrics.giniCoefficient
    };

    return {
      timestamp: new Date(),
      health: this.healthIndicators,
      status: this.assessEconomicStatus(),
      recommendations: this.generateEconomicRecommendations()
    };
  }

  /**
   * Calculate inflation rate based on historical price data
   */
  async calculateInflationRate() {
    if (this.economicHistory.length < 2) {
      return 0;
    }

    const current = this.economicHistory[this.economicHistory.length - 1];
    const previous = this.economicHistory[Math.max(0, this.economicHistory.length - 24)]; // 24 hours ago

    if (previous.averagePrice === 0) {
      return 0;
    }

    const inflationRate = (current.averagePrice - previous.averagePrice) / previous.averagePrice;
    return parseFloat((inflationRate * 100).toFixed(2));
  }

  /**
   * Analyze trading metrics
   */
  async analyzeTradingMetrics(tradeCollection) {
    const trades = await tradeCollection.aggregate([
      { $match: { status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTrades: { $sum: 1 },
          totalVolume: { $sum: '$totalPrice' },
          averagePrice: { $avg: '$totalPrice' },
          maxPrice: { $max: '$totalPrice' },
          minPrice: { $min: '$totalPrice' }
        }
      }
    ]).toArray();

    return trades[0] || {
      totalTrades: 0,
      totalVolume: 0,
      averagePrice: 0,
      maxPrice: 0,
      minPrice: 0
    };
  }

  /**
   * Analyze wealth distribution (Gini coefficient)
   */
  async analyzeWealthDistribution(glyphCollection) {
    const glyphs = await glyphCollection.find({})
      .project({ xp: 1, state: 1 })
      .toArray();

    if (glyphs.length === 0) {
      return { giniCoefficient: 0, averageWealth: 0, medianWealth: 0 };
    }

    const wealths = glyphs.map(g => g.state?.xp || 0).sort((a, b) => a - b);
    const totalWealth = wealths.reduce((sum, w) => sum + w, 0);
    const averageWealth = totalWealth / wealths.length;

    // Calculate Gini coefficient (0 = perfect equality, 1 = perfect inequality)
    let giniNumerator = 0;
    for (let i = 0; i < wealths.length; i++) {
      giniNumerator += (i + 1) * wealths[i];
    }

    const giniCoefficient = (2 * giniNumerator) / (wealths.length * totalWealth) - (wealths.length + 1) / wealths.length;

    return {
      giniCoefficient: Math.max(0, parseFloat(giniCoefficient.toFixed(4))),
      averageWealth: Math.floor(averageWealth),
      medianWealth: wealths[Math.floor(wealths.length / 2)],
      top10Percent: wealths.slice(-Math.ceil(wealths.length * 0.1)).reduce((sum, w) => sum + w, 0),
      bottom50Percent: wealths.slice(0, Math.floor(wealths.length * 0.5)).reduce((sum, w) => sum + w, 0)
    };
  }

  /**
   * Calculate price stability
   */
  async calculatePriceStability(tradeCollection) {
    const prices = await tradeCollection.find({ status: 'completed' })
      .project({ totalPrice: 1 })
      .limit(1000)
      .toArray();

    if (prices.length < 2) {
      return 1.0; // Perfect stability with insufficient data
    }

    const priceList = prices.map(p => p.totalPrice);
    const average = priceList.reduce((sum, p) => sum + p, 0) / priceList.length;
    const variance = priceList.reduce((sum, p) => sum + Math.pow(p - average, 2), 0) / priceList.length;
    const stdDev = Math.sqrt(variance);

    // Coefficient of variation (lower = more stable)
    const cv = average === 0 ? 0 : stdDev / average;

    // Convert to stability score (1.0 = perfect stability, approaches 0 for high volatility)
    const stability = 1 / (1 + cv);
    return parseFloat(stability.toFixed(4));
  }

  /**
   * Calculate liquidity index
   */
  async calculateLiquidityIndex(tradingMetrics) {
    // Liquidity = active traders / total glyphs
    const glyphCollection = this.db.getCollection('glyphs');
    const totalGlyphs = await glyphCollection.countDocuments();

    const activeTradersCount = Math.min(
      totalGlyphs,
      Math.ceil(tradingMetrics.totalTrades / 10) // Rough estimate
    );

    const liquidityIndex = totalGlyphs === 0 ? 0 : activeTradersCount / totalGlyphs;
    return parseFloat(liquidityIndex.toFixed(4));
  }

  /**
   * Assess current economic status
   */
  assessEconomicStatus() {
    const { inflationRate, priceStability, wealthGini } = this.healthIndicators;

    let status = 'healthy';
    let issues = [];

    // Check inflation
    if (inflationRate > this.config.inflationThreshold) {
      status = 'inflationary';
      issues.push(`High inflation: ${inflationRate}%`);
    } else if (inflationRate < -this.config.deflationThreshold) {
      status = 'deflationary';
      issues.push(`Deflation: ${inflationRate}%`);
    }

    // Check price stability
    if (priceStability < 0.5) {
      issues.push('Unstable pricing');
    }

    // Check wealth inequality
    if (wealthGini > 0.6) {
      issues.push('High wealth inequality');
    }

    return {
      status,
      issues,
      severity: issues.length === 0 ? 'none' : issues.length === 1 ? 'low' : 'high'
    };
  }

  /**
   * Generate economic recommendations
   */
  generateEconomicRecommendations() {
    const recommendations = [];
    const { inflationRate, priceStability, wealthGini } = this.healthIndicators;

    // Inflation/Deflation recommendations
    if (inflationRate > this.config.inflationThreshold) {
      recommendations.push({
        type: 'inflation-control',
        action: 'Increase trading fees or add currency sinks',
        reason: `Inflation rate: ${inflationRate}%`,
        suggestedChange: 'Increase trading fee by 1-2%'
      });
    } else if (inflationRate < -this.config.deflationThreshold) {
      recommendations.push({
        type: 'deflation-control',
        action: 'Decrease trading fees or add currency generators',
        reason: `Deflation rate: ${inflationRate}%`,
        suggestedChange: 'Decrease trading fee by 1-2%'
      });
    }

    // Price stability recommendations
    if (priceStability < 0.5) {
      recommendations.push({
        type: 'price-stability',
        action: 'Implement price controls or increase liquidity',
        reason: 'High price volatility',
        suggestedChange: 'Encourage trading with rewards or fix item pricing'
      });
    }

    // Wealth distribution recommendations
    if (wealthGini > 0.6) {
      recommendations.push({
        type: 'wealth-distribution',
        action: 'Implement wealth redistributive mechanisms',
        reason: `High inequality (Gini: ${wealthGini})`,
        suggestedChange: 'Create guild taxes or progressive rewards'
      });
    }

    // Liquidity recommendations
    if (this.healthIndicators.liquidityIndex < 0.3) {
      recommendations.push({
        type: 'liquidity',
        action: 'Encourage trading through bonuses',
        reason: 'Low market liquidity',
        suggestedChange: 'Offer trading rewards or commission reductions'
      });
    }

    return recommendations;
  }

  /**
   * Propose economic change (via governance)
   */
  async proposeEconomicChange(proposerId, change) {
    const changeId = `econ-change-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const proposal = {
      changeId,
      proposerId,
      type: 'economic',
      change: {
        parameter: change.parameter,
        currentValue: this.getEconomicParameter(change.parameter),
        proposedValue: change.proposedValue,
        rationale: change.rationale
      },
      createdAt: new Date(),
      status: 'proposed'
    };

    this.proposedChanges.set(changeId, proposal);

    // Emit event for governance system to handle voting
    await this.eventBus.emit('economy:change-proposed', {
      changeId,
      proposerId,
      parameter: change.parameter,
      currentValue: proposal.change.currentValue,
      proposedValue: change.proposedValue
    });

    return {
      success: true,
      changeId,
      proposal
    };
  }

  /**
   * Get economic parameter value
   */
  getEconomicParameter(parameter) {
    switch (parameter) {
      case 'trading-fee':
        return this.economicState.currentTradingFee;
      case 'guild-treasury-tax':
        return this.economicState.guildTreasuryTax;
      case 'prestige-reset-cost':
        return this.economicState.itemSinks.prestigeResetCost;
      default:
        return null;
    }
  }

  /**
   * Apply approved economic change
   */
  async applyEconomicChange(changeId, proposalResult) {
    const proposal = this.proposedChanges.get(changeId);

    if (!proposal) {
      return { success: false, reason: 'Change not found' };
    }

    if (proposalResult.status !== 'passed') {
      proposal.status = 'rejected';
      return { success: false, reason: 'Proposal did not pass' };
    }

    const { parameter, proposedValue } = proposal.change;

    switch (parameter) {
      case 'trading-fee':
        const newFee = Math.max(
          this.config.minTradingFee,
          Math.min(this.config.maxTradingFee, proposedValue)
        );
        this.economicState.currentTradingFee = newFee;
        break;

      case 'guild-treasury-tax':
        this.economicState.guildTreasuryTax = Math.max(0, Math.min(50, proposedValue)); // 0-50%
        break;

      case 'prestige-reset-cost':
        this.economicState.itemSinks.prestigeResetCost = proposedValue;
        break;

      default:
        return { success: false, reason: 'Unknown parameter' };
    }

    proposal.status = 'approved';
    proposal.appliedAt = new Date();

    // Save to database
    const economicCollection = this.db.getCollection('economicChanges');
    await economicCollection.insertOne({
      changeId,
      proposal,
      appliedAt: new Date()
    });

    // Emit event
    await this.eventBus.emit('economy:change-applied', {
      changeId,
      parameter,
      oldValue: proposal.change.currentValue,
      newValue: proposedValue
    });

    console.log(`✓ Economic change applied: ${parameter} = ${proposedValue}`);

    return {
      success: true,
      changeId,
      parameter,
      newValue: proposedValue
    };
  }

  /**
   * Add currency sink (activity that removes XP from circulation)
   */
  addCurrencySink(sinkId, name, description, xpCost) {
    this.economicState.currencySinks.push({
      sinkId,
      name,
      description,
      xpCost,
      addedAt: new Date()
    });

    return {
      success: true,
      sinkId
    };
  }

  /**
   * Add currency generator (activity that creates XP)
   */
  addCurrencyGenerator(generatorId, name, description, xpReward) {
    this.economicState.currencyGenerators.push({
      generatorId,
      name,
      description,
      xpReward,
      addedAt: new Date()
    });

    return {
      success: true,
      generatorId
    };
  }

  /**
   * Calculate net money supply change
   */
  calculateMoneySupplyChange() {
    const sinkTotal = this.economicState.currencySinks.reduce((sum, sink) => sum + sink.xpCost, 0);
    const generatorTotal = this.economicState.currencyGenerators.reduce((sum, gen) => sum + gen.xpReward, 0);

    return {
      totalSinks: sinkTotal,
      totalGenerators: generatorTotal,
      netChange: generatorTotal - sinkTotal,
      balanced: Math.abs(generatorTotal - sinkTotal) < 100
    };
  }

  /**
   * Get economic state
   */
  getEconomicState() {
    return {
      timestamp: new Date(),
      currentTradingFee: this.economicState.currentTradingFee,
      guildTreasuryTax: this.economicState.guildTreasuryTax,
      itemSinks: this.economicState.itemSinks,
      healthIndicators: this.healthIndicators,
      moneySupply: this.calculateMoneySupplyChange(),
      status: this.assessEconomicStatus()
    };
  }

  /**
   * Get economic report
   */
  getEconomicReport() {
    const recommendations = this.generateEconomicRecommendations();

    return {
      timestamp: new Date(),
      currentState: this.getEconomicState(),
      recommendations,
      pendingChanges: Array.from(this.proposedChanges.values())
        .filter(p => p.status === 'proposed'),
      recentChanges: Array.from(this.proposedChanges.values())
        .filter(p => p.status === 'approved')
        .slice(-10)
    };
  }

  /**
   * Start analysis scheduler
   */
  startAnalysisScheduler() {
    setInterval(async () => {
      try {
        const health = await this.analyzeEconomicHealth();

        // Record to history
        this.economicHistory.push({
          timestamp: new Date(),
          inflationRate: health.health.inflationRate,
          averagePrice: health.health.averageItemPrice,
          tradingVolume: health.health.tradingVolume,
          wealthGini: health.health.wealthGini,
          status: health.status.status
        });

        // Keep last 168 hours (7 days)
        if (this.economicHistory.length > 168) {
          this.economicHistory.shift();
        }

        // Emit health update event
        await this.eventBus.emit('economy:health-update', health);

        // Check if intervention needed
        if (health.status.severity === 'high') {
          await this.eventBus.emit('economy:intervention-needed', {
            issues: health.status.issues,
            recommendations: health.recommendations
          });
        }
      } catch (error) {
        console.error('Economic analysis failed:', error);
      }
    }, this.config.analysisInterval);
  }

  /**
   * Load economic state from database
   */
  async loadEconomicState() {
    const economicCollection = this.db.getCollection('economicState');

    try {
      const saved = await economicCollection.findOne({});
      if (saved) {
        this.economicState = saved.state;
      }
    } catch (error) {
      console.log('No previous economic state found, using defaults');
    }
  }

  /**
   * Save economic state to database
   */
  async saveEconomicState() {
    const economicCollection = this.db.getCollection('economicState');

    await economicCollection.updateOne(
      { _id: 'current' },
      { $set: { state: this.economicState, timestamp: new Date() } },
      { upsert: true }
    );
  }

  /**
   * Get item pricing recommendations
   */
  getPricingRecommendations() {
    const tradingMetrics = this.healthIndicators;

    return {
      currentAveragePrice: tradingMetrics.averageItemPrice,
      priceStability: tradingMetrics.priceStability,
      recommendations: [
        {
          tier: 'common',
          recommendedPrice: Math.floor(tradingMetrics.averageItemPrice * 0.7),
          reason: 'Lower price for basic items'
        },
        {
          tier: 'rare',
          recommendedPrice: Math.floor(tradingMetrics.averageItemPrice * 1.5),
          reason: 'Higher price for rare items'
        },
        {
          tier: 'legendary',
          recommendedPrice: Math.floor(tradingMetrics.averageItemPrice * 3),
          reason: 'Premium pricing for legendary items'
        }
      ]
    };
  }
}

module.exports = AdaptiveEconomySystem;
