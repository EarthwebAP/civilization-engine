/**
 * LEDONOVA Evolution UI Integration Module — Phase 5
 * Visualizes evolution tracking, XP gains, and stage progression
 *
 * Responsibilities:
 * - XP gain visualization and tracking
 * - Stage progression display
 * - Feature unlock notifications
 * - Evolution milestone celebrations
 * - Progress bars and metrics
 * - Achievement badges
 */

const EVOLUTION_UI = (() => {
  // State tracking
  const state = {
    currentGlyph: null,
    currentXP: 0,
    currentStage: 0,
    xpHistory: [],
    achievements: []
  };

  // DOM element IDs
  const ELEMENTS = {
    xpDisplay: 'glyph-xp-display',
    xpBar: 'glyph-xp-bar',
    stageDisplay: 'glyph-stage-display',
    stageProgress: 'glyph-stage-progress',
    featuresList: 'glyph-features-list',
    xpHistory: 'glyph-xp-history',
    achievements: 'glyph-achievements',
    stageUpModal: 'stage-up-modal',
    milestoneAlert: 'milestone-alert'
  };

  /**
   * Initialize evolution UI with a glyph
   */
  function init(glyph, evolutionMonitor) {
    state.currentGlyph = glyph;
    state.currentXP = glyph.storage.evolution.totalXP || 0;
    state.currentStage = glyph.storage.evolution.currentStage || 0;

    // Get stage info
    const stageInfo = evolutionMonitor.getStageInfo(state.currentStage);

    // Update all displays
    updateXPDisplay();
    updateXPBar();
    updateStageDisplay(stageInfo, evolutionMonitor);
    updateStageProgress(stageInfo, evolutionMonitor);
    updateFeaturesList(glyph, evolutionMonitor);

    console.log(`[Evolution UI] Initialized for ${glyph.id} at stage ${state.currentStage}`);

    return {
      success: true,
      glyph: glyph.id,
      xp: state.currentXP,
      stage: state.currentStage
    };
  }

  /**
   * Update XP display
   */
  function updateXPDisplay() {
    const element = document.getElementById(ELEMENTS.xpDisplay);
    if (!element) return;

    const nextStageXP = state.currentStage < 7 ? Math.pow(2, state.currentStage + 1) : null;

    const html = `
      <div class="xp-display">
        <div class="xp-current">
          <h3>${state.currentXP.toFixed(1)}</h3>
          <p>Experience Points</p>
        </div>
        ${nextStageXP ? `
          <div class="xp-next">
            <p>${Math.ceil(nextStageXP - state.currentXP)} XP to next stage</p>
          </div>
        ` : `
          <div class="xp-max">
            <p>Maximum Evolution Reached!</p>
          </div>
        `}
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update XP progress bar
   */
  function updateXPBar() {
    const element = document.getElementById(ELEMENTS.xpBar);
    if (!element) return;

    const stageXP = Math.pow(2, state.currentStage) - 1;
    const nextStageXP = Math.pow(2, state.currentStage + 1) - 1;
    const xpInStage = state.currentXP - stageXP;
    const xpToNext = nextStageXP - stageXP;
    const progress = Math.max(0, Math.min(100, (xpInStage / xpToNext) * 100));

    const html = `
      <div class="xp-bar">
        <div class="bar-background">
          <div class="bar-fill" style="width: ${progress}%"></div>
          <div class="bar-label">${Math.round(progress)}%</div>
        </div>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update stage display
   */
  function updateStageDisplay(stageInfo, evolutionMonitor) {
    const element = document.getElementById(ELEMENTS.stageDisplay);
    if (!element) return;

    const bonus = evolutionMonitor.getEvolutionBonus(state.currentGlyph);

    const html = `
      <div class="stage-display">
        <div class="stage-badge stage-${state.currentStage}">
          ${state.currentStage}
        </div>
        <div class="stage-info">
          <h3>${stageInfo.name}</h3>
          <p class="description">${getStageDescription(state.currentStage)}</p>
          <div class="bonuses">
            <span class="bonus">Activation ×${bonus.bonuses.activationMultiplier.toFixed(2)}</span>
            <span class="bonus">Persistence ×${bonus.bonuses.persistenceMultiplier.toFixed(2)}</span>
            <span class="bonus">XP ×${bonus.bonuses.xpMultiplier.toFixed(2)}</span>
          </div>
        </div>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Get stage description
   */
  function getStageDescription(stage) {
    const descriptions = {
      0: 'The beginning - newly emerged glyph',
      1: 'Awareness dawns - first stirrings of power',
      2: 'Harmony resonates - connections strengthen',
      3: 'Full activation - power flows freely',
      4: 'Balance achieved - perfect harmony',
      5: 'Form crystallizes - strength solidifies',
      6: 'Transcendent - approaching ultimate power',
      7: 'Transcendence achieved - all possibilities unlocked'
    };
    return descriptions[stage] || 'Unknown stage';
  }

  /**
   * Update stage progress display
   */
  function updateStageProgress(stageInfo, evolutionMonitor) {
    const element = document.getElementById(ELEMENTS.stageProgress);
    if (!element) return;

    const progress = evolutionMonitor.getStageProgress(state.currentXP);

    const html = `
      <div class="stage-progress">
        <div class="progress-info">
          <span>Stage ${state.currentStage}</span>
          <span class="progress-pct">${progress.progressPercent}%</span>
        </div>
        <div class="progress-bar">
          <div class="bar" style="width: ${progress.progressPercent}%"></div>
        </div>
        ${state.currentStage < 7 ? `
          <div class="progress-next">
            <span>${progress.xpToNext} XP to Stage ${state.currentStage + 1}</span>
          </div>
        ` : `
          <div class="progress-max">
            <span>✨ Maximum stage reached!</span>
          </div>
        `}
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Update features list (unlocked and locked)
   */
  function updateFeaturesList(glyph, evolutionMonitor) {
    const element = document.getElementById(ELEMENTS.featuresList);
    if (!element) return;

    const available = evolutionMonitor.getAvailableFeatures(glyph);
    const allFeatures = [
      'basic_view', 'interaction', 'notes',
      'quests', 'constellation_view', 'constellation_create',
      'sharing', 'advanced_metrics', 'timeline_view',
      'editing', 'bulk_operations', 'creation', 'governance'
    ];

    const unlockedHTML = available.map(f => `
      <div class="feature unlocked">
        <span class="icon">✓</span>
        <span class="name">${formatFeatureName(f)}</span>
      </div>
    `).join('');

    const lockedFeatures = allFeatures.filter(f => !available.includes(f));
    const lockedHTML = lockedFeatures.slice(0, 3).map(f => `
      <div class="feature locked">
        <span class="icon">🔒</span>
        <span class="name">${formatFeatureName(f)}</span>
      </div>
    `).join('');

    const html = `
      <div class="features-list">
        <h4>Features</h4>
        <div class="unlocked-features">
          <h5>Unlocked (${available.length})</h5>
          ${unlockedHTML || '<p>No features unlocked yet</p>'}
        </div>
        ${lockedFeatures.length > 0 ? `
          <div class="locked-features">
            <h5>Locked</h5>
            ${lockedHTML}
            ${lockedFeatures.length > 3 ? `<p>+${lockedFeatures.length - 3} more...</p>` : ''}
          </div>
        ` : ''}
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Format feature name for display
   */
  function formatFeatureName(feature) {
    return feature
      .split('_')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }

  /**
   * Award XP and handle progression
   */
  function awardXP(amount, source, evolutionMonitor) {
    const previousXP = state.currentXP;
    const previousStage = state.currentStage;

    state.currentXP += amount;

    // Check for stage up
    const newStage = evolutionMonitor.calculateStage(state.currentXP);
    const stageUp = newStage > previousStage;

    // Update display
    updateXPDisplay();
    updateXPBar();

    if (stageUp) {
      state.currentStage = newStage;
      const stageInfo = evolutionMonitor.getStageInfo(newStage);
      updateStageDisplay(stageInfo, evolutionMonitor);
      updateStageProgress(stageInfo, evolutionMonitor);
      updateFeaturesList(state.currentGlyph, evolutionMonitor);

      // Show stage up celebration
      showStageUpCelebration(previousStage, newStage, stageInfo);
    }

    // Log to history
    state.xpHistory.push({
      timestamp: new Date().toISOString(),
      amount,
      source,
      previousXP,
      newXP: state.currentXP,
      stageUp
    });

    // Show notification
    const msg = stageUp
      ? `🎉 Stage Up! ${amount} XP (${source})`
      : `+${amount} XP (${source})`;
    showXPNotification(msg, amount);

    return {
      success: true,
      xpGained: amount,
      newTotal: state.currentXP,
      stageUp,
      newStage: newStage
    };
  }

  /**
   * Show stage up celebration modal
   */
  function showStageUpCelebration(fromStage, toStage, stageInfo) {
    const modal = document.getElementById(ELEMENTS.stageUpModal);
    if (!modal) return;

    const html = `
      <div class="modal-overlay active">
        <div class="stage-up-celebration">
          <div class="celebration-content">
            <div class="stage-transition">
              <div class="stage-badge stage-${fromStage}">
                <span>${fromStage}</span>
              </div>
              <div class="arrow">→</div>
              <div class="stage-badge stage-${toStage} pulse">
                <span>${toStage}</span>
              </div>
            </div>
            <h2>Stage Up!</h2>
            <h3>${stageInfo.name}</h3>
            <p class="celebration-msg">
              You've reached a new evolutionary milestone!
            </p>
            <div class="rewards">
              <h4>New Abilities Unlocked:</h4>
              <ul id="new-features"></ul>
            </div>
            <button onclick="EVOLUTION_UI.closeCelebration()" class="btn btn-primary">
              Continue
            </button>
          </div>
        </div>
      </div>
    `;

    modal.innerHTML = html;
    modal.style.display = 'flex';

    // Add animation class
    setTimeout(() => {
      modal.classList.add('active');
    }, 10);
  }

  /**
   * Close celebration modal
   */
  function closeCelebration() {
    const modal = document.getElementById(ELEMENTS.stageUpModal);
    if (modal) {
      modal.classList.remove('active');
      setTimeout(() => {
        modal.style.display = 'none';
      }, 300);
    }
  }

  /**
   * Show XP notification
   */
  function showXPNotification(message, amount) {
    const toast = document.createElement('div');
    toast.className = 'toast toast-xp';
    toast.innerHTML = `
      <span class="xp-badge">+${amount}</span>
      <span class="message">${message}</span>
    `;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('show');
    }, 10);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        document.body.removeChild(toast);
      }, 300);
    }, 3000);
  }

  /**
   * Get evolution dashboard data
   */
  function getDashboardData() {
    return {
      glyph: state.currentGlyph.id,
      currentXP: state.currentXP,
      currentStage: state.currentStage,
      xpHistory: state.xpHistory.slice(-10),
      achievements: state.achievements
    };
  }

  /**
   * Update XP history display
   */
  function updateXPHistory() {
    const element = document.getElementById(ELEMENTS.xpHistory);
    if (!element) return;

    const rows = state.xpHistory.slice(-10).reverse().map((entry, idx) => `
      <tr>
        <td class="timestamp">${new Date(entry.timestamp).toLocaleTimeString()}</td>
        <td class="amount ${entry.stageUp ? 'stage-up' : ''}">+${entry.amount}</td>
        <td class="source">${entry.source}</td>
        <td class="total">${entry.newXP.toFixed(1)}</td>
      </tr>
    `).join('');

    const html = `
      <div class="xp-history">
        <h4>XP History</h4>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Gain</th>
              <th>Source</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="4">No XP gains yet</td></tr>'}
          </tbody>
        </table>
      </div>
    `;

    element.innerHTML = html;
  }

  /**
   * Refresh all evolution displays
   */
  function refresh(evolutionMonitor) {
    updateXPDisplay();
    updateXPBar();
    const stageInfo = evolutionMonitor.getStageInfo(state.currentStage);
    updateStageDisplay(stageInfo, evolutionMonitor);
    updateStageProgress(stageInfo, evolutionMonitor);
    updateFeaturesList(state.currentGlyph, evolutionMonitor);
    updateXPHistory();
  }

  return {
    init,
    updateXPDisplay,
    updateXPBar,
    updateStageDisplay,
    updateStageProgress,
    updateFeaturesList,
    awardXP,
    showStageUpCelebration,
    closeCelebration,
    showXPNotification,
    getDashboardData,
    updateXPHistory,
    refresh,
    getState: () => state
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { EVOLUTION_UI };
}

if (typeof window !== 'undefined') {
  window.EVOLUTION_UI = EVOLUTION_UI;
}
