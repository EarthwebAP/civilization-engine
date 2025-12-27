/**
 * LEDONOVA Interaction Layer — Phase 1 UI Initialization & Event Handling
 *
 * Connects the interaction layer to UI components
 * Initialize with: InteractionLayerUI.init()
 */

const InteractionLayerUI = (() => {
  let currentQuestModal = null;
  let currentEmbodimentQuest = null;

  // ============================================================
  // INITIALIZATION
  // ============================================================

  function init() {
    console.log('[Interaction UI] Initializing Phase 1 components...');

    // Initialize only if required elements exist
    if (document.getElementById('daily-draw-btn')) {
      initDailyDraw();
    }

    if (document.getElementById('quest-modal')) {
      initQuestModals();
    }

    if (document.getElementById('resonance-tab')) {
      initResonanceTab();
    }

    // Set up glyph detail panel extensions
    setupGlyphDetailExtensions();

    console.log('[Interaction UI] Phase 1 UI ready');
  }

  // ============================================================
  // DAILY GLYPH DRAW
  // ============================================================

  function initDailyDraw() {
    const btn = document.getElementById('daily-draw-btn');
    const container = document.getElementById('daily-draw-container');

    if (!btn || !container) return;

    btn.addEventListener('click', () => {
      const todaysGlyph = InteractionLayer.getTodaysGlyph();

      if (todaysGlyph) {
        // Already drawn today, show it
        displayDailyGlyph(todaysGlyph);
      } else {
        // Pick a new glyph
        const picked = InteractionLayer.pickDailyGlyph();
        if (picked) {
          displayDailyGlyph(picked);
          InteractionLayer.markDailyGlyphSeen();
          showToast('✨ Your companion glyph for today has been drawn.');
        } else {
          showToast('No glyphs available. Please load glyph data first.');
        }
      }
    });

    // Auto-show if glyph was already drawn today
    const todaysGlyph = InteractionLayer.getTodaysGlyph();
    if (todaysGlyph) {
      displayDailyGlyph(todaysGlyph);
    }

    // Show the container
    container.style.display = 'block';
  }

  function displayDailyGlyph(glyphId) {
    const glyph = window.GLYPHS_DATA?.[glyphId];
    if (!glyph) {
      console.warn('[Daily Draw] Glyph not found:', glyphId);
      return;
    }

    // Hide button, show display
    const btn = document.getElementById('daily-draw-btn');
    const display = document.getElementById('daily-glyph-display');

    btn.style.display = 'none';
    display.style.display = 'block';

    // Fill in glyph details
    document.getElementById('daily-glyph-name').textContent = glyph.name;

    const categoryBadge = document.getElementById('daily-glyph-category');
    categoryBadge.textContent = glyph.category;
    categoryBadge.style.background = getCategoryColor(glyph.category, 0.2);
    categoryBadge.style.borderColor = getCategoryColor(glyph.category, 0.5);
    categoryBadge.style.color = getCategoryColor(glyph.category, 1);

    document.getElementById('daily-glyph-meaning').textContent =
      glyph.meaning || glyph.description || 'A powerful glyph in your field.';

    // Get first quest
    const quests = InteractionLayer.getGlyphQuests(glyphId);
    if (quests.length > 0) {
      const quest = quests[0];
      document.getElementById('daily-quest-title').textContent = quest.title;
      document.getElementById('daily-quest-desc').textContent = quest.description;

      const openBtn = document.getElementById('daily-open-btn');
      openBtn.addEventListener('click', () => {
        openGlyphInAtlas(glyphId);
      });
    } else {
      document.querySelector('.daily-quest').style.display = 'none';
    }

    // Mark as viewed
    InteractionLayer.updateAffinity('view', glyphId);
  }

  // ============================================================
  // QUEST MODALS
  // ============================================================

  function initQuestModals() {
    const questModal = document.getElementById('quest-modal');
    const embodimentModal = document.getElementById('embodiment-modal');

    // Quest modal close
    document.getElementById('quest-modal-close')?.addEventListener('click', () => {
      questModal.style.display = 'none';
    });

    document.getElementById('quest-modal-cancel')?.addEventListener('click', () => {
      questModal.style.display = 'none';
    });

    // Quest modal complete
    document.getElementById('quest-modal-complete')?.addEventListener('click', () => {
      if (!currentQuestModal) return;

      questModal.style.display = 'none';
      const reflection = document.getElementById('quest-reflection-input').value.trim();

      // Show embodiment modal
      showEmbodimentPrompt(currentQuestModal, reflection);
    });

    // Embodiment modal
    document.getElementById('embodiment-cancel')?.addEventListener('click', () => {
      embodimentModal.style.display = 'none';
      currentEmbodimentQuest = null;
    });

    document.getElementById('embodiment-submit')?.addEventListener('click', () => {
      if (!currentEmbodimentQuest) return;

      const embodiedBtns = document.querySelectorAll('.embodiment-btn');
      let selectedValue = 'no';
      embodiedBtns.forEach(btn => {
        if (btn.classList.contains('active')) {
          selectedValue = btn.getAttribute('data-value');
        }
      });

      const reflection = document.getElementById('embodiment-reflection-input').value.trim();

      // Complete the quest
      const questId = currentEmbodimentQuest.id;
      InteractionLayer.completeQuest(questId, selectedValue, reflection);

      embodimentModal.style.display = 'none';
      currentEmbodimentQuest = null;

      showToast('Quest completed! ✨');
      document.getElementById('embodiment-reflection-input').value = '';
    });

    // Embodiment button selection
    document.querySelectorAll('.embodiment-btn').forEach(btn => {
      btn.addEventListener('click', function() {
        document.querySelectorAll('.embodiment-btn').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
      });
    });

    // Close modals on backdrop click
    questModal?.addEventListener('click', function(e) {
      if (e.target === this) this.style.display = 'none';
    });

    embodimentModal?.addEventListener('click', function(e) {
      if (e.target === this) this.style.display = 'none';
    });
  }

  function showQuestModal(quest, glyphId) {
    const modal = document.getElementById('quest-modal');
    if (!modal) return;

    currentQuestModal = { id: quest.id, glyphId, ...quest };

    const glyph = window.GLYPHS_DATA?.[glyphId];

    document.getElementById('quest-modal-title').textContent = quest.title;
    document.getElementById('quest-modal-glyph').textContent = glyph?.name || glyphId;
    document.getElementById('quest-modal-description').textContent = quest.description;
    document.getElementById('quest-modal-duration').textContent = quest.estimated_duration;
    document.getElementById('quest-modal-intensity').textContent =
      quest.intensity.charAt(0).toUpperCase() + quest.intensity.slice(1);

    document.getElementById('quest-reflection-input').value = '';
    modal.style.display = 'flex';
  }

  function showEmbodimentPrompt(quest, previousReflection) {
    const modal = document.getElementById('embodiment-modal');
    if (!modal) return;

    currentEmbodimentQuest = quest;

    const glyph = window.GLYPHS_DATA?.[quest.glyphId];
    document.getElementById('embodiment-quest-summary').textContent =
      `"${quest.title}" — ${glyph?.name || quest.glyphId}`;

    document.getElementById('embodiment-reflection-input').value = '';

    // Clear button states
    document.querySelectorAll('.embodiment-btn').forEach(btn => {
      btn.classList.remove('active');
    });

    modal.style.display = 'flex';
  }

  // ============================================================
  // GLYPH DETAIL PANEL EXTENSIONS
  // ============================================================

  function setupGlyphDetailExtensions() {
    // This function should be called when a glyph is selected
    // It will populate quest section when glyph detail panel is shown

    window.addEventListener('glyphSelected', (event) => {
      const glyphId = event.detail?.glyphId;
      if (!glyphId) return;

      // Update quests section
      updateQuestsSection(glyphId);

      // Track view
      InteractionLayer.updateAffinity('view', glyphId);
    });
  }

  function updateQuestsSection(glyphId) {
    const questsSection = document.getElementById('quests-section');
    const questsList = document.getElementById('quests-list');
    const noQuestsMessage = document.getElementById('no-quests-message');

    if (!questsSection || !questsList) return;

    const quests = InteractionLayer.getGlyphQuests(glyphId);

    if (quests.length === 0) {
      questsSection.style.display = 'none';
      return;
    }

    questsSection.style.display = 'block';
    questsList.innerHTML = '';

    const template = document.getElementById('quest-item-template');
    if (!template) return;

    quests.forEach(quest => {
      const clone = template.content.cloneNode(true);

      const completed = InteractionLayer.isQuestCompleted(quest.id);

      clone.querySelector('.quest-title').textContent = quest.title;
      clone.querySelector('.quest-description').textContent = quest.description;
      clone.querySelector('.quest-duration').textContent = `${quest.estimated_duration}`;

      const intensityBadge = clone.querySelector('.quest-intensity');
      intensityBadge.textContent = quest.intensity;
      intensityBadge.style.background = getIntensityColor(quest.intensity, 0.2);
      intensityBadge.style.borderColor = getIntensityColor(quest.intensity, 0.5);
      intensityBadge.style.color = getIntensityColor(quest.intensity, 1);

      const beginBtn = clone.querySelector('.quest-begin-btn');
      beginBtn.textContent = completed ? '✓ Completed' : 'Begin Quest';
      beginBtn.disabled = completed;
      beginBtn.style.opacity = completed ? 0.5 : 1;
      beginBtn.style.cursor = completed ? 'default' : 'pointer';

      if (!completed) {
        beginBtn.addEventListener('click', () => {
          showQuestModal(quest, glyphId);
        });
      }

      questsList.appendChild(clone);
    });

    noQuestsMessage.style.display = 'none';
  }

  // ============================================================
  // RESONANCE TAB
  // ============================================================

  function initResonanceTab() {
    const resonanceTab = document.getElementById('resonance-tab');
    if (!resonanceTab) return;

    // This will be called when user clicks the Resonance tab
    // For now, we can make it render on demand
    window.addEventListener('resonanceTabOpened', () => {
      renderResonanceProfile();
    });

    // Or render immediately if component exists
    renderResonanceProfile();
  }

  function renderResonanceProfile() {
    const profile = InteractionLayer.getAffinityProfile();

    // Render top glyphs
    const topGlyphsList = document.getElementById('top-glyphs-list');
    if (topGlyphsList) {
      topGlyphsList.innerHTML = '';
      profile.top_glyphs.forEach((item, idx) => {
        const glyph = window.GLYPHS_DATA?.[item.id];
        const glyphName = glyph?.name || item.id;

        const div = document.createElement('div');
        div.style.cssText = 'padding: 10px; background: rgba(255,255,255,0.05); border-radius: 6px; display: flex; justify-content: space-between; align-items: center; cursor: pointer; transition: all 0.2s ease;';
        div.innerHTML = `
          <div>
            <strong>${idx + 1}.</strong> ${glyphName}
            <p style="margin: 4px 0 0 0; font-size: 12px; color: rgba(255,255,255,0.5);">${glyph?.category || 'unknown'}</p>
          </div>
          <span style="font-weight: 700; color: rgba(150,100,255,0.8);">${item.score} pts</span>
        `;
        div.addEventListener('click', () => {
          openGlyphInAtlas(item.id);
        });
        div.addEventListener('mouseenter', () => {
          div.style.background = 'rgba(255,255,255,0.1)';
        });
        div.addEventListener('mouseleave', () => {
          div.style.background = 'rgba(255,255,255,0.05)';
        });
        topGlyphsList.appendChild(div);
      });
    }

    // Render category chart
    const categoryChart = document.getElementById('category-chart');
    if (categoryChart) {
      categoryChart.innerHTML = '';
      const maxScore = Math.max(...profile.category_rankings.map(c => c.score), 1);

      profile.category_rankings.forEach(item => {
        const percentage = (item.score / maxScore) * 100;
        const color = getCategoryColor(item.category, 1);

        const div = document.createElement('div');
        div.className = 'category-affinity-bar';
        div.innerHTML = `
          <span class="label">${item.category}</span>
          <div class="bar-container">
            <div class="bar-fill" style="width: ${percentage}%; background: ${color}80;"></div>
          </div>
          <span class="score">${item.score}</span>
        `;
        categoryChart.appendChild(div);
      });
    }

    // Render narrative
    const narrativeP = document.getElementById('resonance-narrative');
    if (narrativeP) {
      narrativeP.textContent = profile.narrative;
    }
  }

  // ============================================================
  // UTILITY FUNCTIONS
  // ============================================================

  function showToast(message) {
    // Create a simple toast if one doesn't exist
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    toast.textContent = message;
    toast.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: rgba(100,200,100,0.2);
      border: 1px solid rgba(100,200,100,0.4);
      border-radius: 6px;
      padding: 15px 20px;
      color: white;
      font-size: 13px;
      z-index: 2000;
      animation: slideUp 0.3s ease;
    `;
    document.body.appendChild(toast);

    setTimeout(() => {
      toast.style.animation = 'slideDown 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  function getCategoryColor(category, alpha) {
    const colors = {
      'Neural': `rgba(66, 135, 245, ${alpha})`, // Blue
      'Energy': `rgba(255, 107, 107, ${alpha})`, // Red
      'Navigation': `rgba(76, 209, 55, ${alpha})`, // Green
      'Communication': `rgba(255, 193, 7, ${alpha})`, // Yellow
      'Propulsion': `rgba(255, 87, 34, ${alpha})`, // Deep Orange
      'Defense': `rgba(156, 39, 176, ${alpha})`, // Purple
      'Life-Support': `rgba(0, 188, 212, ${alpha})`, // Cyan
      'Research': `rgba(103, 58, 183, ${alpha})` // Deep Purple
    };
    return colors[category] || `rgba(150, 100, 255, ${alpha})`;
  }

  function getIntensityColor(intensity, alpha) {
    const colors = {
      'gentle': `rgba(100, 200, 100, ${alpha})`, // Green
      'moderate': `rgba(200, 180, 100, ${alpha})`, // Yellow
      'deep': `rgba(200, 100, 100, ${alpha})` // Red
    };
    return colors[intensity] || `rgba(150, 100, 255, ${alpha})`;
  }

  function openGlyphInAtlas(glyphId) {
    // Dispatch event or call existing Atlas function
    // Example: window.atlasSelectGlyph(glyphId);
    // Or: window.dispatchEvent(new CustomEvent('openGlyph', { detail: { glyphId } }));
    console.log('[Interaction UI] Opening glyph in atlas:', glyphId);

    if (window.atlasSelectGlyph) {
      window.atlasSelectGlyph(glyphId);
    } else if (window.selectGlyph) {
      window.selectGlyph(glyphId);
    } else {
      console.warn('[Interaction UI] Atlas selection function not found');
    }
  }

  // ============================================================
  // PUBLIC API
  // ============================================================

  return {
    init,
    updateQuestsSection,
    renderResonanceProfile,
    showQuestModal,
    showToast,
    openGlyphInAtlas
  };
})();

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    InteractionLayerUI.init();
  });
} else {
  InteractionLayerUI.init();
}

console.log('[Interaction Layer UI] Loaded. Call: window.InteractionLayerUI.init()');
