/**
 * LEDONOVA Onboarding Tutorial
 * 8-step guided experience to bring users into the civilization
 * Balanced for engagement and education
 */

class OnboardingTutorial {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      maxStepTime: config.maxStepTime || 30 * 60 * 1000, // 30 minutes per step
      enableTimeouts: config.enableTimeouts !== false,
      enableRewards: config.enableRewards !== false,
      ...config
    };

    // Tutorial steps
    this.steps = [
      {
        id: 1,
        title: 'Create Your First Glyph',
        description: 'Claim a glyph and give it a name. This is your identity in the civilization.',
        objectives: ['Create glyph', 'Set name'],
        rewards: { xp: 0, cosmetics: [] },
        content: 'Welcome to LEDONOVA! Your glyph is a living entity that will grow and evolve. Give it a meaningful name!'
      },
      {
        id: 2,
        title: 'Complete Your First Quest',
        description: 'Take on a simple quest to earn your first XP. Quests are how you progress.',
        objectives: ['Complete daily quest'],
        rewards: { xp: 10, cosmetics: [] },
        content: 'Quests are the primary way to earn XP. Start with daily quests that reset every 24 hours.'
      },
      {
        id: 3,
        title: 'Check Your Leaderboard Rank',
        description: 'See where you stand among all glyphs. Rankings change as you progress.',
        objectives: ['View leaderboard', 'Find your rank'],
        rewards: { xp: 5, cosmetics: [] },
        content: 'The global leaderboard tracks XP, stage, and many other metrics. Rise through the tiers!'
      },
      {
        id: 4,
        title: 'Customize Your Appearance',
        description: 'Unlock and equip your first cosmetic to make your glyph unique.',
        objectives: ['Unlock cosmetic', 'Equip skin or title'],
        rewards: { xp: 5, cosmetics: ['starter-cosmetic'] },
        content: 'Cosmetics are purely visual but help express your glyph\'s personality. Collect them all!'
      },
      {
        id: 5,
        title: 'Make Your First Friend',
        description: 'Connect with another glyph. Friendships provide bonuses to progression.',
        objectives: ['Send friend request', 'Establish connection'],
        rewards: { xp: 10, cosmetics: [] },
        content: 'Friends unlock a 5% XP bonus per friend (up to 10 friends for 50% bonus). Build your network!'
      },
      {
        id: 6,
        title: 'Participate in Your First Governance Vote',
        description: 'Vote on a proposed change. Help shape the civilization\'s future.',
        objectives: ['Review proposal', 'Cast vote'],
        rewards: { xp: 15, cosmetics: [] },
        content: 'LEDONOVA is governed by its glyphs. Your vote matters in shaping civilization rules and features.'
      },
      {
        id: 7,
        title: 'Join or Create a Guild',
        description: 'Become part of a group. Guilds provide perks, community, and cooperative challenges.',
        objectives: ['Join guild or create new one'],
        rewards: { xp: 20, cosmetics: ['guild-starter-badge'] },
        content: 'Guilds are the foundation of community. Join an existing guild or create your own with friends.'
      },
      {
        id: 8,
        title: 'Start Your Journey',
        description: 'You\'re ready! The civilization awaits. Continue questing, climbing leaderboards, and evolving.',
        objectives: ['Complete 5 more quests', 'Join a guild', 'Make 5 friends'],
        rewards: { xp: 50, cosmetics: ['title-awakened-complete'] },
        content: 'Congratulations! You\'ve learned the basics. Now embark on your own epic journey through LEDONOVA.'
      }
    ];

    // Track progress
    this.progress = new Map(); // { glyphId: { currentStep, completedSteps, stepStartTime, rewards } }
  }

  /**
   * Initialize onboarding system
   */
  async initialize() {
    console.log('📚 Initializing onboarding tutorial...');

    console.log('✓ Onboarding tutorial initialized with 8 steps');
    return true;
  }

  /**
   * Start tutorial for glyph
   */
  async startTutorial(glyphId) {
    console.log(`📚 Starting tutorial for ${glyphId}`);

    if (this.progress.has(glyphId)) {
      return {
        success: false,
        reason: 'Tutorial already in progress for this glyph'
      };
    }

    // Initialize progress tracking
    this.progress.set(glyphId, {
      glyphId,
      currentStep: 1,
      completedSteps: [],
      stepStartTime: Date.now(),
      totalRewardsEarned: { xp: 0 },
      startedAt: new Date(),
      completedAt: null
    });

    // Emit event
    await this.eventBus.emit('tutorial:started', {
      glyphId,
      step: 1,
      title: this.steps[0].title
    });

    return {
      success: true,
      glyphId,
      currentStep: 1,
      step: this.steps[0]
    };
  }

  /**
   * Complete a tutorial step
   */
  async completeStep(glyphId, stepId) {
    const progress = this.progress.get(glyphId);

    if (!progress) {
      return {
        success: false,
        reason: 'Tutorial not started for this glyph'
      };
    }

    if (progress.currentStep !== stepId) {
      return {
        success: false,
        reason: `Invalid step. Current step is ${progress.currentStep}`,
        currentStep: progress.currentStep
      };
    }

    const step = this.steps.find(s => s.id === stepId);

    if (!step) {
      return {
        success: false,
        reason: `Step ${stepId} not found`
      };
    }

    // Record completion
    progress.completedSteps.push({
      stepId,
      completedAt: new Date(),
      duration: Date.now() - progress.stepStartTime
    });

    // Award rewards
    if (this.config.enableRewards && step.rewards) {
      progress.totalRewardsEarned.xp += step.rewards.xp || 0;

      // Apply XP reward
      if (step.rewards.xp > 0) {
        await this.eventBus.emit('tutorial:step-completed', {
          glyphId,
          stepId,
          stepTitle: step.title,
          reward: step.rewards
        });
      }
    }

    // Move to next step or complete tutorial
    const nextStepId = stepId + 1;
    const isLastStep = stepId === this.steps.length;

    if (isLastStep) {
      progress.completedAt = new Date();
      progress.currentStep = null;

      // Emit completion event
      await this.eventBus.emit('tutorial:completed', {
        glyphId,
        completedAt: new Date(),
        totalSteps: this.steps.length,
        totalRewards: progress.totalRewardsEarned
      });

      console.log(`✓ Tutorial completed for ${glyphId}`);

      return {
        success: true,
        completed: true,
        glyphId,
        totalRewards: progress.totalRewardsEarned,
        duration: Date.now() - progress.startedAt
      };
    } else {
      // Move to next step
      progress.currentStep = nextStepId;
      progress.stepStartTime = Date.now();

      const nextStep = this.steps[nextStepId - 1];

      console.log(`✓ Step ${stepId} completed. Moving to step ${nextStepId}`);

      return {
        success: true,
        completed: false,
        glyphId,
        nextStep: nextStepId,
        step: nextStep,
        reward: step.rewards
      };
    }
  }

  /**
   * Get tutorial progress for glyph
   */
  getProgress(glyphId) {
    const progress = this.progress.get(glyphId);

    if (!progress) {
      return {
        started: false,
        glyphId
      };
    }

    const currentStep = progress.currentStep ? this.steps.find(s => s.id === progress.currentStep) : null;
    const completionPercentage = (progress.completedSteps.length / this.steps.length) * 100;

    return {
      started: true,
      glyphId,
      currentStep: progress.currentStep,
      currentStepData: currentStep,
      completedSteps: progress.completedSteps.length,
      totalSteps: this.steps.length,
      completionPercentage: completionPercentage.toFixed(1) + '%',
      totalRewards: progress.totalRewardsEarned,
      startedAt: progress.startedAt,
      completedAt: progress.completedAt
    };
  }

  /**
   * Get tutorial step by ID
   */
  getStep(stepId) {
    return this.steps.find(s => s.id === stepId) || null;
  }

  /**
   * Get all steps
   */
  getAllSteps() {
    return this.steps;
  }

  /**
   * Skip step (for testing/advanced users)
   */
  async skipStep(glyphId) {
    const progress = this.progress.get(glyphId);

    if (!progress) {
      return {
        success: false,
        reason: 'Tutorial not started'
      };
    }

    // Complete current step without rewards
    const currentStepId = progress.currentStep;

    // Move to next step
    if (currentStepId < this.steps.length) {
      progress.currentStep = currentStepId + 1;
      progress.stepStartTime = Date.now();

      return {
        success: true,
        skipped: currentStepId,
        nextStep: currentStepId + 1
      };
    } else {
      return {
        success: false,
        reason: 'Already on last step'
      };
    }
  }

  /**
   * Reset tutorial (restart from beginning)
   */
  resetTutorial(glyphId) {
    if (this.progress.has(glyphId)) {
      this.progress.delete(glyphId);
    }

    return { success: true, glyphId };
  }

  /**
   * Get tutorial statistics
   */
  getTutorialStats() {
    let completedCount = 0;
    let inProgressCount = 0;
    let totalTimeSpent = 0;
    let totalRewardsAwarded = { xp: 0 };

    for (const progress of this.progress.values()) {
      if (progress.completedAt) {
        completedCount++;
        totalTimeSpent += progress.completedAt.getTime() - progress.startedAt.getTime();
      } else {
        inProgressCount++;
      }

      totalRewardsAwarded.xp += progress.totalRewardsEarned.xp || 0;
    }

    return {
      timestamp: new Date(),
      totalStarted: this.progress.size,
      completed: completedCount,
      inProgress: inProgressCount,
      completionRate: this.progress.size > 0 ? ((completedCount / this.progress.size) * 100).toFixed(2) + '%' : 'N/A',
      averageTimePerTutorial: completedCount > 0 ? (totalTimeSpent / completedCount / 1000 / 60).toFixed(2) + ' minutes' : 'N/A',
      totalRewardsAwarded
    };
  }

  /**
   * Get retention metrics
   */
  getRetentionMetrics() {
    const glyphCollection = this.db.getCollection('glyphs');
    const completedTutorials = Array.from(this.progress.values()).filter(p => p.completedAt);

    return {
      timestamp: new Date(),
      tutorialsCompleted: completedTutorials.length,
      postTutorialRetention: '(Would require historical data to calculate)',
      stepCompletionRates: this.calculateStepCompletionRates(),
      recommendations: [
        'Monitor step completion rates',
        'Identify where users drop off',
        'Optimize difficult steps',
        'Measure post-tutorial engagement'
      ]
    };
  }

  /**
   * Calculate step completion rates
   */
  calculateStepCompletionRates() {
    const rates = {};

    for (const step of this.steps) {
      let completedCount = 0;
      let totalAttempts = 0;

      for (const progress of this.progress.values()) {
        if (progress.completedSteps.length >= step.id) {
          completedCount++;
        }
        if (progress.completedSteps.length >= step.id - 1 || progress.currentStep >= step.id - 1) {
          totalAttempts++;
        }
      }

      rates[`Step ${step.id}: ${step.title}`] = totalAttempts > 0 ? ((completedCount / totalAttempts) * 100).toFixed(1) + '%' : 'N/A';
    }

    return rates;
  }

  /**
   * Emit tutorial event (helper)
   */
  async emitTutorialEvent(eventType, data) {
    await this.eventBus.emit(`tutorial:${eventType}`, data);
  }
}

module.exports = OnboardingTutorial;
