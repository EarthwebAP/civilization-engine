/**
 * LEDONOVA Story Campaign System v1.0
 * 40-chapter narrative campaign with boss battles and branching choices
 *
 * Features:
 * - 40-chapter narrative across 4 acts
 * - Boss battles at chapters 10, 20, 30, 40
 * - Branching narrative choices
 * - Chapter-specific quests
 * - Exclusive cosmetic rewards
 * - Campaign progression tracking
 * - Seasonal campaign resets
 */

class StoryCampaign {
  constructor(config = {}) {
    this.config = {
      totalChapters: config.totalChapters || 40,
      enableLogging: config.enableLogging !== false,
      ...config
    };

    // Campaign structure
    this.chapters = new Map();
    this.acts = new Map();

    // Player campaign progress
    this.playerProgress = new Map(); // glyphId -> { currentChapter, completedChapters, choices }

    // Boss encounters
    this.bossEncounters = new Map(); // chapterId -> boss definition

    // Campaign rewards
    this.campaignRewards = new Map(); // chapterId -> rewards

    // Narrative choices and branches
    this.narrativeChoices = new Map(); // chapterId -> choice definitions

    // Campaign statistics
    this.campaignStats = new Map();

    // Event handlers
    this.handlers = new Map();

    this.initializeCampaign();
    this.log('Story Campaign initialized');
  }

  /**
   * Initialize 40-chapter campaign
   */
  initializeCampaign() {
    this.defineActs();
    this.defineChapters();
    this.defineBosses();
    this.defineNarrativeChoices();
    this.defineRewards();
  }

