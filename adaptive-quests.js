/**
 * LEDONOVA Adaptive Quest System
 * Dynamically generates quests based on:
 * - Player skill level and progression
 * - Civilization-wide trends and analytics
 * - Popular quest types and completion rates
 * - Seasonal themes and events
 * - Individual player preferences
 */

class AdaptiveQuestSystem {
  constructor(database, eventBus, civilizationAnalytics, config = {}) {
    this.db = database;
    this.eventBus = eventBus;
    this.analytics = civilizationAnalytics;

    this.config = {
      dailyQuestCount: config.dailyQuestCount || 5,
      questDifficultySampling: config.questDifficultySampling || true,
      usePlayerHistory: config.usePlayerHistory !== false,
      usePopularityMetrics: config.usePopularityMetrics !== false,
      dynamicRewards: config.dynamicRewards !== false,
      ...config
    };

    // Quest template library
    this.questTemplates = this.initializeQuestTemplates();

    // Track generated quests per player
    this.generatedQuests = new Map();

    // Difficulty curve per player
    this.playerDifficulty = new Map();
  }

  /**
   * Initialize quest template library
   */
  initializeQuestTemplates() {
    return {
      // Exploration quests
      exploration: [
        { title: 'Visit {{location}}', description: 'Explore and discover {{location}}', reward: 15, difficulty: 'easy' },
        { title: 'Complete {{count}} trades', description: 'Engage in {{count}} trading activities', reward: 20, difficulty: 'medium' },
        { title: 'Make {{count}} friends', description: 'Build relationships with {{count}} new glyphs', reward: 25, difficulty: 'medium' }
      ],
      // Combat-style quests
      challenge: [
        { title: 'Earn {{amount}} XP', description: 'Accumulate {{amount}} experience points', reward: 10, difficulty: 'easy' },
        { title: 'Reach stage {{stage}}', description: 'Progress to stage {{stage}}', reward: 50, difficulty: 'hard' },
        { title: 'Beat {{count}} quests in {{time}}', description: 'Complete {{count}} quests within {{time}}', reward: 40, difficulty: 'hard' }
      ],
      // Social quests
      social: [
        { title: 'Join a guild', description: 'Become part of a guild community', reward: 30, difficulty: 'easy' },
        { title: 'Participate in {{count}} governance votes', description: 'Vote on {{count}} proposals', reward: 20, difficulty: 'medium' },
        { title: 'Unlock {{count}} achievements with friends', description: 'Collaborate to unlock {{count}} achievements', reward: 35, difficulty: 'hard' }
      ],
      // Economic quests
      economic: [
        { title: 'Earn {{amount}} gold from trading', description: 'Profit {{amount}} gold through trades', reward: 25, difficulty: 'medium' },
        { title: 'Invest in {{count}} different items', description: 'Diversify your portfolio with {{count}} items', reward: 20, difficulty: 'medium' },
        { title: 'Reach {{tier}} trading rank', description: 'Climb to {{tier}} on trading leaderboard', reward: 50, difficulty: 'hard' }
      ],
      // Seasonal quests
      seasonal: [
        { title: '{{season}} Collection', description: 'Collect {{season}}-themed items', reward: 40, difficulty: 'medium' },
        { title: '{{season}} Challenge', description: 'Complete {{season}}-specific challenge', reward: 60, difficulty: 'hard' },
        { title: '{{season}} Cosmetic Hunt', description: 'Unlock all {{season}} cosmetics', reward: 80, difficulty: 'very-hard' }
      ]
    };
  }

  /**
   * Generate daily quests for a glyph
   */
  async generateDailyQuests(glyphId) {
    console.log(`🎯 Generating daily quests for ${glyphId}`);

    const glyph = await this.getGlyphData(glyphId);
    if (!glyph) {
      return { success: false, reason: 'Glyph not found' };
    }

    // Assess player skill level
    const skillLevel = this.assessPlayerSkillLevel(glyph);

    // Get civilization trends
    const trends = this.analytics.getTrends();

    // Get popular quest types
    const popularQuests = Array.from(this.analytics.patterns.popularQuests.entries())
      .slice(0, 3)
      .map(([questId, data]) => questId);

    // Generate diverse quest set
    const quests = [];
    const questTypes = ['exploration', 'challenge', 'social', 'economic', 'seasonal'];

    for (let i = 0; i < this.config.dailyQuestCount; i++) {
      const questType = questTypes[i % questTypes.length];
      const quest = await this.generateQuestFromType(
        glyphId,
        questType,
        skillLevel,
        trends,
        glyph
      );

      if (quest) {
        quests.push(quest);
      }
    }

    // Store generated quests
    this.generatedQuests.set(glyphId, {
      generatedAt: new Date(),
      quests
    });

    // Emit event
    await this.eventBus.emit('quests:daily-generated', {
      glyphId,
      questCount: quests.length,
      types: [...new Set(quests.map(q => q.type))]
    });

    console.log(`✓ Generated ${quests.length} daily quests for ${glyphId}`);

    return {
      success: true,
      glyphId,
      quests
    };
  }

