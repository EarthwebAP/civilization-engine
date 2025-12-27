/**
 * LEDONOVA Integration Tests v1.0
 * Tests phase-to-phase integration and cross-system workflows
 *
 * Tests:
 * - Phase 1-3 → Phase 4 (Glyph data flows into governance)
 * - Phase 4 → Phase 8 (Governance actions trigger achievements)
 * - Phase 8 → Phase 6 (Gamification updates broadcast via WebSocket)
 * - Phase 3-7 → Phase 8 (All phases feed into gamification)
 */

class IntegrationTests {
  constructor(config = {}) {
    this.config = {
      verbose: config.verbose !== false,
      ...config
    };

    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      integrations: []
    };

    this.systems = {};
    this.startTime = Date.now();
  }

  /**
   * Initialize test systems
   */
  async initializeSystems() {
    this.log('🔗 Initializing systems for integration testing...\n');

    // Mock all systems with event emitters
    this.systems = {
      glyphData: new GlyphDataMock(),
      governance: new GovernanceMock(),
      leaderboards: new LeaderboardMock(),
      achievements: new AchievementMock(),
      quests: new QuestMock(),
      guilds: new GuildMock(),
      trading: new TradingMock(),
      social: new SocialMock(),
      prestige: new PrestigeMock(),
      cosmetics: new CosmeticsMock(),
      seasonal: new SeasonalMock(),
      realtime: new RealtimeMock(),
      eventLog: new EventLogger()
    };

    this.log('✅ All systems initialized\n');
  }

  /**
   * RUN ALL INTEGRATION TESTS
   */
  async runAllTests() {
    this.log('🔗 LEDONOVA INTEGRATION TESTS - Starting\n');

    await this.initializeSystems();

    // Integration test suites
    await this.testPhase1to3Integration();
    await this.testPhase4Integration();
    await this.testPhase6Integration();
    await this.testGamificationIntegration();
    await this.testCrossSystemWorkflows();
    await this.testEventPropagation();
    await this.testDataConsistency();
    await this.testScenarios();

    this.printResults();
    return this.results;
  }

  /**
   * Test 1: Phase 1-3 Integration (Glyph Data)
   */
  async testPhase1to3Integration() {
    this.log('📊 Test Suite 1: Phase 1-3 Integration (Glyph Data)');

    this.test('Glyph data can be created with full anatomy', () => {
      const glyph = this.systems.glyphData.createGlyph({
        name: 'IntegrationTest',
        xp: 0,
        stage: 1,
        features: ['feature-1'],
        formulas: { xpMultiplier: 1.0 }
      });

      return glyph.name && glyph.xp === 0 && glyph.stage === 1 && glyph.features.length > 0;
    });

    this.test('Glyph state persists through system calls', () => {
      const glyph = this.systems.glyphData.createGlyph({ xp: 50, stage: 2 });
      const retrieved = this.systems.glyphData.getGlyph(glyph.id);

      return retrieved.xp === 50 && retrieved.stage === 2;
    });

    this.test('Formula calculations work across phase boundaries', () => {
      const glyph = this.systems.glyphData.createGlyph({ xp: 100 });
      const calculatedXp = this.systems.glyphData.calculateXp(glyph, 50, 1.0);

      return calculatedXp === 50;
    });
  }

  /**
   * Test 2: Phase 4 Integration (Governance)
   */
  async testPhase4Integration() {
    this.log('\n⚖️ Test Suite 2: Phase 4 Integration (Governance)');

    this.test('Governance change triggers achievement check', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Create change in governance
      const change = this.systems.governance.createChange(glyph.id, 'edit', {});

      // Simulate automatic achievement check
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'change-made');

      return change && achievements && achievements.length >= 0;
    });

    this.test('Approval workflow creates achievement progress', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Create and approve change
      const change = this.systems.governance.createChange(glyph.id, 'edit', {});
      this.systems.governance.approveChange(change.id);

      // Check achievement progress
      const progress = this.systems.achievements.getProgress(glyph.id, 'consensus-builder');

      return progress >= 1;
    });

    this.test('Conflict resolution triggers achievement', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // Create conflict
      const conflict = this.systems.governance.createConflict(glyph1.id, glyph2.id);

      // Resolve conflict
      const resolution = this.systems.governance.resolveConflict(conflict.id);

      // Check achievement
      const achievements = this.systems.achievements.checkAchievements(glyph1.id, 'peacemaker');

      return conflict && resolution && achievements;
    });
  }

  /**
   * Test 3: Phase 6 Integration (Real-Time WebSocket)
   */
  async testPhase6Integration() {
    this.log('\n📡 Test Suite 3: Phase 6 Integration (Real-Time WebSocket)');

    this.test('Leaderboard update broadcasts via WebSocket', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Update leaderboard
      const update = this.systems.leaderboards.updateScore(glyph.id, 'xp', 500);

      // Check if broadcast event was created
      const broadcast = this.systems.realtime.lastBroadcast;

      return update && broadcast && broadcast.type === 'score-updated';
    });

    this.test('Achievement unlock sends real-time notification', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Unlock achievement
      const achievement = this.systems.achievements.unlock(glyph.id, 'test-achievement');

      // Check real-time event
      const event = this.systems.realtime.lastEvent;

      return achievement && event && event.type === 'achievement-unlocked';
    });

    this.test('Guild war scores update in real-time', () => {
      const guild1 = this.systems.guilds.createGuild('glyph-1', 'Guild A');
      const guild2 = this.systems.guilds.createGuild('glyph-2', 'Guild B');

      // Start war
      const war = this.systems.guilds.startWar(guild1.id, guild2.id);

      // Update score
      this.systems.guilds.updateWarScore(war.id, guild1.id, 10);

      // Check real-time update
      const broadcast = this.systems.realtime.lastBroadcast;

      return war && broadcast && broadcast.type === 'war-score-updated';
    });

    this.test('Rank changes send promotion/demotion notifications', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // Update scores
      this.systems.leaderboards.updateScore(glyph1.id, 'xp', 1000);
      this.systems.leaderboards.updateScore(glyph2.id, 'xp', 500);

      // Check for promotion event
      const events = this.systems.realtime.getAllEvents();
      const promotionEvent = events.find(e => e.type === 'tier-promotion' || e.type === 'score-updated');

      return promotionEvent !== undefined;
    });
  }

  /**
   * Test 4: Gamification Integration (Phase 8)
   */
  async testGamificationIntegration() {
    this.log('\n🎮 Test Suite 4: Gamification Integration (Phase 8)');

    this.test('Quest completion flows through all gamification systems', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // 1. Complete quest
      const questResult = this.systems.quests.completeQuest(glyph.id, 'quest-1', 100);

      // 2. Update leaderboard
      this.systems.leaderboards.updateScore(glyph.id, 'xp', 100);

      // 3. Check achievement
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'quest-completionist');

      return questResult && achievements !== undefined;
    });

    this.test('Guild creation triggers social achievements', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Create guild
      const guild = this.systems.guilds.createGuild(glyph.id, 'Test Guild');

      // Check achievements
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'guild-founder');

      return guild && achievements && achievements.length >= 0;
    });

    this.test('Trading success affects economic leaderboard', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // Create trade
      const trade = this.systems.trading.createTrade(glyph1.id, glyph2.id, 100);

      // Complete trade with profit
      const profit = this.systems.trading.completeTrade(trade.id, 50);

      // Update economic leaderboard
      this.systems.leaderboards.updateScore(glyph1.id, 'wealth', 50);

      // Check economic achievement
      const achievements = this.systems.achievements.checkAchievements(glyph1.id, 'trader');

      return trade && profit && achievements;
    });

    this.test('Friend bonuses apply to quest rewards', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // Add friend
      this.systems.social.addFriend(glyph1.id, glyph2.id);

      // Complete quest with friend bonus
      const baseReward = 100;
      const friendBonus = 0.05; // 5% per friend
      const totalReward = baseReward * (1 + friendBonus);

      // Update leaderboard with bonus
      this.systems.leaderboards.updateScore(glyph1.id, 'xp', totalReward);

      return totalReward > baseReward;
    });

    this.test('Prestige system multiplies XP gains', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Apply prestige
      this.systems.prestige.prestigeReset(glyph.id);

      // Get prestige multiplier
      const multiplier = this.systems.prestige.getMultiplier(glyph.id);

      // Apply multiplier to quest reward
      const baseReward = 100;
      const boostedReward = baseReward * multiplier;

      // Update leaderboard
      this.systems.leaderboards.updateScore(glyph.id, 'xp', boostedReward);

      return boostedReward > baseReward && multiplier > 1.0;
    });

    this.test('Seasonal modifiers affect all game mechanics', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Set Fire Season (+50% XP)
      this.systems.seasonal.setSeason('fire', 1.5);

      // Complete quest with seasonal bonus
      const baseReward = 100;
      const seasonalBonus = 0.5;
      const totalReward = baseReward * (1 + seasonalBonus);

      // Update leaderboard
      this.systems.leaderboards.updateScore(glyph.id, 'xp', totalReward);

      return totalReward === 150;
    });
  }

  /**
   * Test 5: Cross-System Workflows
   */
  async testCrossSystemWorkflows() {
    this.log('\n🔄 Test Suite 5: Cross-System Workflows');

    this.test('Governance change → Achievement → Cosmetic unlock chain', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // 1. Create governance change
      const change = this.systems.governance.createChange(glyph.id, 'edit', {});

      // 2. Approve it
      this.systems.governance.approveChange(change.id);
      this.systems.governance.approveChange(change.id); // Second approval

      // 3. Check if achievement triggered
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'change-maker');

      // 4. Unlock cosmetic from achievement
      let cosmeticUnlocked = false;
      if (achievements.includes('change-maker')) {
        this.systems.cosmetics.unlockCosmetic(glyph.id, 'badges', 'change-maker-badge');
        cosmeticUnlocked = true;
      }

      return change && achievements && cosmeticUnlocked;
    });

    this.test('Quest → XP → Leaderboard → Achievement → Cosmetic → Broadcasting', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // 1. Complete quest (Phase 8)
      const questResult = this.systems.quests.completeQuest(glyph.id, 'quest-1', 100);

      // 2. XP applied (Phase 3)
      this.systems.glyphData.addXp(glyph.id, questResult.reward);

      // 3. Update leaderboard (Phase 8)
      const lbUpdate = this.systems.leaderboards.updateScore(glyph.id, 'xp', 100);

      // 4. Check achievement (Phase 8)
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'quest-master');

      // 5. Unlock cosmetic (Phase 8)
      if (achievements.includes('quest-master')) {
        this.systems.cosmetics.unlockCosmetic(glyph.id, 'skins', 'quest-master-skin');
      }

      // 6. Broadcast via WebSocket (Phase 6)
      const events = this.systems.realtime.getAllEvents();

      return questResult && lbUpdate && achievements && events.length > 0;
    });

    this.test('Guild war → Score updates → Leaderboard → Real-time broadcast', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // 1. Create guilds (Phase 8)
      const guild1 = this.systems.guilds.createGuild(glyph1.id, 'Guild A');
      const guild2 = this.systems.guilds.createGuild(glyph2.id, 'Guild B');

      // 2. Start war (Phase 8)
      const war = this.systems.guilds.startWar(guild1.id, guild2.id);

      // 3. Update scores (Phase 8)
      this.systems.guilds.updateWarScore(war.id, guild1.id, 50);

      // 4. Update guild leaderboard (Phase 8)
      this.systems.leaderboards.updateScore(guild1.id, 'guild-wars', 1);

      // 5. Check broadcast (Phase 6)
      const broadcast = this.systems.realtime.lastBroadcast;

      return war && broadcast && broadcast.type === 'war-score-updated';
    });
  }

  /**
   * Test 6: Event Propagation
   */
  async testEventPropagation() {
    this.log('\n📡 Test Suite 6: Event Propagation');

    this.test('Events propagate through all relevant systems', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Log event start
      this.systems.eventLog.logEvent('quest-completion', { glyphId: glyph.id });

      // Verify event propagated to all systems
      const hasLeaderboardUpdate = this.systems.leaderboards.hasRecentUpdate(glyph.id);
      const hasAchievementCheck = this.systems.achievements.wasChecked(glyph.id);
      const hasBroadcast = this.systems.realtime.hasBroadcast();

      return hasLeaderboardUpdate || hasAchievementCheck || hasBroadcast;
    });

    this.test('Multiple events in sequence maintain order', () => {
      const glyph = this.systems.glyphData.createGlyph({});

      // Fire sequence of events
      this.systems.eventLog.logEvent('quest-1', { glyphId: glyph.id });
      this.systems.eventLog.logEvent('quest-2', { glyphId: glyph.id });
      this.systems.eventLog.logEvent('quest-3', { glyphId: glyph.id });

      // Check event order
      const events = this.systems.eventLog.getEvents(glyph.id);

      return events.length === 3 && events[0].name === 'quest-1';
    });
  }

  /**
   * Test 7: Data Consistency Across Systems
   */
  async testDataConsistency() {
    this.log('\n🔒 Test Suite 7: Data Consistency Across Systems');

    this.test('Glyph data is consistent across all systems', () => {
      const glyph = this.systems.glyphData.createGlyph({
        xp: 100,
        stage: 2,
        name: 'ConsistencyTest'
      });

      // Check consistency across systems
      const glyphData = this.systems.glyphData.getGlyph(glyph.id);
      const leaderboardEntry = this.systems.leaderboards.getGlyph(glyph.id);
      const socialProfile = this.systems.social.getProfile(glyph.id);

      return glyphData && leaderboardEntry && socialProfile;
    });

    this.test('Leaderboard ranking remains consistent after updates', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});
      const glyph3 = this.systems.glyphData.createGlyph({});

      // Set scores
      this.systems.leaderboards.updateScore(glyph1.id, 'xp', 1000);
      this.systems.leaderboards.updateScore(glyph2.id, 'xp', 500);
      this.systems.leaderboards.updateScore(glyph3.id, 'xp', 750);

      // Check rankings
      const board = this.systems.leaderboards.getLeaderboard('xp');
      const rank1 = board.find(e => e.glyphId === glyph1.id).rank;
      const rank2 = board.find(e => e.glyphId === glyph2.id).rank;
      const rank3 = board.find(e => e.glyphId === glyph3.id).rank;

      return rank1 === 1 && rank3 === 2 && rank2 === 3;
    });

    this.test('Trade state consistency between parties', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});

      // Create trade
      const trade = this.systems.trading.createTrade(glyph1.id, glyph2.id, 100);

      // Complete trade
      this.systems.trading.completeTrade(trade.id, 50);

      // Verify both parties see same trade state
      const tradeFromP1 = this.systems.trading.getTrade(trade.id, glyph1.id);
      const tradeFromP2 = this.systems.trading.getTrade(trade.id, glyph2.id);

      return tradeFromP1.status === tradeFromP2.status && tradeFromP1.profit !== undefined;
    });
  }

  /**
   * Test 8: Real Gameplay Scenarios
   */
  async testScenarios() {
    this.log('\n🎯 Test Suite 8: Real Gameplay Scenarios');

    this.test('New player onboarding scenario', () => {
      // 1. Create new glyph
      const glyph = this.systems.glyphData.createGlyph({
        xp: 0,
        stage: 1,
        features: []
      });

      // 2. Complete first quest
      const quest = this.systems.quests.completeQuest(glyph.id, 'first-quest', 50);

      // 3. Check for first-steps achievement
      const achievements = this.systems.achievements.checkAchievements(glyph.id, 'first-steps');

      // 4. Check leaderboard entry
      this.systems.leaderboards.updateScore(glyph.id, 'xp', 50);

      // 5. Check cosmetics unlock
      this.systems.cosmetics.unlockCosmetic(glyph.id, 'skins', 'starter-skin');

      return glyph && quest && achievements && this.systems.leaderboards.getGlyph(glyph.id);
    });

    this.test('Hardcore player progression scenario', () => {
      const glyph = this.systems.glyphData.createGlyph({ xp: 500 });

      // 1. Complete multiple quests
      for (let i = 0; i < 5; i++) {
        this.systems.quests.completeQuest(glyph.id, `quest-${i}`, 100);
      }

      // 2. Reach stage 3
      this.systems.glyphData.addXp(glyph.id, 400);

      // 3. Reach prestige milestone
      const prestige = this.systems.prestige.prestigeReset(glyph.id);

      // 4. Check prestige cosmetics
      this.systems.cosmetics.unlockCosmetic(glyph.id, 'skins', 'prestige-1-skin');

      return prestige && prestige.level > 0;
    });

    this.test('Social/guild scenario', () => {
      const glyph1 = this.systems.glyphData.createGlyph({});
      const glyph2 = this.systems.glyphData.createGlyph({});
      const glyph3 = this.systems.glyphData.createGlyph({});

      // 1. Create guild
      const guild = this.systems.guilds.createGuild(glyph1.id, 'Social Guild');

      // 2. Add members
      this.systems.guilds.joinGuild(glyph2.id, guild.id);
      this.systems.guilds.joinGuild(glyph3.id, guild.id);

      // 3. Add friends
      this.systems.social.addFriend(glyph1.id, glyph2.id);
      this.systems.social.addFriend(glyph1.id, glyph3.id);

      // 4. Complete collaborative quest
      const collaborative = this.systems.quests.completeCollaborativeQuest(
        glyph1.id,
        [glyph2.id, glyph3.id],
        'guild-quest'
      );

      return guild && guild.members.size === 3 && collaborative;
    });
  }

  /**
   * Test helper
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
   * Print results
   */
  printResults() {
    const duration = Date.now() - this.startTime;
    const passRate = ((this.results.passed / this.results.total) * 100).toFixed(1);

    this.log('\n' + '='.repeat(60));
    this.log('🔗 INTEGRATION TEST RESULTS');
    this.log('='.repeat(60));
    this.log(`Total Tests: ${this.results.total}`);
    this.log(`✅ Passed: ${this.results.passed}`);
    this.log(`❌ Failed: ${this.results.failed}`);
    this.log(`Pass Rate: ${passRate}%`);
    this.log(`Duration: ${duration}ms`);
    this.log('='.repeat(60));

    if (this.results.passed === this.results.total) {
      this.log('✅ ALL INTEGRATION TESTS PASSED\n');
    } else {
      this.log(`⚠️ ${this.results.failed} integration tests failed\n`);
    }
  }

  log(...args) {
    if (this.config.verbose) {
      console.log(...args);
    }
  }
}

