/**
 * LEDONOVA Governance Rewards System
 * Incentivize active governance participation
 * Reward voting, proposal creation, and civic engagement
 */

class GovernanceRewardsSystem {
  constructor(database, eventBus, config = {}) {
    this.db = database;
    this.eventBus = eventBus;

    this.config = {
      enableGovernanceRewards: config.enableGovernanceRewards !== false,
      rewardXpForVoting: config.rewardXpForVoting || 10,
      rewardXpForProposal: config.rewardXpForProposal || 100,
      rewardXpForPassedProposal: config.rewardXpForPassedProposal || 500,
      governancePointsPerVote: config.governancePointsPerVote || 1,
      ...config
    };

    // Track governance participation
    this.participationStats = new Map(); // { glyphId: { votes, proposals, points, achievements } }

    // Achievement milestones
    this.milestones = {
      firstVote: { votes: 1, reward: { xp: 25, title: 'First Voice' } },
      activeVoter: { votes: 10, reward: { xp: 100, title: 'Civic Participant' } },
      governanceExpert: { votes: 50, reward: { xp: 500, title: 'Governance Expert' } },
      constitutionalArchitect: { votes: 100, reward: { xp: 1000, title: 'Constitutional Architect' } },
      firstProposal: { proposals: 1, reward: { xp: 50, title: 'Advocate' } },
      proposalMaster: { proposals: 10, reward: { xp: 500, title: 'Master Legislator' } },
      passedProposal: { passedProposals: 1, reward: { xp: 250, title: 'Change Maker' } },
      doublePassedProposals: { passedProposals: 5, reward: { xp: 1500, title: 'Civilization Architect' } }
    };
  }

  /**
   * Initialize rewards system
   */
  async initialize() {
    console.log('🎖️ Initializing governance rewards system...');

    // Load existing participation stats
    await this.loadParticipationStats();

    console.log('✓ Governance rewards system initialized');
    return true;
  }

  /**
   * Award voting reward
   */
  async awardVotingReward(glyphId) {
    if (!this.config.enableGovernanceRewards) {
      return { success: false, reason: 'Governance rewards disabled' };
    }

    const reward = {
      xp: this.config.rewardXpForVoting,
      governancePoints: this.config.governancePointsPerVote
    };

    // Update participation stats
    if (!this.participationStats.has(glyphId)) {
      this.participationStats.set(glyphId, {
        votes: 0,
        proposals: 0,
        passedProposals: 0,
        points: 0,
        achievements: [],
        totalXpEarned: 0
      });
    }

    const stats = this.participationStats.get(glyphId);
    stats.votes++;
    stats.points += reward.governancePoints;
    stats.totalXpEarned += reward.xp;

    // Check for milestone achievements
    const newAchievements = await this.checkMilestones(glyphId, stats);

    // Emit reward event
    await this.eventBus.emit('governance:voting-reward', {
      glyphId,
      reward,
      totalVotes: stats.votes,
      newAchievements
    });

    return {
      success: true,
      glyphId,
      reward,
      newAchievements,
      totalVotes: stats.votes
    };
  }

  /**
   * Award proposal creation reward
   */
  async awardProposalReward(glyphId, proposalId) {
    if (!this.config.enableGovernanceRewards) {
      return { success: false, reason: 'Governance rewards disabled' };
    }

    const reward = {
      xp: this.config.rewardXpForProposal,
      governancePoints: 5
    };

    // Update stats
    if (!this.participationStats.has(glyphId)) {
      this.participationStats.set(glyphId, {
        votes: 0,
        proposals: 0,
        passedProposals: 0,
        points: 0,
        achievements: [],
        totalXpEarned: 0
      });
    }

    const stats = this.participationStats.get(glyphId);
    stats.proposals++;
    stats.points += reward.governancePoints;
    stats.totalXpEarned += reward.xp;

    // Check for milestone achievements
    const newAchievements = await this.checkMilestones(glyphId, stats);

    // Emit event
    await this.eventBus.emit('governance:proposal-reward', {
      glyphId,
      proposalId,
      reward,
      totalProposals: stats.proposals,
      newAchievements
    });

    return {
      success: true,
      glyphId,
      reward,
      newAchievements,
      totalProposals: stats.proposals
    };
  }

  /**
   * Award proposal passage reward
   */
  async awardProposalPassageReward(glyphId, proposalId) {
    if (!this.config.enableGovernanceRewards) {
      return { success: false, reason: 'Governance rewards disabled' };
    }

    const reward = {
      xp: this.config.rewardXpForPassedProposal,
      governancePoints: 20
    };

    // Update stats
    if (!this.participationStats.has(glyphId)) {
      this.participationStats.set(glyphId, {
        votes: 0,
        proposals: 0,
        passedProposals: 0,
        points: 0,
        achievements: [],
        totalXpEarned: 0
      });
    }

    const stats = this.participationStats.get(glyphId);
    stats.passedProposals++;
    stats.points += reward.governancePoints;
    stats.totalXpEarned += reward.xp;

    // Check for milestone achievements
    const newAchievements = await this.checkMilestones(glyphId, stats);

    // Emit event
    await this.eventBus.emit('governance:proposal-passed-reward', {
      glyphId,
      proposalId,
      reward,
      passedProposals: stats.passedProposals,
      newAchievements
    });

    return {
      success: true,
      glyphId,
      reward,
      newAchievements,
      passedProposals: stats.passedProposals
    };
  }

