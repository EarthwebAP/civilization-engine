/**
 * LEDONOVA Social Gamification System v1.0
 * Friends, referrals, collaborative challenges, and social features
 *
 * Features:
 * - Friend lists and friend leaderboards
 * - Referral system with milestone bonuses
 * - Collaborative challenges (2-4 player cooperative quests)
 * - Friend XP bonus system
 * - Global social events
 * - Friend notifications and achievements
 * - Guild-wide collaboration
 */

class SocialGamification {
  constructor(config = {}) {
    this.config = {
      maxFriends: config.maxFriends || 500,
      referralBonuses: config.referralBonuses || [
        { milestone: 1, reward: 1000 },
        { milestone: 5, reward: 5000 },
        { milestone: 10, reward: 15000 },
        { milestone: 25, reward: 50000 },
        { milestone: 50, reward: 100000 },
        { milestone: 100, reward: 250000 }
      ],
      friendBonusPercent: config.friendBonusPercent || 5,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Friend relationships
    this.friendships = new Map(); // glyphId -> Set of friend glyphIds

    // Friend requests
    this.friendRequests = new Map(); // glyphId -> [] of pending requests

    // Referral tracking
    this.referrals = new Map(); // referrer -> { referred: [], totalReferrals, rewards }

    // Collaborative challenges
    this.collaborativeChallenge = new Map(); // challengeId -> challenge object

    // Active collaborations
    this.activeCollaborations = new Map(); // collaborationId -> {players, progress, startTime}

    // Global social events
    this.globalEvents = new Map(); // eventId -> event object

    // Social statistics
    this.socialStats = new Map(); // glyphId -> { friends, referrals, collaborations }

    // Friend bonuses
    this.friendBonuses = new Map(); // glyphId -> { bonuses: [] }

    // Event handlers
    this.handlers = new Map();

    this.initializeSocialSystem();
    this.log('Social Gamification System initialized');
  }

  /**
   * Initialize social system
   */
  initializeSocialSystem() {
    this.defineCollaborativeChallenges();
    this.defineGlobalEvents();
  }

  /**
   * Define collaborative challenges
   */
  defineCollaborativeChallenges() {
    const challenges = [
      {
        id: 'duo-dungeon',
        name: 'Duo Dungeon Delve',
        minPlayers: 2,
        maxPlayers: 2,
        difficulty: 'hard',
        duration: 30 * 60 * 1000, // 30 minutes
        objectives: ['Survive 5 waves', 'Collect all treasures', 'Find secret boss'],
        rewards: { xp: 5000, currency: 2000, cosmetic: 'duo-badge' }
      },
      {
        id: 'quad-conquest',
        name: 'Quad Conquest',
        minPlayers: 4,
        maxPlayers: 4,
        difficulty: 'extreme',
        duration: 60 * 60 * 1000, // 60 minutes
        objectives: ['Conquer 4 territories', 'Defeat boss squad', 'Achieve 1000+ score'],
        rewards: { xp: 15000, currency: 5000, cosmetic: 'quad-champion' }
      },
      {
        id: 'trio-treasure',
        name: 'Treasure Hunt Trio',
        minPlayers: 3,
        maxPlayers: 3,
        difficulty: 'medium',
        duration: 20 * 60 * 1000, // 20 minutes
        objectives: ['Find 3 treasures', 'Solve 3 riddles', 'Escape zone alive'],
        rewards: { xp: 3000, currency: 1500, cosmetic: 'trio-explorer' }
      },
      {
        id: 'duo-race',
        name: 'Speed Race Duo',
        minPlayers: 2,
        maxPlayers: 2,
        difficulty: 'easy',
        duration: 15 * 60 * 1000, // 15 minutes
        objectives: ['Complete course in time', 'Collect all checkpoints'],
        rewards: { xp: 2000, currency: 1000, cosmetic: 'speedster-duo' }
      }
    ];

    challenges.forEach(challenge => {
      this.collaborativeChallenge.set(challenge.id, challenge);
    });
  }

  /**
   * Define global social events
   */
  defineGlobalEvents() {
    const events = [
      {
        id: 'friends-week',
        name: 'Friends Week Celebration',
        description: 'Bonus rewards for playing with friends',
        duration: 7 * 24 * 60 * 60 * 1000,
        bonus: { friendBonus: 2.0, socialEvents: 1.5 },
        startTime: Date.now(),
        type: 'recurring'
      },
      {
        id: 'guild-clash',
        name: 'Guild Clash Championship',
        description: 'Guild-wide competition for top ranking',
        duration: 3 * 24 * 60 * 60 * 1000,
        participants: 'guilds',
        rewards: { guildTreasury: 50000, cosmetics: ['guild-champion'] },
        type: 'event'
      },
      {
        id: 'referral-rush',
        name: 'Referral Rush Month',
        description: '2x referral rewards throughout the month',
        duration: 30 * 24 * 60 * 60 * 1000,
        multiplier: 2.0,
        type: 'recurring'
      }
    ];

    events.forEach(event => {
      this.globalEvents.set(event.id, event);
    });
  }

  /**
   * Send friend request
   */
  sendFriendRequest(fromId, toId) {
    if (fromId === toId) {
      return { success: false, error: 'Cannot friend yourself' };
    }

    // Check if already friends
    const friends = this.friendships.get(fromId) || new Set();
    if (friends.has(toId)) {
      return { success: false, error: 'Already friends' };
    }

    // Check max friends
    if (friends.size >= this.config.maxFriends) {
      return { success: false, error: 'Friend list is full' };
    }

    // Add request
    if (!this.friendRequests.has(toId)) {
      this.friendRequests.set(toId, []);
    }

    // Check if request already pending
    const pending = this.friendRequests.get(toId);
    if (pending.find(r => r.from === fromId)) {
      return { success: false, error: 'Request already pending' };
    }

    pending.push({
      from: fromId,
      sentAt: Date.now()
    });

    this.emit('friend-request-sent', { from: fromId, to: toId });
    return { success: true, message: 'Friend request sent' };
  }

  /**
   * Accept friend request
   */
  acceptFriendRequest(toId, fromId) {
    if (!this.friendRequests.has(toId)) {
      return { success: false, error: 'No pending requests' };
    }

    const requests = this.friendRequests.get(toId);
    const requestIdx = requests.findIndex(r => r.from === fromId);

    if (requestIdx === -1) {
      return { success: false, error: 'Request not found' };
    }

    // Add friendship both ways
    if (!this.friendships.has(toId)) {
      this.friendships.set(toId, new Set());
    }
    if (!this.friendships.has(fromId)) {
      this.friendships.set(fromId, new Set());
    }

    this.friendships.get(toId).add(fromId);
    this.friendships.get(fromId).add(toId);

    // Remove request
    requests.splice(requestIdx, 1);

    // Initialize social stats if needed
    this.initializeSocialStats(toId);
    this.initializeSocialStats(fromId);

    // Update stats
    this.socialStats.get(toId).friends++;
    this.socialStats.get(fromId).friends++;

    this.emit('friends-added', { player1: toId, player2: fromId });
    return { success: true, message: 'Friend request accepted' };
  }

  /**
   * Remove friend
   */
  removeFriend(glyphId, friendId) {
    const friends = this.friendships.get(glyphId);
    if (!friends || !friends.has(friendId)) {
      return false;
    }

    friends.delete(friendId);

    const friendsOfFriend = this.friendships.get(friendId);
    if (friendsOfFriend) {
      friendsOfFriend.delete(glyphId);
    }

    this.socialStats.get(glyphId).friends--;
    if (this.socialStats.has(friendId)) {
      this.socialStats.get(friendId).friends--;
    }

    this.emit('friend-removed', { player1: glyphId, player2: friendId });
    return true;
  }

  /**
   * Get friend list
   */
  getFriendList(glyphId) {
    return Array.from(this.friendships.get(glyphId) || new Set());
  }

  /**
   * Start referral chain
   */
  startReferral(referrerId, newPlayerId) {
    if (!this.referrals.has(referrerId)) {
      this.referrals.set(referrerId, {
        referred: [],
        totalReferrals: 0,
        rewardsEarned: 0,
        milestones: new Set()
      });
    }

    const referralData = this.referrals.get(referrerId);
    referralData.referred.push({
      playerId: newPlayerId,
      referredAt: Date.now(),
      active: true
    });
    referralData.totalReferrals++;

    // Initialize social stats
    this.initializeSocialStats(referrerId);
    this.socialStats.get(referrerId).referrals++;

    // Check for milestone rewards
    const milestone = this.config.referralBonuses.find(m => m.milestone === referralData.totalReferrals);
    if (milestone) {
      referralData.rewardsEarned += milestone.reward;
      referralData.milestones.add(milestone.milestone);

      this.emit('referral-milestone-reached', {
        referrerId,
        milestone: milestone.milestone,
        reward: milestone.reward
      });
    }

    this.emit('referral-created', {
      referrerId,
      newPlayerId,
      totalReferrals: referralData.totalReferrals
    });

    return { success: true, referralCount: referralData.totalReferrals };
  }

  /**
   * Get referral stats
   */
  getReferralStats(glyphId) {
    const referrals = this.referrals.get(glyphId);

    if (!referrals) {
      return { totalReferrals: 0, rewardsEarned: 0, milestones: [] };
    }

    return {
      totalReferrals: referrals.totalReferrals,
      rewardsEarned: referrals.rewardsEarned,
      referred: referrals.referred.filter(r => r.active).length,
      nextMilestone: this.config.referralBonuses.find(m => m.milestone > referrals.totalReferrals),
      unlocked: Array.from(referrals.milestones)
    };
  }

  /**
   * Create collaborative challenge instance
   */
  createCollaboration(challengeId, players) {
    const challenge = this.collaborativeChallenge.get(challengeId);
    if (!challenge) return { success: false, error: 'Challenge not found' };

    if (players.length < challenge.minPlayers || players.length > challenge.maxPlayers) {
      return { success: false, error: `Required ${challenge.minPlayers}-${challenge.maxPlayers} players` };
    }

    const collaborationId = `collab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    const collaboration = {
      id: collaborationId,
      challengeId,
      challengeName: challenge.name,
      players: new Set(players),
      progress: {},
      score: 0,
      startTime: Date.now(),
      endTime: null,
      status: 'active',
      objectivesCompleted: new Set(),
      completedObjectives: []
    };

    // Initialize progress for each player
    players.forEach(player => {
      collaboration.progress[player] = { contributed: 0, objectives: new Set() };
    });

    this.activeCollaborations.set(collaborationId, collaboration);

    // Update social stats
    players.forEach(player => {
      this.initializeSocialStats(player);
      this.socialStats.get(player).collaborations = (this.socialStats.get(player).collaborations || 0) + 1;
    });

    this.emit('collaboration-started', {
      collaborationId,
      challengeName: challenge.name,
      players,
      duration: challenge.duration
    });

    this.log(`Collaboration started: ${collaborationId} with ${players.length} players`);
    return { success: true, collaborationId, collaboration };
  }

  /**
   * Update collaboration progress
   */
  updateCollaborationProgress(collaborationId, playerId, contribution, objectiveId) {
    const collaboration = this.activeCollaborations.get(collaborationId);
    if (!collaboration) return false;

    if (!collaboration.players.has(playerId)) return false;

    collaboration.progress[playerId].contributed += contribution;
    collaboration.score += contribution;

    if (objectiveId && !collaboration.objectivesCompleted.has(objectiveId)) {
      collaboration.progress[playerId].objectives.add(objectiveId);
      collaboration.objectivesCompleted.add(objectiveId);
      collaboration.completedObjectives.push({ objectiveId, completedBy: playerId, time: Date.now() });
    }

    // Check if collaboration complete
    const challenge = this.collaborativeChallenge.get(collaboration.challengeId);
    if (collaboration.completedObjectives.length >= challenge.objectives.length) {
      this.completeCollaboration(collaborationId);
    }

    return true;
  }

  /**
   * Complete collaboration
   */
  completeCollaboration(collaborationId) {
    const collaboration = this.activeCollaborations.get(collaborationId);
    if (!collaboration) return false;

    const challenge = this.collaborativeChallenge.get(collaboration.challengeId);

    collaboration.status = 'completed';
    collaboration.endTime = Date.now();

    // Distribute rewards
    const baseReward = challenge.rewards;
    const playerCount = collaboration.players.size;

    Array.from(collaboration.players).forEach(player => {
      const contribution = collaboration.progress[player].contributed;
      const share = contribution / collaboration.score;

      const playerReward = {
        xp: Math.floor(baseReward.xp * share),
        currency: Math.floor(baseReward.currency * share),
        cosmetic: baseReward.cosmetic
      };

      this.emit('collaboration-reward', {
        collaborationId,
        player,
        reward: playerReward
      });
    });

    this.emit('collaboration-completed', {
      collaborationId,
      challenge: challenge.name,
      players: Array.from(collaboration.players),
      finalScore: collaboration.score
    });

    this.log(`Collaboration completed: ${collaborationId}`);
    return true;
  }

  /**
   * Get friend bonus multiplier
   */
  getFriendBonus(glyphId, friendId) {
    const friends = this.friendships.get(glyphId) || new Set();

    if (friends.has(friendId)) {
      return 1 + (this.config.friendBonusPercent / 100);
    }

    return 1.0;
  }

  /**
   * Get total friend bonus (sum of all friends in current session)
   */
  getTotalFriendBonus(glyphId, activeFriendsInSession) {
    let totalBonus = 1.0;

    activeFriendsInSession.forEach(friendId => {
      const friendBonus = this.getFriendBonus(glyphId, friendId);
      totalBonus += (friendBonus - 1.0);
    });

    return Math.min(totalBonus, 2.0); // Cap at 2x bonus
  }

  /**
   * Initialize social stats for player
   */
  initializeSocialStats(glyphId) {
    if (!this.socialStats.has(glyphId)) {
      this.socialStats.set(glyphId, {
        friends: 0,
        referrals: 0,
        collaborations: 0,
        socialEventsParticipated: 0,
        achievedMilestones: []
      });
    }
  }

  /**
   * Get social profile
   */
  getSocialProfile(glyphId) {
    this.initializeSocialStats(glyphId);

    const friendList = this.getFriendList(glyphId);
    const referralStats = this.getReferralStats(glyphId);
    const stats = this.socialStats.get(glyphId);

    return {
      glyphId,
      friends: friendList.length,
      friendsList: friendList.slice(0, 50), // Top 50 friends
      referralStats,
      collaborationStats: {
        completed: stats.collaborations || 0,
        inProgress: Array.from(this.activeCollaborations.values()).filter(c => c.players.has(glyphId)).length
      },
      socialStats: stats
    };
  }

  /**
   * Get global social event info
   */
  getActiveGlobalEvents() {
    return Array.from(this.globalEvents.values()).filter(event => {
      const timePassed = Date.now() - event.startTime;
      return timePassed < event.duration;
    });
  }

  /**
   * Get social statistics
   */
  getStats() {
    const totalFriendships = Array.from(this.friendships.values())
      .reduce((sum, friends) => sum + friends.size, 0) / 2; // Divide by 2 since symmetric

    const totalReferrals = Array.from(this.referrals.values())
      .reduce((sum, r) => sum + r.totalReferrals, 0);

    const activeCollaborations = Array.from(this.activeCollaborations.values())
      .filter(c => c.status === 'active').length;

    return {
      totalPlayers: this.socialStats.size,
      totalFriendships,
      averageFriendCount: (totalFriendships / this.socialStats.size).toFixed(1),
      totalReferrals,
      activeCollaborations,
      globalEvents: this.globalEvents.size,
      collaborativeChallenges: this.collaborativeChallenge.size
    };
  }

  /**
   * Register event handler
   */
  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }
    this.handlers.get(event).push(handler);
  }

  /**
   * Emit event
   */
  emit(event, data) {
    if (this.handlers.has(event)) {
      this.handlers.get(event).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          this.log(`Error in ${event} handler:`, error);
        }
      });
    }
  }

  /**
   * Logging utility
   */
  log(...args) {
    if (this.config.enableLogging) {
      console.log('[Social Gamification]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = SocialGamification;
}