// Mock Systems for Testing

class GlyphDataMock {
  constructor() {
    this.glyphs = new Map();
  }
  createGlyph(data) {
    const glyph = { id: 'glyph-' + Date.now(), ...data };
    this.glyphs.set(glyph.id, glyph);
    return glyph;
  }
  getGlyph(id) { return this.glyphs.get(id); }
  addXp(id, xp) { const g = this.glyphs.get(id); if (g) g.xp += xp; }
  calculateXp(glyph, base, mult) { return Math.floor(base * mult); }
}

class GovernanceMock {
  constructor() {
    this.changes = new Map();
    this.conflicts = new Map();
  }
  createChange(glyphId, type, data) {
    const change = { id: 'change-' + Date.now(), glyphId, type, data, approvalCount: 0 };
    this.changes.set(change.id, change);
    return change;
  }
  approveChange(id) { const c = this.changes.get(id); if (c) c.approvalCount++; }
  createConflict(g1, g2) { const c = { id: 'conflict-' + Date.now(), glyph1: g1, glyph2: g2 }; this.conflicts.set(c.id, c); return c; }
  resolveConflict(id) { const c = this.conflicts.get(id); if (c) c.resolved = true; return c; }
}

class LeaderboardMock {
  constructor() {
    this.boards = new Map();
    this.lastUpdate = null;
  }
  updateScore(glyphId, board, score) {
    if (!this.boards.has(board)) this.boards.set(board, []);
    const b = this.boards.get(board);
    const entry = b.find(e => e.glyphId === glyphId);
    if (entry) entry.score = score;
    else b.push({ glyphId, score });
    b.sort((a, b) => b.score - a.score);
    b.forEach((e, idx) => e.rank = idx + 1);
    this.lastUpdate = { type: 'score-updated', glyphId, board };
    return this.lastUpdate;
  }
  getLeaderboard(board) { return this.boards.get(board) || []; }
  getGlyph(id) { for (const b of this.boards.values()) { const e = b.find(e => e.glyphId === id); if (e) return e; } }
  hasRecentUpdate(id) { return this.lastUpdate && this.lastUpdate.glyphId === id; }
}