  /**
   * Check for milestone achievement unlocks
   */
  async checkMilestones(glyphId, stats) {
    const newAchievements = [];

    for (const [milestoneKey, milestone] of Object.entries(this.milestones)) {
      // Check if milestone is already earned
      if (stats.achievements.includes(milestoneKey)) {
        continue;
      }

      // Check milestone conditions
      let earned = false;

      if (milestone.votes && stats.votes >= milestone.votes) {
        earned = true;
      }

      if (milestone.proposals && stats.proposals >= milestone.proposals) {
        earned = true;
      }

      if (milestone.passedProposals && stats.passedProposals >= milestone.passedProposals) {
        earned = true;
      }

      if (earned) {
        stats.achievements.push(milestoneKey);
        newAchievements.push({
          id: milestoneKey,
          title: milestone.reward.title,
          xp: milestone.reward.xp
        });

        // Award additional XP
        stats.totalXpEarned += milestone.reward.xp;

        // Emit achievement event
        await this.eventBus.emit('governance:achievement-unlocked', {
          glyphId,
          achievement: milestoneKey,
          title: milestone.reward.title,
          reward: milestone.reward
        });
      }
    }

    return newAchievements;
  }

  /**
   * Get governance stats for glyph
   */
  getGovernanceStats(glyphId) {
    const stats = this.participationStats.get(glyphId);

    if (!stats) {
      return {
        glyphId,
        votes: 0,
        proposals: 0,
        passedProposals: 0,
        points: 0,
        achievements: [],
        totalXpEarned: 0
      };
    }

    return {
      glyphId,
      ...stats,
      engagementLevel: this.calculateEngagementLevel(stats)
    };
  }

  /**
   * Calculate engagement level
   */
  calculateEngagementLevel(stats) {
    const totalParticipation = stats.votes + (stats.proposals * 2) + (stats.passedProposals * 5);

    if (totalParticipation === 0) return 'Inactive';
    if (totalParticipation < 10) return 'Low';
    if (totalParticipation < 50) return 'Moderate';
    if (totalParticipation < 100) return 'High';
    return 'Expert';
  }

  /**
   * Get governance leaderboard
   */
  getGovernanceLeaderboard(limit = 100) {
    const sortedGlyphs = Array.from(this.participationStats.entries())
      .sort((a, b) => b[1].points - a[1].points)
      .slice(0, limit);

    return {
      timestamp: new Date(),
      leaderboard: sortedGlyphs.map(([glyphId, stats], index) => ({
        rank: index + 1,
        glyphId,
        governancePoints: stats.points,
        votes: stats.votes,
        proposals: stats.proposals,
        passedProposals: stats.passedProposals,
        achievements: stats.achievements.length,
        totalXpEarned: stats.totalXpEarned
      }))
    };
  }

  /**
   * Get governance rewards summary
   */
  getGovernanceRewardsSummary() {
    const totalGlyphsParticipating = this.participationStats.size;
    let totalVotes = 0;
    let totalProposals = 0;
    let totalXpAwarded = 0;
    let totalAchievementsEarned = 0;

    for (const stats of this.participationStats.values()) {
      totalVotes += stats.votes;
      totalProposals += stats.proposals;
      totalXpAwarded += stats.totalXpEarned;
      totalAchievementsEarned += stats.achievements.length;
    }

    return {
      timestamp: new Date(),
      totalParticipants: totalGlyphsParticipating,
      totalVotes,
      averageVotesPerGlyph: (totalVotes / totalGlyphsParticipating).toFixed(2),
      totalProposals,
      averageProposalsPerGlyph: (totalProposals / totalGlyphsParticipating).toFixed(2),
      totalXpAwarded,
      totalAchievementsEarned,
      participationRate: ((totalGlyphsParticipating / this.calculateTotalGlyphs()) * 100).toFixed(2) + '%'
    };
  }

  /**
   * Get milestone progress for glyph
   */
  getMilestoneProgress(glyphId) {
    const stats = this.participationStats.get(glyphId) || {
      votes: 0,
      proposals: 0,
      passedProposals: 0,
      achievements: []
    };

    const progress = [];

    for (const [milestoneKey, milestone] of Object.entries(this.milestones)) {
      const earned = stats.achievements.includes(milestoneKey);

      let progressValue = 0;
      let target = 0;

      if (milestone.votes) {
        progressValue = stats.votes;
        target = milestone.votes;
      } else if (milestone.proposals) {
        progressValue = stats.proposals;
        target = milestone.proposals;
      } else if (milestone.passedProposals) {
        progressValue = stats.passedProposals;
        target = milestone.passedProposals;
      }

      progress.push({
        milestone: milestoneKey,
        title: milestone.reward.title,
        earned,
        progress: progressValue,
        target,
        percentComplete: (progressValue / target * 100).toFixed(1) + '%'
      });
    }

    return {
      glyphId,
      progress
    };
  }

  /**
   * Load participation stats from database
   */
  async loadParticipationStats() {
    // In a real system, would load from database
    // For now, initialize empty
    console.log('📊 Loading governance participation stats...');
  }

  /**
   * Calculate total glyphs (helper)
   */
  calculateTotalGlyphs() {
    // Placeholder - would query database
    return 1000;
  }

  /**
   * Export rewards report
   */
  getRewardsReport() {
    const summary = this.getGovernanceRewardsSummary();
    const leaderboard = this.getGovernanceLeaderboard(10);

    return {
      timestamp: new Date(),
      summary,
      topParticipants: leaderboard.leaderboard,
      rewardConfig: {
        votingRewardXp: this.config.rewardXpForVoting,
        proposalRewardXp: this.config.rewardXpForProposal,
        passedProposalRewardXp: this.config.rewardXpForPassedProposal
      },
      recommendations: [
        'Increase voting rewards to boost participation',
        'Highlight top governance participants',
        'Create more regular governance events',
        'Celebrate passed proposals with community notifications'
      ]
    };
  }
}

module.exports = GovernanceRewardsSystem;