  /**
   * Generate a quest from a specific type
   */
  async generateQuestFromType(glyphId, questType, skillLevel, trends, glyph) {
    const templates = this.questTemplates[questType] || [];
    if (templates.length === 0) return null;

    // Select random template
    const template = templates[Math.floor(Math.random() * templates.length)];

    // Adjust difficulty based on player skill
    let adjustedTemplate = { ...template };
    adjustedTemplate.difficulty = this.adjustDifficultyForPlayer(glyphId, skillLevel);

    // Fill in template variables
    const quest = this.fillQuestTemplate(glyphId, adjustedTemplate, questType, glyph);

    // Adjust rewards based on difficulty and trends
    if (this.config.dynamicRewards) {
      quest.reward = this.calculateDynamicReward(quest.difficulty, trends);
    }

    return quest;
  }

  /**
   * Assess player skill level
   */
  assessPlayerSkillLevel(glyph) {
    const xp = glyph.state?.xp || 0;
    const stage = glyph.state?.stage || 1;
    const achievements = glyph.gamification?.achievementCount || 0;

    if (stage < 5 && xp < 10000) {
      return 'beginner';
    } else if (stage < 15 && xp < 100000) {
      return 'intermediate';
    } else if (stage < 30 && xp < 500000) {
      return 'advanced';
    } else {
      return 'expert';
    }
  }

  /**
   * Adjust difficulty for player
   */
  adjustDifficultyForPlayer(glyphId, skillLevel) {
    // Store difficulty preference
    if (!this.playerDifficulty.has(glyphId)) {
      this.playerDifficulty.set(glyphId, skillLevel);
    }

    return skillLevel;
  }