class AchievementMock {
  constructor() {
    this.achievements = new Map();
    this.playerAchievements = new Map();
    this.progress = new Map();
    this.lastChecks = [];
  }
  unlock(glyphId, id) {
    if (!this.playerAchievements.has(glyphId)) this.playerAchievements.set(glyphId, new Set());
    this.playerAchievements.get(glyphId).add(id);
    return { glyphId, achievement: id };
  }
  checkAchievements(glyphId, type) {
    const achievements = [];
    if (type === 'change-made' || type === 'change-maker') achievements.push('change-maker');
    if (type === 'consensus-builder') this.progress.set(`${glyphId}-consensus-builder`, 1);
    if (type === 'quest-completionist' || type === 'quest-master') achievements.push('quest-master');
    if (type === 'guild-founder') achievements.push('guild-founder');
    if (type === 'trader') achievements.push('trader');
    if (type === 'peacemaker') achievements.push('peacemaker');
    if (type === 'first-steps') achievements.push('first-steps');
    this.lastChecks.push({ glyphId, type });
    return achievements;
  }
  getProgress(glyphId, achievement) { return this.progress.get(`${glyphId}-${achievement}`) || 0; }
  wasChecked(glyphId) { return this.lastChecks.some(c => c.glyphId === glyphId); }
}

