/**
 * LEDONOVA Machine Learning Integration
 * Predictive models for churn, recommendations, and optimization
 * Enables fully personalized, adaptive civilization
 */

class MLIntegrationEngine {
  constructor(database, eventBus, civilizationAnalytics, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.analytics = civilizationAnalytics;

    this.config = {
      enableMLModels: config.enableMLModels !== false,
      trainingInterval: config.trainingInterval || 7 * 24 * 60 * 60 * 1000, // Weekly training
      churnPredictionThreshold: config.churnPredictionThreshold || 0.7, // 70% probability
      recommendationCount: config.recommendationCount || 5,
      similarityThreshold: config.similarityThreshold || 0.6,
      ...config
    };

    // Trained models
    this.models = {
      churnPredictor: null,
      friendRecommender: null,
      guildRecommender: null,
      questRecommender: null,
      tierOptimizer: null,
      economicPredictor: null
    };

    // Training data cache
    this.trainingData = {
      glyphFeatures: new Map(),
      guildFeatures: new Map(),
      questFeatures: new Map(),
      interactionPatterns: []
    };

    // Model performance metrics
    this.modelMetrics = {
      churnAccuracy: 0,
      recommendationClickThrough: 0,
      economicPredictionError: 0
    };
  }

  /**
   * Initialize ML engine
   */
  async initialize() {
    console.log('🧠 Initializing ML integration engine...');

    // Start training scheduler
    this.startTrainingScheduler();

    // Train initial models
    await this.trainAllModels();

    console.log('✓ ML integration engine initialized');
    return true;
  }

  /**
   * Churn Prediction Model
   * Predict which glyphs are likely to stop playing
   */
  async trainChurnPredictor() {
    console.log('📊 Training churn prediction model...');

    const glyphCollection = this.db.getCollection('glyphs');
    const glyphs = await glyphCollection.find({}).toArray();

    const trainingSet = [];

    for (const glyph of glyphs) {
      const features = await this.extractGlyphFeatures(glyph);
      const churnLabel = await this.getChurnLabel(glyph);

      trainingSet.push({ features, label: churnLabel });
    }

    // Simple logistic regression model
    this.models.churnPredictor = {
      type: 'logistic-regression',
      weights: this.fitLogisticRegression(trainingSet),
      trainedAt: new Date(),
      accuracy: this.evaluateChurnModel(trainingSet)
    };

    this.modelMetrics.churnAccuracy = this.models.churnPredictor.accuracy;

    console.log(`✓ Churn predictor trained (accuracy: ${(this.models.churnPredictor.accuracy * 100).toFixed(1)}%)`);
    return this.models.churnPredictor;
  }

  /**
   * Extract features from glyph data
   */
  async extractGlyphFeatures(glyph) {
    const state = glyph.state || {};
    const gamification = glyph.gamification || {};

    return {
      xp: state.xp || 0,
      stage: state.stage || 1,
      daysSinceCreation: (Date.now() - (glyph.createdAt?.getTime() || 0)) / (24 * 60 * 60 * 1000),
      daysSinceLastActivity: (Date.now() - (glyph.updatedAt?.getTime() || 0)) / (24 * 60 * 60 * 1000),
      questsCompleted: gamification.questsCompleted || 0,
      achievementsUnlocked: gamification.achievementCount || 0,
      friendCount: gamification.friendCount || 0,
      guildMembership: state.guildId ? 1 : 0,
      prestige: state.prestige || 0,
      loginStreak: gamification.loginStreak || 0,
      cosmeticsOwned: gamification.cosmetics?.length || 0
    };
  }

  /**
   * Determine if glyph has churned (hasn't logged in for 30+ days)
   */
  async getChurnLabel(glyph) {
    const lastActivity = glyph.updatedAt || glyph.createdAt;
    const daysSinceActivity = (Date.now() - lastActivity.getTime()) / (24 * 60 * 60 * 1000);
    return daysSinceActivity > 30 ? 1 : 0; // 1 = churned, 0 = active
  }

  /**
   * Fit logistic regression model
   */
  fitLogisticRegression(trainingSet) {
    // Simplified logistic regression: weighted feature importance
    const positiveExamples = trainingSet.filter(x => x.label === 1);
    const negativeExamples = trainingSet.filter(x => x.label === 0);

    const weights = {};
    const allFeatures = Object.keys(trainingSet[0]?.features || {});

    for (const feature of allFeatures) {
      const posAvg = this.average(positiveExamples.map(x => x.features[feature]));
      const negAvg = this.average(negativeExamples.map(x => x.features[feature]));

      // Features that differentiate churned vs active
      weights[feature] = posAvg > negAvg ? -1 : 1; // Inverted: high value = low churn
    }

    return weights;
  }