  /**
   * Fill quest template with variables
   */
  fillQuestTemplate(glyphId, template, questType, glyph) {
    let title = template.title;
    let description = template.description;

    // Replace variables based on quest type
    const stage = glyph.state?.stage || 1;

    if (questType === 'exploration') {
      const locations = ['Constellation {{stage}}', 'XP Valley', 'Achievement Ridge'];
      const location = locations[Math.floor(Math.random() * locations.length)];
      title = title.replace('{{location}}', location);
      description = description.replace('{{location}}', location);
    } else if (questType === 'challenge') {
      title = title.replace('{{amount}}', (stage * 100).toString());
      title = title.replace('{{stage}}', (stage + 5).toString());
      title = title.replace('{{count}}', '5');
      description = description.replace('{{amount}}', (stage * 100).toString());
      description = description.replace('{{stage}}', (stage + 5).toString());
      description = description.replace('{{count}}', '5');
    } else if (questType === 'social') {
      title = title.replace('{{count}}', '3');
      description = description.replace('{{count}}', '3');
    } else if (questType === 'economic') {
      title = title.replace('{{amount}}', (stage * 500).toString());
      title = title.replace('{{tier}}', 'Gold');
      description = description.replace('{{amount}}', (stage * 500).toString());
      description = description.replace('{{tier}}', 'Gold');
    } else if (questType === 'seasonal') {
      const season = this.getCurrentSeason();
      title = title.replace('{{season}}', season);
      description = description.replace('{{season}}', season);
    }

    return {
      questId: `quest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: questType,
      title,
      description,
      reward: template.reward,
      difficulty: template.difficulty,
      generatedAt: new Date(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    };
  }

  /**
   * Calculate dynamic reward based on difficulty and trends
   */
  calculateDynamicReward(difficulty, trends) {
    const baseRewards = {
      'very-easy': 5,
      'easy': 10,
      'medium': 20,
      'hard': 40,
      'very-hard': 80
    };

    let reward = baseRewards[difficulty] || 20;

    // Adjust for engagement trends
    if (trends.engagementRate > 0.5) {
      reward = Math.floor(reward * 1.2); // 20% bonus if high engagement
    }

    return reward;
  }

  /**
   * Get current season
   */
  getCurrentSeason() {
    const seasons = [
      'Spring', 'Summer', 'Autumn', 'Winter',
      'Fire', 'Water', 'Air', 'Earth',
      'Light', 'Shadow', 'Chaos', 'Ascension'
    ];

    const monthIndex = new Date().getMonth();
    return seasons[monthIndex % seasons.length];
  }

  /**
   * Recommend next quest for player
   */
  async recommendNextQuest(glyphId) {
    const glyph = await this.getGlyphData(glyphId);
    const skillLevel = this.assessPlayerSkillLevel(glyph);
    const trends = this.analytics.getTrends();

    // Prioritize unpopular quest types to encourage variety
    const questTypes = Object.keys(this.questTemplates);
    const unpopularTypes = questTypes.filter(type => {
      const popularCount = Array.from(this.analytics.patterns.popularQuests.values())
        .filter(q => q.popularity === 'very-high').length;
      return popularCount < 3;
    });

    const selectedType = unpopularTypes.length > 0
      ? unpopularTypes[Math.floor(Math.random() * unpopularTypes.length)]
      : questTypes[Math.floor(Math.random() * questTypes.length)];

    const quest = await this.generateQuestFromType(
      glyphId,
      selectedType,
      skillLevel,
      trends,
      glyph
    );

    return {
      recommended: true,
      quest,
      reason: `Based on your ${skillLevel} skill level and ${selectedType} preferences`
    };
  }

  /**
   * Adapt quest difficulty based on completion rate
   */
  async adaptQuestDifficulty(glyphId, completionRate) {
    const currentDifficulty = this.playerDifficulty.get(glyphId) || 'intermediate';

    // If completion rate too high, increase difficulty
    if (completionRate > 0.8) {
      const difficulties = ['beginner', 'intermediate', 'advanced', 'expert'];
      const currentIndex = difficulties.indexOf(currentDifficulty);
      const newDifficulty = difficulties[Math.min(currentIndex + 1, difficulties.length - 1)];
      this.playerDifficulty.set(glyphId, newDifficulty);

      return { adjusted: true, newDifficulty };
    }

    // If completion rate too low, decrease difficulty
    if (completionRate < 0.3) {
      const difficulties = ['beginner', 'intermediate', 'advanced', 'expert'];
      const currentIndex = difficulties.indexOf(currentDifficulty);
      const newDifficulty = difficulties[Math.max(currentIndex - 1, 0)];
      this.playerDifficulty.set(glyphId, newDifficulty);

      return { adjusted: true, newDifficulty };
    }

    return { adjusted: false, currentDifficulty };
  }

  /**
   * Generate seasonal quest rotation
   */
  async generateSeasonalQuests() {
    const season = this.getCurrentSeason();
    const quests = [];

    const templates = this.questTemplates.seasonal;
    for (let i = 0; i < 3; i++) {
      const template = templates[i % templates.length];
      quests.push({
        questId: `seasonal-${season}-${i}`,
        season,
        ...template,
        generatedAt: new Date()
      });
    }

    return {
      season,
      quests,
      duration: '30 days'
    };
  }

  /**
   * Get glyph data helper
   */
  async getGlyphData(glyphId) {
    const glyphCollection = this.db.getCollection('glyphs');
    return await glyphCollection.findOne({ glyphId });
  }

  /**
   * Get adaptive quest analytics
   */
  getAdaptiveQuestAnalytics() {
    const totalGenerated = this.generatedQuests.size;
    let totalQuestsGenerated = 0;

    for (const data of this.generatedQuests.values()) {
      totalQuestsGenerated += data.quests.length;
    }

    return {
      timestamp: new Date(),
      totalPlayersWithQuests: totalGenerated,
      totalQuestsGenerated,
      averageQuestsPerPlayer: (totalQuestsGenerated / totalGenerated).toFixed(2),
      playerDifficultyDistribution: {
        beginner: Array.from(this.playerDifficulty.values()).filter(d => d === 'beginner').length,
        intermediate: Array.from(this.playerDifficulty.values()).filter(d => d === 'intermediate').length,
        advanced: Array.from(this.playerDifficulty.values()).filter(d => d === 'advanced').length,
        expert: Array.from(this.playerDifficulty.values()).filter(d => d === 'expert').length
      }
    };
  }
}

module.exports = AdaptiveQuestSystem;