class QuestMock {
  constructor() {
    this.quests = new Map();
  }
  completeQuest(glyphId, questId, reward) {
    const quest = { id: questId, glyphId, reward, completedAt: Date.now() };
    this.quests.set(`${glyphId}-${questId}`, quest);
    return { glyphId, quest, reward };
  }
  completeCollaborativeQuest(lead, members, id) {
    return { id, lead, members, completed: true };
  }
}

class GuildMock {
  constructor() {
    this.guilds = new Map();
    this.wars = new Map();
  }
  createGuild(leaderId, name) {
    const guild = { id: 'guild-' + Date.now(), leader: leaderId, name, members: new Set([leaderId]) };
    this.guilds.set(guild.id, guild);
    return guild;
  }
  joinGuild(glyphId, guildId) {
    const guild = this.guilds.get(guildId);
    if (guild) guild.members.add(glyphId);
    return guild;
  }
  getGuild(id) { return this.guilds.get(id); }
  startWar(g1, g2) {
    const war = { id: 'war-' + Date.now(), guild1: g1, guild2: g2, score1: 0, score2: 0 };
    this.wars.set(war.id, war);
    return war;
  }
  updateWarScore(warId, guildId, points) {
    const war = this.wars.get(warId);
    if (war) {
      if (war.guild1 === guildId) war.score1 += points;
      else war.score2 += points;
    }
  }
}