  /**
   * Define 4 acts
   */
  defineActs() {
    const acts = [
      {
        number: 1,
        name: 'The Awakening',
        description: 'Glyphs awaken from dormancy and begin to evolve. Ancient forces stir.',
        theme: 'Discovery & Growth',
        chapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
        icon: '🌱',
        color: '#7FBF7F'
      },
      {
        number: 2,
        name: 'The Conflict',
        description: 'Rival factions emerge. Competition turns to conflict. Chaos threatens civilization.',
        theme: 'Strife & Division',
        chapters: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
        icon: '⚔️',
        color: '#FF6347'
      },
      {
        number: 3,
        name: 'The Resolution',
        description: 'Factions must cooperate. A tournament determines the future. New governance emerges.',
        theme: 'Unity & Renewal',
        chapters: [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
        icon: '⚖️',
        color: '#FFD700'
      },
      {
        number: 4,
        name: 'The Ascension',
        description: 'Civilization reaches its peak. An ancient threat returns. The final reckoning.',
        theme: 'Destiny & Immortality',
        chapters: [31, 32, 33, 34, 35, 36, 37, 38, 39, 40],
        icon: '👑',
        color: '#FFD700'
      }
    ];

    acts.forEach(act => {
      this.acts.set(act.number, act);
    });
  }

  /**
   * Define all 40 chapters
   */
  defineChapters() {
    const chapterDefinitions = [
      // ACT 1: The Awakening (1-10)
      { chapterId: 1, actId: 1, title: 'First Light', narrative: 'The first glyph awakens. Consciousness blooms.', questCount: 2, reward: 'awakening-skin' },
      { chapterId: 2, actId: 1, title: 'Spread of Awareness', narrative: 'Others begin to wake. Communication emerges.', questCount: 2, reward: 'explorer-badge' },
      { chapterId: 3, actId: 1, title: 'The First Communities', narrative: 'Glyphs gather. The first bonds form.', questCount: 2, reward: 'community-badge' },
      { chapterId: 4, actId: 1, title: 'Ancient Whispers', narrative: 'Old voices echo from the past. Knowledge awakens.', questCount: 2, reward: 'scholar-badge' },
      { chapterId: 5, actId: 1, title: 'Evolution Begins', narrative: 'Rapid growth and change. Features unlock.', questCount: 2, reward: 'evolution-skin' },
      { chapterId: 6, actId: 1, title: 'The First Exchange', narrative: 'Trading begins. Economics emerge.', questCount: 2, reward: 'merchant-badge' },
      { chapterId: 7, actId: 1, title: 'Growing Pains', narrative: 'Conflicts emerge as civilization grows.', questCount: 2, reward: 'diplomat-badge' },
      { chapterId: 8, actId: 1, title: 'The Great Gathering', narrative: 'All glyphs convene for the first time.', questCount: 2, reward: 'together-badge' },
      { chapterId: 9, actId: 1, title: 'Shadows on the Horizon', narrative: 'Dark signs appear. Something stirs in the depths.', questCount: 2, reward: 'vigilant-badge' },
      { chapterId: 10, actId: 1, title: 'The First Trial', narrative: '⭐ BOSS BATTLE: Face The Awakener', questCount: 2, reward: 'awakener-skin', isBoss: true },

      // ACT 2: The Conflict (11-20)
      { chapterId: 11, actId: 2, title: 'Factions Rise', narrative: 'Ideological differences crystallize into groups.', questCount: 2, reward: 'faction-badge' },
      { chapterId: 12, actId: 2, title: 'First Accusations', narrative: 'Trust breaks. Blame flies. Unity shatters.', questCount: 2, reward: 'accuser-badge' },
      { chapterId: 13, actId: 2, title: 'The Guild Wars Begin', narrative: 'Organized conflict erupts between guilds.', questCount: 2, reward: 'warlord-skin' },
      { chapterId: 14, actId: 2, title: 'Market Chaos', narrative: 'Economic warfare destabilizes trade.', questCount: 2, reward: 'market-badge' },
      { chapterId: 15, actId: 2, title: 'Integrity Questioned', narrative: 'Values crumble. Corruption spreads.', questCount: 2, reward: 'cynic-badge' },
      { chapterId: 16, actId: 2, title: 'The Prophecy', narrative: 'An ancient text predicts salvation or destruction.', questCount: 2, reward: 'oracle-badge' },
      { chapterId: 17, actId: 2, title: 'Desperate Measures', narrative: 'Factions take extreme action to gain advantage.', questCount: 2, reward: 'desperate-badge' },
      { chapterId: 18, actId: 2, title: 'The Turning Point', narrative: 'One faction nearly achieves total dominance.', questCount: 2, reward: 'conqueror-skin' },
      { chapterId: 19, actId: 2, title: 'Voices for Peace', narrative: 'Moderates call for reconciliation. Will they be heard?', questCount: 2, reward: 'peacemaker-badge' },
      { chapterId: 20, actId: 2, title: 'The Great Schism', narrative: '⭐ BOSS BATTLE: Face The Divider', questCount: 2, reward: 'schism-skin', isBoss: true },

      // ACT 3: The Resolution (21-30)
      { chapterId: 21, actId: 3, title: 'The Path to Negotiation', narrative: 'Exhausted, factions agree to talk.', questCount: 2, reward: 'diplomat-skin' },
      { chapterId: 22, actId: 3, title: 'Searching for Common Ground', narrative: 'What do all glyphs truly want?', questCount: 2, reward: 'bridge-badge' },
      { chapterId: 23, actId: 3, title: 'The Proposal', narrative: 'A new form of governance is suggested.', questCount: 2, reward: 'reformer-badge' },
      { chapterId: 24, actId: 3, title: 'Trials of Faith', narrative: 'Testing the proposed system against sabotage.', questCount: 2, reward: 'resilient-badge' },
      { chapterId: 25, actId: 3, title: 'The Grand Tournament', narrative: 'Competition determines leadership roles fairly.', questCount: 2, reward: 'champion-skin' },
      { chapterId: 26, actId: 3, title: 'Revelations', narrative: 'Hidden truths about the past emerge.', questCount: 2, reward: 'truth-badge' },
      { chapterId: 27, actId: 3, title: 'The New Constitution', narrative: 'Laws written to protect all.', questCount: 2, reward: 'lawmaker-badge' },
      { chapterId: 28, actId: 3, title: 'Rebuilding Trust', narrative: 'Slowly, cooperation grows. Trade resumes. Peace takes hold.', questCount: 2, reward: 'healer-badge' },
      { chapterId: 29, actId: 3, title: 'A New Era Begins', narrative: 'The glyph civilization enters a golden age.', questCount: 2, reward: 'golden-skin' },
      { chapterId: 30, actId: 3, title: 'The Convergence', narrative: '⭐ BOSS BATTLE: Face The Convergence', questCount: 2, reward: 'convergence-skin', isBoss: true },

      // ACT 4: The Ascension (31-40)
      { chapterId: 31, actId: 4, title: 'The Peak of Civilization', narrative: 'Glyphs reach heights never imagined.', questCount: 2, reward: 'ascended-skin' },
      { chapterId: 32, actId: 4, title: 'The Library of All', narrative: 'Knowledge accumulated and preserved for eternity.', questCount: 2, reward: 'keeper-badge' },
      { chapterId: 33, actId: 4, title: 'Monuments to Greatness', narrative: 'Glyphs immortalize their civilization.', questCount: 2, reward: 'architect-badge' },
      { chapterId: 34, actId: 4, title: 'The Veil Tears', narrative: 'Something ancient and powerful awakens nearby.', questCount: 2, reward: 'sentinel-badge' },
      { chapterId: 35, actId: 4, title: 'Whispers of the Old One', narrative: 'An entity older than memory stirs from sleep.', questCount: 2, reward: 'lorekeeper-badge' },
      { chapterId: 36, actId: 4, title: 'The Choice Revealed', narrative: 'Glyphs must decide: hide or face the ancient threat.', questCount: 2, reward: 'decision-badge' },
      { chapterId: 37, actId: 4, title: 'Preparation for War', narrative: 'All glyphs unite to prepare for the final confrontation.', questCount: 2, reward: 'united-skin' },
      { chapterId: 38, actId: 4, title: 'The Vanguard Marches', narrative: 'The strongest glyphs advance toward the source.', questCount: 2, reward: 'vanguard-badge' },
      { chapterId: 39, actId: 4, title: 'The Precipice', narrative: 'On the edge of destiny. Everything hangs in balance.', questCount: 2, reward: 'legendary-badge' },
      { chapterId: 40, actId: 4, title: 'The Chaos Glyph', narrative: '⭐ FINAL BOSS BATTLE: Face The Chaos Glyph. Save or Transform Civilization', questCount: 3, reward: 'chaos-glyph-skin', isBoss: true, isFinal: true }
    ];

    chapterDefinitions.forEach(def => {
      this.chapters.set(def.chapterId, {
        chapterId: def.chapterId,
        actId: def.actId,
        actName: this.acts.get(def.actId).name,
        title: def.title,
        narrative: def.narrative,
        questCount: def.questCount,
        reward: def.reward,
        isBoss: def.isBoss || false,
        isFinal: def.isFinal || false,
        createdAt: Date.now(),
        completionCount: 0
      });
    });
  }

  /**
   * Define boss encounters
   */
  defineBosses() {
    const bosses = [
      {
        chapterId: 10,
        bossName: 'The Awakener',
        description: 'The primordial force that triggered the glyph awakening',
        difficulty: 3,
        requiredLevel: 5,
        healthPool: 1000,
        attacks: ['Surge of Consciousness', 'Tide of Evolution', 'Cascade of Knowledge'],
        reward: { xp: 5000, title: 'Awakening Victor' }
      },
      {
        chapterId: 20,
        bossName: 'The Divider',
        description: 'The force of discord and factional division',
        difficulty: 5,
        requiredLevel: 15,
        healthPool: 2000,
        attacks: ['Fracture Society', 'Sow Discord', 'Shatter Unity'],
        reward: { xp: 10000, title: 'Schism Victor' }
      },
      {
        chapterId: 30,
        bossName: 'The Convergence',
        description: 'The unifying force that brings all together',
        difficulty: 7,
        requiredLevel: 25,
        healthPool: 3000,
        attacks: ['Harmonize All', 'Bind Together', 'Merge Essence'],
        reward: { xp: 15000, title: 'Convergence Victor' }
      },
      {
        chapterId: 40,
        bossName: 'The Chaos Glyph',
        description: 'The ancient primordial entity that predates all known civilization',
        difficulty: 10,
        requiredLevel: 40,
        healthPool: 5000,
        attacks: ['Entropy Wave', 'Reality Tear', 'Absolute Chaos', 'Void Consume'],
        reward: { xp: 50000, title: 'Chaos Conqueror', legendary: true }
      }
    ];

    bosses.forEach(boss => {
      this.bossEncounters.set(boss.chapterId, boss);
    });
  }

  /**
   * Define narrative choices
   */
  defineNarrativeChoices() {
    const choices = [
      {
        chapterId: 9,
        question: 'How should glyphs respond to the dark signs?',
        options: [
          { id: 'investigate', text: 'Investigate the source', consequence: 'aggressive-path' },
          { id: 'prepare', text: 'Prepare defensive measures', consequence: 'defensive-path' },
          { id: 'ignore', text: 'Ignore the warnings', consequence: 'naive-path' }
        ]
      },
      {
        chapterId: 15,
        question: 'Which faction will you support?',
        options: [
          { id: 'trade', text: 'Support trade and commerce', consequence: 'merchant-alliance' },
          { id: 'governance', text: 'Support structure and governance', consequence: 'order-alliance' },
          { id: 'freedom', text: 'Support individual freedom', consequence: 'freedom-alliance' }
        ]
      },
      {
        chapterId: 23,
        question: 'What principles should guide the new governance?',
        options: [
          { id: 'meritocracy', text: 'Merit-based achievement', consequence: 'merit-governance' },
          { id: 'democracy', text: 'Democratic representation', consequence: 'democratic-governance' },
          { id: 'consensus', text: 'Consensus and cooperation', consequence: 'consensus-governance' }
        ]
      },
      {
        chapterId: 36,
        question: 'How will glyphs face the ancient threat?',
        options: [
          { id: 'confront', text: 'Directly confront it', consequence: 'confrontation-ending' },
          { id: 'understand', text: 'Attempt to understand it', consequence: 'understanding-ending' },
          { id: 'transcend', text: 'Transcend the conflict', consequence: 'transcendence-ending' }
        ]
      }
    ];

    choices.forEach(choice => {
      this.narrativeChoices.set(choice.chapterId, choice);
    });
  }

  /**
   * Define chapter rewards
   */
  defineRewards() {
    this.chapters.forEach((chapter, chapterId) => {
      const reward = {
        chapterId,
        xp: (chapterId * 500) + (chapter.isBoss ? 5000 : 0),
        cosmetic: chapter.reward,
        title: chapter.isBoss ? `${chapter.title} Victor` : null,
        progressionReward: chapterId % 10 === 0 ? 'milestone-chest' : null
      };

      this.campaignRewards.set(chapterId, reward);
    });
  }

  /**
   * Initialize player campaign progress
   */
  initializePlayer(glyphId) {
    if (!this.playerProgress.has(glyphId)) {
      this.playerProgress.set(glyphId, {
        glyphId,
        currentChapter: 0,
        completedChapters: new Set(),
        choices: {},
        startedAt: Date.now(),
        lastUpdated: Date.now(),
        bossesDefeated: new Set(),
        campaignComplete: false
      });
    }
  }

  /**
   * Get current chapter
   */
  getCurrentChapter(glyphId) {
    this.initializePlayer(glyphId);
    const progress = this.playerProgress.get(glyphId);

    if (progress.currentChapter === 0) {
      progress.currentChapter = 1;
    }

    return {
      ...this.chapters.get(progress.currentChapter),
      progress: progress.currentChapter,
      totalChapters: this.config.totalChapters
    };
  }

  /**
   * Complete chapter
   */
  completeChapter(glyphId, chapterId) {
    this.initializePlayer(glyphId);
    const progress = this.playerProgress.get(glyphId);

    if (!this.chapters.has(chapterId)) {
      return { success: false, error: 'Chapter not found' };
    }

    if (progress.completedChapters.has(chapterId)) {
      return { success: false, error: 'Chapter already completed' };
    }

    progress.completedChapters.add(chapterId);
    progress.lastUpdated = Date.now();

    const reward = this.campaignRewards.get(chapterId);
    const chapter = this.chapters.get(chapterId);

    if (chapter.isBoss) {
      progress.bossesDefeated.add(chapterId);
    }

    // Move to next chapter
    if (chapterId < this.config.totalChapters) {
      progress.currentChapter = chapterId + 1;
    } else {
      progress.campaignComplete = true;
    }

    this.emit('chapter-completed', {
      glyphId,
      chapterId,
      title: chapter.title,
      reward
    });

    if (progress.campaignComplete) {
      this.emit('campaign-complete', {
        glyphId,
        totalChapters: progress.completedChapters.size,
        finalReward: { legendary: true, xp: 100000 }
      });
    }

    return { success: true, reward, nextChapter: progress.currentChapter };
  }

  /**
   * Make narrative choice
   */
  makeChoice(glyphId, chapterId, choiceId) {
    this.initializePlayer(glyphId);
    const progress = this.playerProgress.get(glyphId);

    const choice = this.narrativeChoices.get(chapterId);
    if (!choice) {
      return { success: false, error: 'No choice available for this chapter' };
    }

    const option = choice.options.find(o => o.id === choiceId);
    if (!option) {
      return { success: false, error: 'Invalid choice' };
    }

    progress.choices[chapterId] = {
      choiceId,
      optionId: choiceId,
      consequence: option.consequence,
      madeAt: Date.now()
    };

    this.emit('choice-made', {
      glyphId,
      chapterId,
      choice: choiceId,
      consequence: option.consequence
    });

    return { success: true, choice };
  }

  /**
   * Get chapter narrative
   */
  getChapterNarrative(chapterId) {
    const chapter = this.chapters.get(chapterId);
    if (!chapter) return null;

    const boss = this.bossEncounters.get(chapterId);
    const choice = this.narrativeChoices.get(chapterId);

    return {
      chapterId,
      act: this.acts.get(chapter.actId),
      chapter,
      boss,
      choice,
      narrative: chapter.narrative
    };
  }

  /**
   * Get campaign progress
   */
  getCampaignProgress(glyphId) {
    this.initializePlayer(glyphId);
    const progress = this.playerProgress.get(glyphId);

    return {
      glyphId,
      currentChapter: progress.currentChapter,
      chaptersCompleted: progress.completedChapters.size,
      totalChapters: this.config.totalChapters,
      progressPercent: (progress.completedChapters.size / this.config.totalChapters * 100).toFixed(1),
      bossesDefeated: progress.bossesDefeated.size,
      campaignComplete: progress.campaignComplete,
      choices: progress.choices
    };
  }

  /**
   * Get all chapters
   */
  getAllChapters() {
    return Array.from(this.chapters.values());
  }

  /**
   * Get campaign statistics
   */
  getStats() {
    let totalCompletions = 0;
    let totalPlayers = 0;
    let averageProgress = 0;

    this.playerProgress.forEach(progress => {
      totalPlayers++;
      totalCompletions += progress.completedChapters.size;
      averageProgress += progress.currentChapter;
    });

    return {
      totalPlayers,
      averageProgress: (averageProgress / totalPlayers).toFixed(1),
      totalChaptersCompleted: totalCompletions,
      campaignsFinished: Array.from(this.playerProgress.values()).filter(p => p.campaignComplete).length,
      acts: this.acts.size,
      chapters: this.chapters.size,
      bosses: this.bossEncounters.size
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
      console.log('[Story Campaign]', ...args);
    }
  }
}

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StoryCampaign;
}