  /**
   * Evaluate churn model accuracy
   */
  evaluateChurnModel(trainingSet) {
    let correct = 0;

    for (const example of trainingSet) {
      const prediction = this.predictChurnProbability(example.features);
      const predictedLabel = prediction > 0.5 ? 1 : 0;
      if (predictedLabel === example.label) correct++;
    }

    return correct / trainingSet.length;
  }

  /**
   * Predict churn probability for a glyph
   */
  async predictChurnProbability(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph || !this.models.churnPredictor) {
      return 0;
    }

    const features = await this.extractGlyphFeatures(glyph);
    return this.sigmoid(this.computeScore(features, this.models.churnPredictor.weights));
  }

  /**
   * Friend Recommendation Model
   * Recommend friends based on playstyle similarity
   */
  async trainFriendRecommender() {
    console.log('👥 Training friend recommendation model...');

    const glyphCollection = this.db.getCollection('glyphs');
    const glyphs = await glyphCollection.find({}).toArray();

    // Calculate similarity matrix
    const similarityMatrix = new Map();

    for (let i = 0; i < glyphs.length; i++) {
      for (let j = i + 1; j < glyphs.length; j++) {
        const similarity = this.calculateGlyphSimilarity(glyphs[i], glyphs[j]);
        if (similarity > this.config.similarityThreshold) {
          const key = `${glyphs[i].glyphId}-${glyphs[j].glyphId}`;
          similarityMatrix.set(key, similarity);
        }
      }
    }

    this.models.friendRecommender = {
      type: 'collaborative-filtering',
      similarityMatrix,
      trainedAt: new Date(),
      pairCount: similarityMatrix.size
    };

    console.log(`✓ Friend recommender trained (${similarityMatrix.size} similar pairs)`);
    return this.models.friendRecommender;
  }

  /**
   * Calculate similarity between two glyphs
   */
  calculateGlyphSimilarity(glyph1, glyph2) {
    const state1 = glyph1.state || {};
    const state2 = glyph2.state || {};
    const game1 = glyph1.gamification || {};
    const game2 = glyph2.gamification || {};

    // Similarity factors (0 to 1)
    const stageSimilarity = 1 - Math.abs((state1.stage || 1) - (state2.stage || 1)) / 100;
    const questSimilarity = this.cosineDistance(
      game1.questPreferences || [],
      game2.questPreferences || []
    );
    const achievementSimilarity = 1 - Math.abs(
      (game1.achievementCount || 0) - (game2.achievementCount || 0)
    ) / 100;
    const guildSimilarity = (state1.guildId === state2.guildId && state1.guildId) ? 1 : 0;
    const prestigeSimilarity = 1 - Math.abs((state1.prestige || 0) - (state2.prestige || 0)) / 100;

    // Weighted average
    return (stageSimilarity * 0.2 + questSimilarity * 0.3 + achievementSimilarity * 0.2 +
            guildSimilarity * 0.15 + prestigeSimilarity * 0.15);
  }

  /**
   * Get friend recommendations for a glyph
   */
  async recommendFriends(glyphId, limit = 5) {
    if (!this.models.friendRecommender) {
      return [];
    }

    const friendshipCollection = this.db.getCollection('friendships');
    const existingFriends = await friendshipCollection.findOne({ glyphId });
    const existingIds = new Set(existingFriends?.friends || []);

    const candidates = [];

    for (const [key, similarity] of this.models.friendRecommender.similarityMatrix) {
      const [glyph1, glyph2] = key.split('-');
      const candidate = glyph1 === glyphId ? glyph2 : (glyph2 === glyphId ? glyph1 : null);

      if (candidate && !existingIds.has(candidate)) {
        candidates.push({ glyphId: candidate, similarity });
      }
    }

    return candidates
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  /**
   * Guild Recommendation Model
   * Recommend guilds based on player preferences and play style
   */
  async trainGuildRecommender() {
    console.log('🏛️ Training guild recommendation model...');

    const guildCollection = this.db.getCollection('guilds');
    const guilds = await guildCollection.find({}).toArray();

    // Extract guild profiles
    for (const guild of guilds) {
      const profile = await this.extractGuildProfile(guild);
      this.trainingData.guildFeatures.set(guild.guildId, profile);
    }

    this.models.guildRecommender = {
      type: 'content-based',
      guildProfiles: this.trainingData.guildFeatures,
      trainedAt: new Date(),
      guildCount: guilds.length
    };

    console.log(`✓ Guild recommender trained (${guilds.length} guilds)`);
    return this.models.guildRecommender;
  }

  /**
   * Extract guild profile features
   */
  async extractGuildProfile(guild) {
    return {
      guildId: guild.guildId,
      memberCount: guild.members?.length || 0,
      avgMemberXp: this.average((guild.members || []).map(m => m.xp || 0)),
      warsCount: guild.wars?.length || 0,
      treasury: guild.treasury?.totalXp || 0,
      level: guild.guildLevel || 1,
      playStyle: guild.playStyle || 'balanced', // 'war', 'trade', 'culture', 'balanced'
      focusAreas: guild.focusAreas || ['quests'],
      activityLevel: 'high' // Would calculate from recent activity
    };
  }

  /**
   * Get guild recommendations for a glyph
   */
  async recommendGuilds(glyphId, limit = 5) {
    const glyphCollection = this.db.getCollection('glyphs');
    const glyph = await glyphCollection.findOne({ glyphId });

    if (!glyph || !this.models.guildRecommender) {
      return [];
    }

    const glyphProfile = await this.extractGlyphFeatures(glyph);
    const recommendations = [];

    for (const [guildId, guildProfile] of this.models.guildRecommender.guildProfiles) {
      // Skip if already in guild
      if (glyph.state?.guildId === guildId) continue;

      const compatibility = this.calculateGuildCompatibility(glyphProfile, guildProfile);
      recommendations.push({ guildId, compatibility });
    }

    return recommendations
      .sort((a, b) => b.compatibility - a.compatibility)
      .slice(0, limit);
  }

  /**
   * Calculate compatibility between glyph and guild
   */
  calculateGuildCompatibility(glyphProfile, guildProfile) {
    const stageFit = Math.max(0, 1 - Math.abs(glyphProfile.stage - guildProfile.avgMemberXp / 10000) / 10);
    const warPreference = guildProfile.playStyle === 'war' ? 0.5 : 1;
    const memberDensity = Math.min(1, guildProfile.memberCount / 500); // Max 500 members
    const activityMatch = glyphProfile.questsCompleted > 10 ? 1 : 0.5;

    return (stageFit * 0.3 + warPreference * 0.2 + memberDensity * 0.3 + activityMatch * 0.2);
  }

  /**
   * Quest Recommendation Model
   * Personalized quest suggestions based on history
   */
  async trainQuestRecommender() {
    console.log('⚔️ Training quest recommendation model...');

    const questCollection = this.db.getCollection('questProgress');
    const quests = await questCollection.aggregate([
      { $group: { _id: '$questId', completionCount: { $sum: 1 }, avgTime: { $avg: '$timeSpent' } } }
    ]).toArray();

    for (const quest of quests) {
      this.trainingData.questFeatures.set(quest._id, {
        questId: quest._id,
        popularity: quest.completionCount,
        averageTime: quest.avgTime || 0
      });
    }

    this.models.questRecommender = {
      type: 'collaborative-filtering',
      questProfiles: this.trainingData.questFeatures,
      trainedAt: new Date(),
      questCount: quests.length
    };

    console.log(`✓ Quest recommender trained (${quests.length} quests)`);
    return this.models.questRecommender;
  }

  /**
   * Get quest recommendations for a glyph
   */
  async recommendQuests(glyphId, limit = 5) {
    const glyphCollection = this.db.getCollection('glyphs');
    const questCollection = this.db.getCollection('questProgress');

    const glyph = await glyphCollection.findOne({ glyphId });
    if (!glyph) return [];

    const completedQuests = await questCollection
      .find({ glyphId })
      .project({ questId: 1 })
      .toArray();
    const completedIds = new Set(completedQuests.map(q => q.questId));

    const recommendations = [];

    for (const [questId, profile] of this.models.questRecommender?.questProfiles || []) {
      if (completedIds.has(questId)) continue;

      // Recommend based on glyph's skill level and completed quest types
      const skillFit = this.calculateQuestSkillFit(glyph, profile);
      if (skillFit > 0.4) {
        recommendations.push({ questId, relevanceScore: skillFit });
      }
    }

    return recommendations
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, limit);
  }

  /**
   * Calculate how well a quest matches glyph's skill
   */
  calculateQuestSkillFit(glyph, questProfile) {
    const glyphXp = glyph.state?.xp || 0;
    const glyphStage = glyph.state?.stage || 1;
    const questPopularity = (questProfile.popularity || 0) / 100; // Normalize

    // Combine factors
    const stageFit = Math.max(0, 1 - Math.abs(glyphStage - questProfile.averageTime / 10000) / 10);
    const popularityMatch = Math.min(1, questPopularity);

    return (stageFit * 0.6 + popularityMatch * 0.4);
  }

  /**
   * Leaderboard Tier Optimizer
   * Dynamically adjust tier boundaries based on distribution
   */
  async trainTierOptimizer() {
    console.log('🏆 Training leaderboard tier optimizer...');

    const glyphCollection = this.db.getCollection('glyphs');
    const glyphs = await glyphCollection.find({})
      .project({ 'state.xp': 1 })
      .toArray();

    const xpValues = glyphs.map(g => g.state?.xp || 0).sort((a, b) => b - a);

    // Calculate optimal tier boundaries using natural clustering
    const tiers = {
      diamond: xpValues[Math.floor(xpValues.length * 0.02)],    // Top 2%
      platinum: xpValues[Math.floor(xpValues.length * 0.10)],   // Top 10%
      gold: xpValues[Math.floor(xpValues.length * 0.25)],       // Top 25%
      silver: xpValues[Math.floor(xpValues.length * 0.50)],     // Top 50%
      bronze: 0
    };

    this.models.tierOptimizer = {
      type: 'distribution-based',
      tierBoundaries: tiers,
      glyphCount: glyphs.length,
      trainedAt: new Date()
    };

    console.log(`✓ Tier optimizer trained (${glyphs.length} glyphs)`);
    return this.models.tierOptimizer;
  }

  /**
   * Get optimized tier boundaries
   */
  getOptimizedTiers() {
    return this.models.tierOptimizer?.tierBoundaries || {
      diamond: 500000,
      platinum: 250000,
      gold: 100000,
      silver: 25000,
      bronze: 0
    };
  }

  /**
   * Economic Prediction Model
   * Forecast market trends
   */
  async trainEconomicPredictor() {
    console.log('💹 Training economic prediction model...');

    // Use analytics history to train time-series model
    const history = this.analytics.metricSnapshots || [];

    if (history.length < 10) {
      this.models.economicPredictor = {
        type: 'simple-trend',
        trainedAt: new Date(),
        readyForPrediction: false
      };
      return this.models.economicPredictor;
    }

    // Extract trend from history
    const inflationTrend = this.calculateTrend(history.map(h => h.trends.xpInflation || 0));
    const engagementTrend = this.calculateTrend(history.map(h => h.trends.engagementRate || 0));
    const retentionTrend = this.calculateTrend(history.map(h => h.trends.retentionRate || 0));

    this.models.economicPredictor = {
      type: 'linear-regression',
      trends: {
        inflation: inflationTrend,
        engagement: engagementTrend,
        retention: retentionTrend
      },
      trainedAt: new Date(),
      readyForPrediction: true
    };

    console.log('✓ Economic predictor trained');
    return this.models.economicPredictor;
  }

  /**
   * Predict economic metrics
   */
  predictEconomicMetrics(hoursAhead = 24) {
    if (!this.models.economicPredictor?.readyForPrediction) {
      return null;
    }

    const trends = this.models.economicPredictor.trends;

    return {
      hoursAhead,
      predictedInflation: (trends.inflation.slope * hoursAhead + trends.inflation.intercept).toFixed(2),
      predictedEngagement: Math.max(0, (trends.engagement.slope * hoursAhead + trends.engagement.intercept).toFixed(2)),
      predictedRetention: Math.max(0, (trends.retention.slope * hoursAhead + trends.retention.intercept).toFixed(2)),
      confidence: 0.75,
      recommendations: this.generateEconomicRecommendations(trends)
    };
  }

  /**
   * Generate economic recommendations from trends
   */
  generateEconomicRecommendations(trends) {
    const recommendations = [];

    if (trends.inflation.slope > 0.05) {
      recommendations.push('Inflation rising - consider increasing trading fees');
    }
    if (trends.engagement.slope < -0.02) {
      recommendations.push('Engagement declining - boost quest rewards');
    }
    if (trends.retention.slope < -0.01) {
      recommendations.push('Retention declining - implement retention events');
    }

    return recommendations;
  }

  /**
   * Train all models
   */
  async trainAllModels() {
    try {
      await this.trainChurnPredictor();
      await this.trainFriendRecommender();
      await this.trainGuildRecommender();
      await this.trainQuestRecommender();
      await this.trainTierOptimizer();
      await this.trainEconomicPredictor();

      console.log('✓ All ML models trained successfully');

      // Emit training complete event
      await this.eventBus.emit('ml:training-complete', {
        timestamp: new Date(),
        modelsCount: Object.values(this.models).filter(m => m).length
      });

      return {
        success: true,
        modelsCount: Object.values(this.models).filter(m => m).length,
        timestamp: new Date()
      };
    } catch (error) {
      console.error('ML model training failed:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Helper: Average
   */
  average(numbers) {
    if (numbers.length === 0) return 0;
    return numbers.reduce((a, b) => a + b, 0) / numbers.length;
  }

  /**
   * Helper: Sigmoid function
   */
  sigmoid(x) {
    return 1 / (1 + Math.exp(-x));
  }

  /**
   * Helper: Compute score from features and weights
   */
  computeScore(features, weights) {
    let score = 0;
    for (const [feature, weight] of Object.entries(weights)) {
      score += (features[feature] || 0) * weight;
    }
    return score;
  }

  /**
   * Helper: Cosine distance
   */
  cosineDistance(vec1, vec2) {
    if (vec1.length === 0 && vec2.length === 0) return 1;
    const common = new Set([...vec1, ...vec2]);
    let dotProduct = 0;
    let mag1 = 0, mag2 = 0;

    for (const item of common) {
      const v1 = vec1.includes(item) ? 1 : 0;
      const v2 = vec2.includes(item) ? 1 : 0;
      dotProduct += v1 * v2;
      mag1 += v1 * v1;
      mag2 += v2 * v2;
    }

    return dotProduct / (Math.sqrt(mag1) * Math.sqrt(mag2) || 1);
  }

  /**
   * Helper: Calculate trend from time series
   */
  calculateTrend(values) {
    if (values.length < 2) {
      return { slope: 0, intercept: values[0] || 0 };
    }

    const n = values.length;
    const xMean = (n - 1) / 2;
    const yMean = this.average(values);

    let numerator = 0, denominator = 0;
    for (let i = 0; i < n; i++) {
      numerator += (i - xMean) * (values[i] - yMean);
      denominator += (i - xMean) * (i - xMean);
    }

    const slope = denominator === 0 ? 0 : numerator / denominator;
    const intercept = yMean - slope * xMean;

    return { slope, intercept };
  }

  /**
   * Get ML system status and metrics
   */
  getMLSystemStatus() {
    return {
      timestamp: new Date(),
      models: {
        churnPredictor: this.models.churnPredictor ? {
          status: 'trained',
          accuracy: (this.modelMetrics.churnAccuracy * 100).toFixed(1) + '%'
        } : { status: 'not-trained' },
        friendRecommender: this.models.friendRecommender ? {
          status: 'trained',
          similarPairs: this.models.friendRecommender.pairCount
        } : { status: 'not-trained' },
        guildRecommender: this.models.guildRecommender ? {
          status: 'trained',
          guilds: this.models.guildRecommender.guildCount
        } : { status: 'not-trained' },
        questRecommender: this.models.questRecommender ? {
          status: 'trained',
          quests: this.models.questRecommender.questCount
        } : { status: 'not-trained' },
        tierOptimizer: this.models.tierOptimizer ? {
          status: 'trained',
          glyphs: this.models.tierOptimizer.glyphCount
        } : { status: 'not-trained' },
        economicPredictor: this.models.economicPredictor ? {
          status: this.models.economicPredictor.readyForPrediction ? 'ready' : 'training'
        } : { status: 'not-trained' }
      }
    };
  }

  /**
   * Start training scheduler
   */
  startTrainingScheduler() {
    setInterval(async () => {
      try {
        console.log('🔄 Running scheduled ML model retraining...');
        await this.trainAllModels();
      } catch (error) {
        console.error('Scheduled training failed:', error);
      }
    }, this.config.trainingInterval);
  }
}

module.exports = MLIntegrationEngine;