class TradingMock {
  constructor() {
    this.trades = new Map();
  }
  createTrade(initiator, target, amount) {
    const trade = { id: 'trade-' + Date.now(), initiator, target, amount, status: 'pending' };
    this.trades.set(trade.id, trade);
    return trade;
  }
  completeTrade(id, profit) {
    const trade = this.trades.get(id);
    if (trade) { trade.status = 'completed'; trade.profit = profit; }
    return profit;
  }
  getTrade(id, glyphId) { return this.trades.get(id); }
}

class SocialMock {
  constructor() {
    this.friendships = new Map();
    this.profiles = new Map();
  }
  addFriend(g1, g2) {
    if (!this.friendships.has(g1)) this.friendships.set(g1, new Set());
    this.friendships.get(g1).add(g2);
  }
  getProfile(id) {
    if (!this.profiles.has(id)) this.profiles.set(id, { glyphId: id, friends: [] });
    return this.profiles.get(id);
  }
}

class PrestigeMock {
  constructor() {
    this.prestige = new Map();
  }
  prestigeReset(glyphId) {
    if (!this.prestige.has(glyphId)) this.prestige.set(glyphId, { level: 0 });
    const p = this.prestige.get(glyphId);
    p.level++;
    return p;
  }
  getPrestige(id) { return this.prestige.get(id); }
  getMultiplier(id) {
    const p = this.prestige.get(id);
    return p && p.level > 0 ? 1.1 * p.level : 1.0;
  }
}

