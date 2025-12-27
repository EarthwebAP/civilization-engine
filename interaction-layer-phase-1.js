/**
 * LEDONOVA Interaction Layer — Phase 1 Implementation
 *
 * Systems:
 * 1. Glyph Quests (symbolic micro-rituals)
 * 2. Daily Glyph Draw (ritualized randomizer)
 * 3. Affinity Tracking (semantic personality)
 *
 * State: localStorage under 'LEDONOVA_USER_STATE'
 * No dependencies: vanilla JS only
 */

// ============================================================
// STATE MANAGEMENT
// ============================================================

const InteractionLayer = (() => {
  const STORAGE_KEY = 'LEDONOVA_USER_STATE';

  // Default state structure
  const DEFAULT_STATE = {
    affinity_by_glyph: {},
    affinity_by_category: {},
    total_interactions: 0,
    quests_completed: {},
    daily_draw: {
      glyph_id: null,
      date: null,
      drawn_at: null,
      seen: false
    },
    glyph_stats: {},
    version: 1
  };

  // ============================================================
  // Core State Functions
  // ============================================================

  function getUserState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : structuredClone(DEFAULT_STATE);
    } catch (e) {
      console.warn('[Interaction] Could not load user state:', e.message);
      return structuredClone(DEFAULT_STATE);
    }
  }

  function saveUserState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      console.log('[Interaction] State saved');
      return true;
    } catch (e) {
      console.error('[Interaction] Could not save state:', e.message);
      return false;
    }
  }

  function updateUserState(updates) {
    const state = getUserState();
    const updated = { ...state, ...updates };
    saveUserState(updated);
    return updated;
  }

  // ============================================================
  // SYSTEM 1: GLYPH QUESTS
  // ============================================================

  /**
   * Get all quests for a glyph
   * (Assumes quests are in glyph data model)
   */
  function getGlyphQuests(glyphId) {
    const glyph = window.GLYPHS_DATA?.[glyphId];
    return glyph?.quests || [];
  }

  /**
   * Mark a quest as complete
   */
  function completeQuest(questId, embodied = 'yes', reflection = '') {
    const state = getUserState();

    // Get the glyph ID from quest (assumes quest has glyphId property)
    // For now, we'll extract from questId pattern: "G001_quest_1"
    const glyphIdMatch = questId.match(/^(G\d+)/);
    const glyphId = glyphIdMatch ? glyphIdMatch[1] : null;

    if (!glyphId) {
      console.warn('[Interaction] Could not extract glyph ID from quest:', questId);
      return false;
    }

    // Record quest completion
    state.quests_completed[questId] = {
      completed_at: new Date().toISOString(),
      embodied: embodied,
      reflection: reflection || null
    };

    // Update affinity
    const basePoints = 5;
    const embodimentMultiplier = {
      'yes': 1.0,
      'partial': 0.6,
      'no': 0.3
    }[embodied] || 0.3;

    const points = Math.round(basePoints * embodimentMultiplier);
    state.affinity_by_glyph[glyphId] = (state.affinity_by_glyph[glyphId] || 0) + points;

    // Update category affinity
    const glyph = window.GLYPHS_DATA?.[glyphId];
    if (glyph?.category) {
      state.affinity_by_category[glyph.category] =
        (state.affinity_by_category[glyph.category] || 0) + points;
    }

    // Update glyph stats
    state.glyph_stats[glyphId] = state.glyph_stats[glyphId] || {};
    state.glyph_stats[glyphId].quests_completed =
      (state.glyph_stats[glyphId].quests_completed || 0) + 1;
    state.glyph_stats[glyphId].last_quest_date = new Date().toISOString();

    state.total_interactions += 1;

    saveUserState(state);
    console.log(`[Interaction] Quest completed: ${questId}, affinity +${points}`);

    return true;
  }

  /**
   * Check if a quest has been completed
   */
  function isQuestCompleted(questId) {
    const state = getUserState();
    return questId in state.quests_completed;
  }

  /**
   * Get completion stats for a quest
   */
  function getQuestCompletion(questId) {
    const state = getUserState();
    return state.quests_completed[questId] || null;
  }

  // ============================================================
  // SYSTEM 2: DAILY GLYPH DRAW
  // ============================================================

  /**
   * Pick today's glyph (weighted toward rarely-visited)
   */
  function pickDailyGlyph(glyphList = null) {
    const state = getUserState();
    const today = new Date().toDateString();

    // Return same glyph if already drawn today
    if (state.daily_draw.date === today && state.daily_draw.glyph_id) {
      console.log('[Daily Draw] Already drawn for today:', state.daily_draw.glyph_id);
      return state.daily_draw.glyph_id;
    }

    // Get all glyphs (from passed list or assume window.GLYPHS_DATA)
    const allGlyphs = glyphList || Object.keys(window.GLYPHS_DATA || {});

    if (allGlyphs.length === 0) {
      console.warn('[Daily Draw] No glyphs available');
      return null;
    }

    // Weighted randomization: favor less-visited glyphs
    const visited = state.affinity_by_glyph || {};
    const weights = allGlyphs.map(id => {
      const affinity = visited[id] || 0;
      // Inverse weighting: lower affinity = higher probability
      return Math.max(1, 100 - affinity * 2);
    });

    const picked = randomWeightedPick(allGlyphs, weights);

    // Save today's draw
    state.daily_draw = {
      glyph_id: picked,
      date: today,
      drawn_at: new Date().toISOString(),
      seen: false
    };

    saveUserState(state);
    console.log('[Daily Draw] New daily glyph:', picked);

    return picked;
  }

  /**
   * Get today's glyph (or null if not yet drawn)
   */
  function getTodaysGlyph() {
    const state = getUserState();
    const today = new Date().toDateString();

    if (state.daily_draw.date === today) {
      return state.daily_draw.glyph_id;
    }
    return null;
  }

  /**
   * Mark today's glyph as "seen"
   */
  function markDailyGlyphSeen() {
    const state = getUserState();
    state.daily_draw.seen = true;
    saveUserState(state);
  }

  /**
   * Get daily draw state
   */
  function getDailyDrawState() {
    const state = getUserState();
    return state.daily_draw;
  }

  // ============================================================
  // SYSTEM 3: AFFINITY TRACKING
  // ============================================================

  /**
   * Generic affinity update
   * Actions: 'view', 'quest_complete', 'constellation_add', 'note_write', 'viewer_select'
   */
  function updateAffinity(action, glyphId, metadata = {}) {
    const actionScores = {
      'view': 1,
      'quest_complete': 5,
      'constellation_add': 3,
      'note_write': 4,
      'viewer_select': 2,
      'embodied': 2
    };

    const points = actionScores[action] || 1;
    const state = getUserState();

    // Update glyph affinity
    state.affinity_by_glyph[glyphId] =
      (state.affinity_by_glyph[glyphId] || 0) + points;

    // Update category affinity
    const glyph = window.GLYPHS_DATA?.[glyphId];
    if (glyph?.category) {
      state.affinity_by_category[glyph.category] =
        (state.affinity_by_category[glyph.category] || 0) + points;
    }

    state.total_interactions += 1;
    saveUserState(state);

    console.log(`[Affinity] ${action} on ${glyphId}: +${points} points`);
    return state;
  }

  /**
   * Get affinity score for a glyph
   */
  function getGlyphAffinity(glyphId) {
    const state = getUserState();
    return state.affinity_by_glyph[glyphId] || 0;
  }

  /**
   * Get top N glyphs by affinity
   */
  function getTopGlyphs(count = 5) {
    const state = getUserState();
    return Object.entries(state.affinity_by_glyph)
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([id, score]) => ({ id, score }));
  }

  /**
   * Get category affinity rankings
   */
  function getCategoryAffinities() {
    const state = getUserState();
    return Object.entries(state.affinity_by_category)
      .sort((a, b) => b[1] - a[1])
      .map(([category, score]) => ({ category, score }));
  }

  /**
   * Generate narrative about current resonance
   */
  function generateAffinityNarrative() {
    const categoryAffinities = getCategoryAffinities();

    if (categoryAffinities.length === 0) {
      return "Your resonance field is empty. Begin by exploring glyphs.";
    }

    const [dominant, secondary, ...rest] = categoryAffinities;
    const dominantName = dominant.category;
    const secondaryName = secondary?.category || 'areas';

    if (secondary) {
      const topThree = categoryAffinities.slice(0, 3).map(c => c.category).join(', ');
      return `You are currently leaning toward ${dominantName} glyphs, with a growing relationship to ${secondaryName}. Your resonance spans ${topThree}.`;
    }

    return `Your resonance is deeply focused on ${dominantName} glyphs. Explore other categories to broaden your field.`;
  }

  /**
   * Get full affinity profile
   */
  function getAffinityProfile() {
    const state = getUserState();
    return {
      by_glyph: state.affinity_by_glyph,
      by_category: state.affinity_by_category,
      total_interactions: state.total_interactions,
      top_glyphs: getTopGlyphs(5),
      category_rankings: getCategoryAffinities(),
      narrative: generateAffinityNarrative()
    };
  }

  // ============================================================
  // UTILITY FUNCTIONS
  // ============================================================

  /**
   * Weighted random pick
   */
  function randomWeightedPick(items, weights) {
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;

    for (let i = 0; i < items.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return items[i];
      }
    }

    return items[items.length - 1];
  }

  /**
   * Reset all user state (dev tool)
   */
  function resetUserState() {
    localStorage.removeItem(STORAGE_KEY);
    console.warn('[Interaction] User state reset');
  }

  /**
   * Get full state (for debugging)
   */
  function debugState() {
    return getUserState();
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  return {
    // State
    getUserState,
    saveUserState,
    updateUserState,
    debugState,
    resetUserState,

    // Quests
    getGlyphQuests,
    completeQuest,
    isQuestCompleted,
    getQuestCompletion,

    // Daily Draw
    pickDailyGlyph,
    getTodaysGlyph,
    markDailyGlyphSeen,
    getDailyDrawState,

    // Affinity
    updateAffinity,
    getGlyphAffinity,
    getTopGlyphs,
    getCategoryAffinities,
    generateAffinityNarrative,
    getAffinityProfile
  };
})();

// ============================================================
// EXPORT FOR USE
// ============================================================

if (typeof module !== 'undefined' && module.exports) {
  module.exports = InteractionLayer;
}

// Register globally for use in HTML
window.InteractionLayer = InteractionLayer;

console.log('[Interaction Layer] Phase 1 loaded. Use: window.InteractionLayer');
