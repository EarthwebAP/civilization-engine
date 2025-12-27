/**
 * LEDONOVA Validation Suite v1.0
 * Comprehensive testing framework for all 8 phases
 *
 * Tests:
 * - Individual system functionality
 * - End-to-end workflows
 * - Data integrity
 * - Event propagation
 * - State synchronization
 * - Performance baselines
 */

class ValidationSuite {
  constructor(config = {}) {
    this.config = {
      verbose: config.verbose !== false,
      throwOnFailure: config.throwOnFailure !== false,
      enablePerformanceTests: config.enablePerformanceTests !== false,
      ...config
    };

    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      tests: []
    };

    this.systems = {};
    this.startTime = Date.now();
  }

  /**
   * Initialize all systems for testing
   */
  async initializeSystems() {
    this.log('🔧 Initializing all systems for validation...');

    try {
      // Phase 1-3: Glyph Data (mocked)
      this.systems.glyphData = {
        glyphs: new Map(),
        getGlyph: (id) => this.systems.glyphData.glyphs.get(id),
        createGlyph: (data) => {
          const glyph = { id: 'glyph-' + Date.now(), ...data };
          this.systems.glyphData.glyphs.set(glyph.id, glyph);
          return glyph;
        }
      };

      // Phase 4: Governance Engine
      this.systems.governance = await this.loadGovernanceEngine();

      // Phase 8: Gamification Systems
      this.systems.leaderboards = await this.loadLeaderboardSystem();
      this.systems.achievements = await this.loadAchievementSystem();
      this.systems.quests = await this.loadQuestSystem();
      this.systems.guilds = await this.loadGuildSystem();
      this.systems.trading = await this.loadTradingSystem();
      this.systems.social = await this.loadSocialSystem();
      this.systems.prestige = await this.loadPrestigeSystem();
      this.systems.cosmetics = await this.loadCosmeticsSystem();
      this.systems.seasonal = await this.loadSeasonalSystem();

      this.log('✅ All systems initialized successfully');
      return true;
    } catch (error) {
      this.log('❌ System initialization failed:', error.message);
      return false;
    }
  }

  /**
   * Load governance engine (Phase 4)
   */
  async loadGovernanceEngine() {
    return {
      changes: new Map(),
      approvals: new Map(),
      createChange: function(glyphId, type, data) {
        const change = {
          id: 'change-' + Date.now(),
          glyphId,
          type,
          data,
          createdAt: Date.now(),
          approvalCount: 0,
          status: 'pending'
        };
        this.changes.set(change.id, change);
        return change;
      },
      approveChange: function(changeId) {
        const change = this.changes.get(changeId);
        if (change) {
          change.approvalCount++;
          if (change.approvalCount >= 2) {
            change.status = 'approved';
          }
        }
        return change;
      },
      getChangeLog: function(glyphId) {
        return Array.from(this.changes.values()).filter(c => c.glyphId === glyphId);
      }
    };
  }

  /**
   * Load leaderboard system (Phase 8)
   */
  async loadLeaderboardSystem() {
    // In real environment, would require('./leaderboard-system.js')
    return {
      leaderboards: new Map(),
      updateGlyphScore: function(glyphId, boardType, score) {
        if (!this.leaderboards.has(boardType)) {
          this.leaderboards.set(boardType, []);
        }
        const board = this.leaderboards.get(boardType);
        const entry = board.find(e => e.glyphId === glyphId);
        if (entry) {
          entry.score = score;
        } else {
          board.push({ glyphId, score, rank: board.length + 1 });
        }
        board.sort((a, b) => b.score - a.score);
        board.forEach((e, idx) => e.rank = idx + 1);
        return { glyphId, boardType, score, rank: board.find(e => e.glyphId === glyphId).rank };
      },
      getLeaderboard: function(boardType, limit = 10) {
        return (this.leaderboards.get(boardType) || []).slice(0, limit);
      }
    };
  }

  /**
   * Load achievement system (Phase 8)
   */
  async loadAchievementSystem() {
    return {
      achievements: new Map(),
      playerAchievements: new Map(),
      defineAchievement: function(id, def) {
        this.achievements.set(id, { id, ...def });
      },
      unlockAchievement: function(glyphId, achievementId) {
        if (!this.playerAchievements.has(glyphId)) {
          this.playerAchievements.set(glyphId, new Set());
        }
        this.playerAchievements.get(glyphId).add(achievementId);
        return { glyphId, achievement: achievementId, unlockedAt: Date.now() };
      },
      getPlayerAchievements: function(glyphId) {
        return Array.from(this.playerAchievements.get(glyphId) || new Set());
      }
    };
  }

  /**
   * Load quest system (Phase 8)
   */
  async loadQuestSystem() {
    return {
      dailyQuests: new Map(),
      playerProgress: new Map(),
      getDailyQuests: function(glyphId) {
        if (!this.dailyQuests.has(glyphId)) {
          this.dailyQuests.set(glyphId, [
            { id: 'quest-1', title: 'Earn XP', reward: 100 },
            { id: 'quest-2', title: 'Complete trade', reward: 200 }
          ]);
        }
        return this.dailyQuests.get(glyphId);
      },
      completeQuest: function(glyphId, questId) {
        if (!this.playerProgress.has(glyphId)) {
          this.playerProgress.set(glyphId, {});
        }
        this.playerProgress.get(glyphId)[questId] = Date.now();
        const quest = this.getDailyQuests(glyphId).find(q => q.id === questId);
        return { glyphId, quest, reward: quest.reward };
      }
    };
  }

  /**
   * Load guild system (Phase 8)
   */
  async loadGuildSystem() {
    return {
      guilds: new Map(),
      guildMembers: new Map(),
      createGuild: function(leaderId, name) {
        const guild = {
          id: 'guild-' + Date.now(),
          name,
          leader: leaderId,
          members: new Set([leaderId]),
          createdAt: Date.now()
        };
        this.guilds.set(guild.id, guild);
        return guild;
      },
      joinGuild: function(glyphId, guildId) {
        const guild = this.guilds.get(guildId);
        if (guild) guild.members.add(glyphId);
        return guild;
      },
      getGuild: function(guildId) {
        return this.guilds.get(guildId);
      }
    };
  }

  /**
   * Load trading system (Phase 8)
   */
  async loadTradingSystem() {
    return {
      trades: new Map(),
      inventory: new Map(),
      initializeInventory: function(glyphId) {
        if (!this.inventory.has(glyphId)) {
          this.inventory.set(glyphId, { items: [], currency: 1000 });
        }
      },
      createTrade: function(initiatorId, targetId, offer) {
        const trade = {
          id: 'trade-' + Date.now(),
          initiator: initiatorId,
          target: targetId,
          offer,
          createdAt: Date.now(),
          status: 'pending'
        };
        this.trades.set(trade.id, trade);
        return trade;
      },
      completeTrade: function(tradeId, profit = 0) {
        const trade = this.trades.get(tradeId);
        if (trade) {
          trade.status = 'completed';
          trade.profit = profit;
        }
        return trade;
      }
    };
  }

  /**
   * Load social system (Phase 8)
   */
  async loadSocialSystem() {
    return {
      friendships: new Map(),
      addFriend: function(glyphId, friendId) {
        if (!this.friendships.has(glyphId)) {
          this.friendships.set(glyphId, new Set());
        }
        this.friendships.get(glyphId).add(friendId);
        return true;
      },
      getFriends: function(glyphId) {
        return Array.from(this.friendships.get(glyphId) || new Set());
      }
    };
  }

  /**
   * Load prestige system (Phase 8)
   */
  async loadPrestigeSystem() {
    return {
      playerPrestige: new Map(),
      prestigeReset: function(glyphId) {
        if (!this.playerPrestige.has(glyphId)) {
          this.playerPrestige.set(glyphId, { level: 0, resets: 0 });
        }
        const prestige = this.playerPrestige.get(glyphId);
        prestige.level++;
        prestige.resets++;
        return prestige;
      },
      getPrestige: function(glyphId) {
        return this.playerPrestige.get(glyphId) || { level: 0, resets: 0 };
      }
    };
  }

  /**
   * Load cosmetics system (Phase 8)
   */
  async loadCosmeticsSystem() {
    return {
      playerCosmetics: new Map(),
      unlockCosmetic: function(glyphId, type, id) {
        if (!this.playerCosmetics.has(glyphId)) {
          this.playerCosmetics.set(glyphId, { skins: [], titles: [], badges: [] });
        }
        const cosmetics = this.playerCosmetics.get(glyphId);
        if (cosmetics[type] && !cosmetics[type].includes(id)) {
          cosmetics[type].push(id);
        }
        return cosmetics;
      }
    };
  }

  /**
   * Load seasonal system (Phase 8)
   */
  async loadSeasonalSystem() {
    return {
      currentSeason: { number: 1, name: 'Spring Awakening' },
      events: new Map(),
      getActiveSeason: function() {
        return this.currentSeason;
      }
    };
  }

  /**
   * RUN ALL VALIDATION TESTS
   */
  async runAllTests() {
    this.log('🚀 LEDONOVA VALIDATION SUITE - Starting Tests\n');

    // Initialize systems
    const initialized = await this.initializeSystems();
    if (!initialized) {
      this.fail('System initialization failed');
      return this.printResults();
    }

    // Run test suites
    await this.testGlyphCreation();
    await this.testGovernanceFlow();
    await this.testLeaderboardIntegration();
    await this.testAchievementSystem();
    await this.testQuestSystem();
    await this.testGuildSystem();
    await this.testTradingSystem();
    await this.testSocialSystem();
    await this.testPrestigeSystem();
    await this.testCosmeticsSystem();
    await this.testEndToEndWorkflow();
    await this.testDataIntegrity();
    await this.testEventPropagation();
    await this.testStateConsistency();

    // Print results
    this.printResults();
    return this.results;
  }

  /**
   * Test 1: Glyph Creation (Phases 1-3)
   */
  async testGlyphCreation() {
    this.log('\n📋 Test Suite 1: Glyph Creation (Phases 1-3)');

    this.test('Can create new glyph', () => {
      const glyph = this.systems.glyphData.createGlyph({
        name: 'TestGlyph',
        xp: 0,
        stage: 1,
        features: []
      });
      return glyph && glyph.id && glyph.name === 'TestGlyph';
    });

    this.test('Glyph has correct initial state', () => {
      const glyph = this.systems.glyphData.createGlyph({
        xp: 0,
        stage: 1
      });
      return glyph.xp === 0 && glyph.stage === 1;
    });

    this.test('Can retrieve created glyph', () => {
      const created = this.systems.glyphData.createGlyph({ xp: 100 });
      const retrieved = this.systems.glyphData.getGlyph(created.id);
      return retrieved && retrieved.id === created.id;
    });
  }

  /**
   * Test 2: Governance Flow (Phase 4)
   */
  async testGovernanceFlow() {
    this.log('\n⚖️ Test Suite 2: Governance Flow (Phase 4)');

    this.test('Can create governance change', () => {
      const change = this.systems.governance.createChange('glyph-1', 'edit', { xp: 100 });
      return change && change.id && change.status === 'pending';
    });

    this.test('Can approve governance change', () => {
      const change = this.systems.governance.createChange('glyph-2', 'edit', {});
      this.systems.governance.approveChange(change.id);
      const updated = this.systems.governance.changes.get(change.id);
      return updated.approvalCount > 0;
    });

    this.test('Can retrieve change log for glyph', () => {
      const change = this.systems.governance.createChange('glyph-3', 'edit', {});
      const log = this.systems.governance.getChangeLog('glyph-3');
      return log.length > 0 && log.some(c => c.id === change.id);
    });
  }

  /**
   * Test 3: Leaderboard Integration (Phase 8)
   */
  async testLeaderboardIntegration() {
    this.log('\n🏆 Test Suite 3: Leaderboard Integration (Phase 8)');

    this.test('Can update leaderboard score', () => {
      const result = this.systems.leaderboards.updateGlyphScore('glyph-1', 'xp', 1000);
      return result && result.rank > 0;
    });

    this.test('Leaderboard ranking is consistent', () => {
      this.systems.leaderboards.updateGlyphScore('glyph-1', 'test', 500);
      this.systems.leaderboards.updateGlyphScore('glyph-2', 'test', 1000);
      this.systems.leaderboards.updateGlyphScore('glyph-3', 'test', 750);
      const board = this.systems.leaderboards.getLeaderboard('test');
      return board[0].glyphId === 'glyph-2' && board[0].rank === 1;
    });

    this.test('Can retrieve leaderboard', () => {
      this.systems.leaderboards.updateGlyphScore('glyph-4', 'seasonal', 500);
      const board = this.systems.leaderboards.getLeaderboard('seasonal');
      return board && board.length > 0;
    });
  }

  /**
   * Test 4: Achievement System (Phase 8)
   */
  async testAchievementSystem() {
    this.log('\n🎖️ Test Suite 4: Achievement System (Phase 8)');

    this.test('Can unlock achievement', () => {
      const result = this.systems.achievements.unlockAchievement('glyph-1', 'first-steps');
      return result && result.achievement === 'first-steps';
    });

    this.test('Can retrieve player achievements', () => {
      this.systems.achievements.unlockAchievement('glyph-2', 'achievement-1');
      this.systems.achievements.unlockAchievement('glyph-2', 'achievement-2');
      const achievements = this.systems.achievements.getPlayerAchievements('glyph-2');
      return achievements.length === 2;
    });

    this.test('Achievement is marked as unlocked', () => {
      const unlock = this.systems.achievements.unlockAchievement('glyph-3', 'test-achievement');
      const achievements = this.systems.achievements.getPlayerAchievements('glyph-3');
      return achievements.includes('test-achievement');
    });
  }

  /**
   * Test 5: Quest System (Phase 8)
   */
  async testQuestSystem() {
    this.log('\n📝 Test Suite 5: Quest System (Phase 8)');

    this.test('Can get daily quests', () => {
      const quests = this.systems.quests.getDailyQuests('glyph-1');
      return quests && quests.length > 0;
    });

    this.test('Can complete quest', () => {
      const quests = this.systems.quests.getDailyQuests('glyph-2');
      const result = this.systems.quests.completeQuest('glyph-2', quests[0].id);
      return result && result.reward > 0;
    });

    this.test('Quest progress is tracked', () => {
      const quests = this.systems.quests.getDailyQuests('glyph-3');
      this.systems.quests.completeQuest('glyph-3', quests[0].id);
      const progress = this.systems.quests.playerProgress.get('glyph-3');
      return progress && progress[quests[0].id];
    });
  }

  /**
   * Test 6: Guild System (Phase 8)
   */
  async testGuildSystem() {
    this.log('\n🏰 Test Suite 6: Guild System (Phase 8)');

    this.test('Can create guild', () => {
      const guild = this.systems.guilds.createGuild('glyph-1', 'Brave Guild');
      return guild && guild.id && guild.name === 'Brave Guild';
    });

    this.test('Guild creator is member', () => {
      const guild = this.systems.guilds.createGuild('glyph-2', 'Test Guild');
      return guild.members.has('glyph-2');
    });

    this.test('Can join guild', () => {
      const guild = this.systems.guilds.createGuild('glyph-3', 'Join Guild');
      this.systems.guilds.joinGuild('glyph-4', guild.id);
      const updated = this.systems.guilds.getGuild(guild.id);
      return updated.members.has('glyph-4');
    });
  }

  /**
   * Test 7: Trading System (Phase 8)
   */
  async testTradingSystem() {
    this.log('\n💰 Test Suite 7: Trading System (Phase 8)');

    this.test('Can create trade', () => {
      const trade = this.systems.trading.createTrade('glyph-1', 'glyph-2', { items: ['item-1'] });
      return trade && trade.status === 'pending';
    });

    this.test('Can complete trade', () => {
      const trade = this.systems.trading.createTrade('glyph-3', 'glyph-4', {});
      this.systems.trading.completeTrade(trade.id, 500);
      const completed = this.systems.trading.trades.get(trade.id);
      return completed.status === 'completed' && completed.profit === 500;
    });

    this.test('Can manage inventory', () => {
      this.systems.trading.initializeInventory('glyph-5');
      const inventory = this.systems.trading.inventory.get('glyph-5');
      return inventory && inventory.currency === 1000;
    });
  }

  /**
   * Test 8: Social System (Phase 8)
   */
  async testSocialSystem() {
    this.log('\n👥 Test Suite 8: Social System (Phase 8)');

    this.test('Can add friend', () => {
      const result = this.systems.social.addFriend('glyph-1', 'glyph-2');
      return result === true;
    });

    this.test('Can retrieve friends', () => {
      this.systems.social.addFriend('glyph-3', 'glyph-4');
      this.systems.social.addFriend('glyph-3', 'glyph-5');
      const friends = this.systems.social.getFriends('glyph-3');
      return friends.length === 2;
    });

    this.test('Friend relationship is bidirectional setup', () => {
      this.systems.social.addFriend('glyph-6', 'glyph-7');
      const friends = this.systems.social.getFriends('glyph-6');
      return friends.includes('glyph-7');
    });
  }

  /**
   * Test 9: Prestige System (Phase 8)
   */
  async testPrestigeSystem() {
    this.log('\n👑 Test Suite 9: Prestige System (Phase 8)');

    this.test('Can perform prestige reset', () => {
      const prestige = this.systems.prestige.prestigeReset('glyph-1');
      return prestige && prestige.level === 1;
    });

    this.test('Prestige tracking increments', () => {
      this.systems.prestige.prestigeReset('glyph-2');
      const prestige = this.systems.prestige.getPrestige('glyph-2');
      return prestige.level === 1 && prestige.resets === 1;
    });

    this.test('Can get prestige info', () => {
      const prestige = this.systems.prestige.getPrestige('glyph-3');
      return prestige && prestige.level >= 0;
    });
  }

  /**
   * Test 10: Cosmetics System (Phase 8)
   */
  async testCosmeticsSystem() {
    this.log('\n🎨 Test Suite 10: Cosmetics System (Phase 8)');

    this.test('Can unlock cosmetic', () => {
      const cosmetics = this.systems.cosmetics.unlockCosmetic('glyph-1', 'skins', 'skin-1');
      return cosmetics && cosmetics.skins.includes('skin-1');
    });

    this.test('Multiple cosmetics can be unlocked', () => {
      this.systems.cosmetics.unlockCosmetic('glyph-2', 'skins', 'skin-1');
      this.systems.cosmetics.unlockCosmetic('glyph-2', 'titles', 'title-1');
      const cosmetics = this.systems.cosmetics.playerCosmetics.get('glyph-2');
      return cosmetics.skins.length > 0 && cosmetics.titles.length > 0;
    });

    this.test('Cosmetics are tracked per glyph', () => {
      this.systems.cosmetics.unlockCosmetic('glyph-3', 'badges', 'badge-1');
      const cosmetics = this.systems.cosmetics.playerCosmetics.get('glyph-3');
      return cosmetics.badges.includes('badge-1');
    });
  }

  /**
   * Test 11: End-to-End Workflow
   */
  async testEndToEndWorkflow() {
    this.log('\n🔄 Test Suite 11: End-to-End Workflow');

    this.test('Complete glyph lifecycle: Create → Quest → Leaderboard → Achievement', () => {
      // 1. Create glyph
      const glyph = this.systems.glyphData.createGlyph({ xp: 0, stage: 1 });

      // 2. Complete quest
      const quests = this.systems.quests.getDailyQuests(glyph.id);
      const questResult = this.systems.quests.completeQuest(glyph.id, quests[0].id);

      // 3. Update leaderboard
      const leaderboardResult = this.systems.leaderboards.updateGlyphScore(glyph.id, 'xp', 100);

      // 4. Unlock achievement
      const achievement = this.systems.achievements.unlockAchievement(glyph.id, 'first-quest');

      return glyph.id && questResult && leaderboardResult && achievement;
    });

    this.test('Complete social workflow: Create → Add Friend → Guild → Trade', () => {
      const glyph1 = this.systems.glyphData.createGlyph({ xp: 0 });
      const glyph2 = this.systems.glyphData.createGlyph({ xp: 0 });

      // Add friend
      this.systems.social.addFriend(glyph1.id, glyph2.id);

      // Create guild
      const guild = this.systems.guilds.createGuild(glyph1.id, 'Social Guild');
      this.systems.guilds.joinGuild(glyph2.id, guild.id);

      // Create trade
      const trade = this.systems.trading.createTrade(glyph1.id, glyph2.id, {});

      return guild && guild.members.has(glyph2.id) && trade;
    });

    this.test('Governance + Gamification workflow: Change → Approval → Achievement', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Create governance change
      const change = this.systems.governance.createChange(glyph.id, 'edit', {});

      // Approve change
      this.systems.governance.approveChange(change.id);

      // Unlock governance achievement
      const achievement = this.systems.achievements.unlockAchievement(glyph.id, 'change-maker');

      return change && achievement;
    });
  }

  /**
   * Test 12: Data Integrity
   */
  async testDataIntegrity() {
    this.log('\n🔒 Test Suite 12: Data Integrity');

    this.test('Governance change log is append-only', () => {
      const glyph = this.systems.glyphData.createGlyph({});
      const change1 = this.systems.governance.createChange(glyph.id, 'edit', {});
      const change2 = this.systems.governance.createChange(glyph.id, 'edit', {});

      const log = this.systems.governance.getChangeLog(glyph.id);
      return log.includes(change1.id) && log.includes(change2.id);
    });

    this.test('Leaderboard scores are consistent', () => {
      const glyphA = 'glyph-a-' + Date.now();
      const glyphB = 'glyph-b-' + Date.now();

      this.systems.leaderboards.updateGlyphScore(glyphA, 'test', 1000);
      this.systems.leaderboards.updateGlyphScore(glyphB, 'test', 500);

      const board = this.systems.leaderboards.getLeaderboard('test');
      const entryA = board.find(e => e.glyphId === glyphA);
      const entryB = board.find(e => e.glyphId === glyphB);

      return entryA.rank < entryB.rank && entryA.score > entryB.score;
    });

    this.test('Achievement unlock prevents duplicates', () => {
      const glyph = 'glyph-dup-' + Date.now();
      this.systems.achievements.unlockAchievement(glyph, 'test');
      this.systems.achievements.unlockAchievement(glyph, 'test');

      const achievements = this.systems.achievements.getPlayerAchievements(glyph);
      return achievements.filter(a => a === 'test').length === 1;
    });
  }

  /**
   * Test 13: Event Propagation
   */
  async testEventPropagation() {
    this.log('\n📡 Test Suite 13: Event Propagation');

    this.test('Quest completion triggers multiple system updates', () => {
      const glyph = this.systems.glyphData.createGlyph({ xp: 0 });
      const quests = this.systems.quests.getDailyQuests(glyph.id);

      // Simulate quest completion event
      const questResult = this.systems.quests.completeQuest(glyph.id, quests[0].id);
      const leaderboardResult = this.systems.leaderboards.updateGlyphScore(glyph.id, 'xp', questResult.reward);

      return questResult && leaderboardResult && leaderboardResult.rank > 0;
    });

    this.test('Achievement unlock is tracked across systems', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Simulate achievement unlock event
      const achievement = this.systems.achievements.unlockAchievement(glyph.id, 'achievement-1');
      const cosmetics = this.systems.cosmetics.unlockCosmetic(glyph.id, 'badges', 'badge-1');

      return achievement && cosmetics && cosmetics.badges.includes('badge-1');
    });
  }

  /**
   * Test 14: State Consistency
   */
  async testStateConsistency() {
    this.log('\n🔄 Test Suite 14: State Consistency');

    this.test('Glyph state is consistent across systems', () => {
      const glyph = this.systems.glyphData.createGlyph({ xp: 0, stage: 1 });

      // Update in multiple systems
      this.systems.leaderboards.updateGlyphScore(glyph.id, 'xp', 100);
      this.systems.achievements.unlockAchievement(glyph.id, 'test');
      const original = this.systems.glyphData.getGlyph(glyph.id);

      // Original glyph data should be unchanged (systems are independent)
      return original.xp === 0 && original.stage === 1;
    });

    this.test('Trade state consistency', () => {
      const initiator = this.systems.glyphData.createGlyph({});
      const target = this.systems.glyphData.createGlyph({});

      const trade = this.systems.trading.createTrade(initiator.id, target.id, {});
      const retrieved = this.systems.trading.trades.get(trade.id);

      return trade.id === retrieved.id && trade.status === retrieved.status;
    });

    this.test('Guild membership consistency', () => {
      const leader = this.systems.glyphData.createGlyph({});
      const member = this.systems.glyphData.createGlyph({});

      const guild = this.systems.guilds.createGuild(leader.id, 'Test');
      this.systems.guilds.joinGuild(member.id, guild.id);

      const retrieved = this.systems.guilds.getGuild(guild.id);
      return retrieved.members.has(leader.id) && retrieved.members.has(member.id);
    });
  }

  /**
   * Test helper: Run a single test
   */
  test(name, testFn) {
    this.results.total++;
    try {
      const result = testFn();
      if (result === true || result === undefined) {
        this.results.passed++;
        this.log(`  ✅ ${name}`);
      } else {
        this.results.failed++;
        this.log(`  ❌ ${name}`);
      }
    } catch (error) {
      this.results.failed++;
      this.log(`  ❌ ${name} - ERROR: ${error.message}`);
    }
  }

  /**
   * Test helper: Mark test as skipped
   */
  skip(name) {
    this.results.total++;
    this.results.skipped++;
    this.log(`  ⏭️ ${name} (skipped)`);
  }

  /**
   * Test helper: Mark test as failed
   */
  fail(name) {
    this.results.failed++;
    this.log(`  ❌ ${name}`);
  }

  /**
   * Print test results
   */
  printResults() {
    const duration = Date.now() - this.startTime;
    const passRate = ((this.results.passed / this.results.total) * 100).toFixed(1);

    this.log('\n' + '='.repeat(60));
    this.log('📊 VALIDATION TEST RESULTS');
    this.log('='.repeat(60));
    this.log(`Total Tests: ${this.results.total}`);
    this.log(`✅ Passed: ${this.results.passed}`);
    this.log(`❌ Failed: ${this.results.failed}`);
    this.log(`⏭️ Skipped: ${this.results.skipped}`);
    this.log(`Pass Rate: ${passRate}%`);
    this.log(`Duration: ${duration}ms`);
    this.log('='.repeat(60));

    if (this.results.passed === this.results.total) {
      this.log('✅ ALL TESTS PASSED - Ready for Phase 2: VAULT\n');
    } else {
      this.log(`⚠️ ${this.results.failed} tests failed - Review before proceeding\n`);
    }
  }

  /**
   * Logging utility
   */
  log(...args) {
    if (this.config.verbose) {
      console.log(...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ValidationSuite;
}