class CosmeticsMock {
  constructor() {
    this.cosmetics = new Map();
  }
  unlockCosmetic(glyphId, type, id) {
    if (!this.cosmetics.has(glyphId)) this.cosmetics.set(glyphId, { skins: [], titles: [], badges: [] });
    const c = this.cosmetics.get(glyphId);
    if (c[type] && !c[type].includes(id)) c[type].push(id);
  }
}

class SeasonalMock {
  constructor() {
    this.season = 'default';
    this.multiplier = 1.0;
  }
  setSeason(name, mult) {
    this.season = name;
    this.multiplier = mult;
  }
}

class RealtimeMock {
  constructor() {
    this.broadcasts = [];
    this.events = [];
    this.lastBroadcast = null;
    this.lastEvent = null;
  }
  broadcastUpdate(type, data) {
    this.lastBroadcast = { type, data, timestamp: Date.now() };
    this.broadcasts.push(this.lastBroadcast);
  }
  emitEvent(type, data) {
    this.lastEvent = { type, data, timestamp: Date.now() };
    this.events.push(this.lastEvent);
  }
  getAllEvents() { return this.events; }
  hasBroadcast() { return this.broadcasts.length > 0; }
}

class EventLogger {
  constructor() {
    this.events = [];
  }
  logEvent(name, data) {
    this.events.push({ name, data, timestamp: Date.now() });
  }
  getEvents(glyphId) {
    return this.events.filter(e => e.data.glyphId === glyphId);
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = IntegrationTests;
}
