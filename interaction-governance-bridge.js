/**
 * LEDONOVA Interaction-Governance Bridge — Phase 5 Integration
 *
 * Purpose: Connect Interaction Layer (quests, daily draws, affinity)
 * to Governance Systems (RBAC, change tracking, XP rewards, evolution)
 *
 * Integration Points:
 * 1. Quest Completion → XP Award → Evolution Update
 * 2. Daily Draw → Interaction Event → Affinity Gain
 * 3. Constellation Join → Community Interaction → XP + Evolution
 * 4. Activation Event → Real-time Network Update → Feature Unlock
 */

const InteractionGovernanceBridge = (() => {
  // ============================================================
  // INTEGRATION STATE
  // ============================================================

  let governanceAPI = null;
  let evolutionMonitor = null;
  let glyphStorageMap = null;
  let currentUser = null;

  /**
   * Initialize the bridge with references to governance systems
   */
  function initialize(api, evolution, storageMap, user) {
    governanceAPI = api;
    evolutionMonitor = evolution;
    glyphStorageMap = storageMap;
    currentUser = user;

    console.log('[Bridge] Interaction-Governance bridge initialized');
    return {
      success: true,
      message: 'Bridge initialized successfully'
    };
  }

  // ============================================================
  // QUEST COMPLETION → XP AWARD
  // ============================================================

  /**
   * Award XP when a quest is completed
   */
  function onQuestComplete(glyphId, questDifficulty = 'medium') {
    if (!governanceAPI || !evolutionMonitor) {
      console.error('[Bridge] Governance systems not initialized');
      return { success: false, error: 'Bridge not initialized' };
    }

    if (!glyphStorageMap.has(glyphId)) {
      console.warn('[Bridge] Glyph not found in storage:', glyphId);
      return { success: false, error: 'Glyph not found' };
    }

    try {
      const glyphStorage = glyphStorageMap.get(glyphId);
      const glyph = {
        id: glyphId,
        storage: glyphStorage
      };

      // Determine XP multiplier based on difficulty
      const difficultyMultipliers = {
        'easy': 0.7,
        'medium': 1.0,
        'hard': 1.5,
        'legendary': 2.0
      };
      const multiplier = difficultyMultipliers[questDifficulty] || 1.0;

      // Award XP for quest completion (base 2 XP × difficulty multiplier)
      const xpReward = Math.round(2 * multiplier);

      // Create governance change record
      const change = {
        type: 'quest_completed',
        timestamp: new Date().toISOString(),
        actor: currentUser?.userId || 'system',
        details: `Quest completed (difficulty: ${questDifficulty})`,
        xpReward: xpReward
      };

      // Apply change through governance
      const changeResult = GOVERNANCE_ENGINE.applyChange(glyph, change);
      if (!changeResult.success) {
        console.error('[Bridge] Change application failed:', changeResult.error);
        return changeResult;
      }

      // Update glyph storage with result
      glyphStorage.changeLog = changeResult.updated.changeLog || [];

      // Award XP through evolution monitor
      const xpResult = EVOLUTION_MONITOR.applyXPGain(glyph, {
        source: 'quest-completion',
        amount: xpReward,
        metadata: { difficulty: questDifficulty }
      });

      console.log(`[Bridge] Quest complete → +${xpReward} XP for glyph ${glyphId}`, xpResult);

      return {
        success: true,
        glyphId: glyphId,
        xpAwarded: xpReward,
        stageUp: xpResult.stageUp || false,
        newStage: xpResult.newStage
      };
    } catch (e) {
      console.error('[Bridge] Error processing quest completion:', e);
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  // DAILY DRAW → INTERACTION EVENT
  // ============================================================

  /**
   * Award XP when daily draw is claimed
   */
  function onDailyDrawClaimed(glyphId) {
    if (!governanceAPI || !evolutionMonitor) {
      console.error('[Bridge] Governance systems not initialized');
      return { success: false, error: 'Bridge not initialized' };
    }

    if (!glyphStorageMap.has(glyphId)) {
      console.warn('[Bridge] Glyph not found in storage:', glyphId);
      return { success: false, error: 'Glyph not found' };
    }

    try {
      const glyphStorage = glyphStorageMap.get(glyphId);
      const glyph = {
        id: glyphId,
        storage: glyphStorage
      };

      // Create change record for daily interaction
      const change = {
        type: 'interacted',
        timestamp: new Date().toISOString(),
        actor: currentUser?.userId || 'system',
        details: 'Daily draw claimed'
      };

      // Apply change
      const changeResult = GOVERNANCE_ENGINE.applyChange(glyph, change);
      if (!changeResult.success) {
        return changeResult;
      }

      glyphStorage.changeLog = changeResult.updated.changeLog || [];

      // Award 1 XP for daily interaction
      const xpResult = EVOLUTION_MONITOR.applyXPGain(glyph, {
        source: 'daily-interaction',
        amount: 1
      });

      console.log(`[Bridge] Daily draw claimed → +1 XP for glyph ${glyphId}`);

      return {
        success: true,
        glyphId: glyphId,
        xpAwarded: 1,
        stageUp: xpResult.stageUp || false
      };
    } catch (e) {
      console.error('[Bridge] Error processing daily draw:', e);
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  // CONSTELLATION → COMMUNITY INTERACTION
  // ============================================================

  /**
   * Award XP when glyph joins constellation
   */
  function onConstellationJoin(glyphId, constellationSize = 1) {
    if (!governanceAPI || !evolutionMonitor) {
      console.error('[Bridge] Governance systems not initialized');
      return { success: false, error: 'Bridge not initialized' };
    }

    if (!glyphStorageMap.has(glyphId)) {
      console.warn('[Bridge] Glyph not found in storage:', glyphId);
      return { success: false, error: 'Glyph not found' };
    }

    try {
      const glyphStorage = glyphStorageMap.get(glyphId);
      const glyph = {
        id: glyphId,
        storage: glyphStorage
      };

      // Calculate size multiplier (larger constellations give more XP)
      const sizeMultiplier = 1.0 + (Math.min(constellationSize, 10) / 10);

      // Create change record
      const change = {
        type: 'constellation_joined',
        timestamp: new Date().toISOString(),
        actor: currentUser?.userId || 'system',
        details: `Joined constellation (size: ${constellationSize})`
      };

      // Apply change
      const changeResult = GOVERNANCE_ENGINE.applyChange(glyph, change);
      if (!changeResult.success) {
        return changeResult;
      }

      glyphStorage.changeLog = changeResult.updated.changeLog || [];

      // Award 3 XP × size multiplier
      const xpReward = Math.round(3 * sizeMultiplier);
      const xpResult = EVOLUTION_MONITOR.applyXPGain(glyph, {
        source: 'constellation-join',
        amount: xpReward,
        metadata: { constellationSize }
      });

      console.log(`[Bridge] Constellation join → +${xpReward} XP for glyph ${glyphId}`);

      return {
        success: true,
        glyphId: glyphId,
        xpAwarded: xpReward,
        stageUp: xpResult.stageUp || false,
        newStage: xpResult.newStage
      };
    } catch (e) {
      console.error('[Bridge] Error processing constellation join:', e);
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  // ACTIVATION EVENT → REAL-TIME UPDATE
  // ============================================================

  /**
   * Award XP when glyph has activation event
   */
  function onActivationEvent(glyphId, activationMode = 'normal') {
    if (!governanceAPI || !evolutionMonitor) {
      console.error('[Bridge] Governance systems not initialized');
      return { success: false, error: 'Bridge not initialized' };
    }

    if (!glyphStorageMap.has(glyphId)) {
      console.warn('[Bridge] Glyph not found in storage:', glyphId);
      return { success: false, error: 'Glyph not found' };
    }

    try {
      const glyphStorage = glyphStorageMap.get(glyphId);
      const glyph = {
        id: glyphId,
        storage: glyphStorage
      };

      // Mode multipliers for activation
      const modeMultipliers = {
        'normal': 1.0,
        'resonance': 1.5,
        'harmonic': 2.0,
        'transcendent': 3.0
      };
      const multiplier = modeMultipliers[activationMode] || 1.0;

      // Create change record
      const change = {
        type: 'activation_event',
        timestamp: new Date().toISOString(),
        actor: currentUser?.userId || 'system',
        details: `Activation event (mode: ${activationMode})`
      };

      // Apply change
      const changeResult = GOVERNANCE_ENGINE.applyChange(glyph, change);
      if (!changeResult.success) {
        return changeResult;
      }

      glyphStorage.changeLog = changeResult.updated.changeLog || [];

      // Award 0.5 XP × mode multiplier
      const xpReward = Math.max(0.5, 0.5 * multiplier);
      const xpResult = EVOLUTION_MONITOR.applyXPGain(glyph, {
        source: 'activation-event',
        amount: xpReward,
        metadata: { activationMode }
      });

      console.log(`[Bridge] Activation event → +${xpReward.toFixed(1)} XP for glyph ${glyphId}`);

      return {
        success: true,
        glyphId: glyphId,
        xpAwarded: xpReward,
        stageUp: xpResult.stageUp || false,
        newStage: xpResult.newStage
      };
    } catch (e) {
      console.error('[Bridge] Error processing activation event:', e);
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  // AFFINITY TRACKING
  // ============================================================

  /**
   * Update affinity when user interacts with glyph
   */
  function recordAffinity(glyphId, affinityValue = 1) {
    if (!glyphStorageMap.has(glyphId)) {
      console.warn('[Bridge] Glyph not found in storage:', glyphId);
      return { success: false, error: 'Glyph not found' };
    }

    try {
      const glyphStorage = glyphStorageMap.get(glyphId);

      // Initialize affinity if not present
      if (!glyphStorage.affinity) {
        glyphStorage.affinity = 0;
      }

      // Update affinity
      glyphStorage.affinity += affinityValue;

      // Record in change log as metadata
      const change = {
        type: 'interacted',
        timestamp: new Date().toISOString(),
        actor: currentUser?.userId || 'system',
        details: `Affinity update: +${affinityValue}`,
        metadata: { affinity: glyphStorage.affinity }
      };

      glyphStorage.changeLog = glyphStorage.changeLog || [];
      glyphStorage.changeLog.push(change);

      console.log(`[Bridge] Affinity recorded → ${glyphId} affinity: ${glyphStorage.affinity}`);

      return {
        success: true,
        glyphId: glyphId,
        affinity: glyphStorage.affinity
      };
    } catch (e) {
      console.error('[Bridge] Error recording affinity:', e);
      return { success: false, error: e.message };
    }
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  return {
    initialize,
    onQuestComplete,
    onDailyDrawClaimed,
    onConstellationJoin,
    onActivationEvent,
    recordAffinity,

    // Helper: get bridge status
    getStatus: () => ({
      initialized: !!governanceAPI && !!evolutionMonitor,
      user: currentUser?.userId || null,
      glyphsTracked: glyphStorageMap?.size || 0
    })
  };
})();

// Export for use in browsers and Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InteractionGovernanceBridge };
}

if (typeof window !== 'undefined') {
  window.InteractionGovernanceBridge = InteractionGovernanceBridge;
}
