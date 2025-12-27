# LEDONOVA Interaction Layer — Integration Guide

**Status**: Ready for Integration
**Phase**: 1 (Quests, Daily Draw, Affinity Tracking)
**Date**: 2025-12-26

---

## QUICK START

### Files Created
1. **INTERACTION_LAYER_DESIGN.md** — Complete system design (all 7 systems)
2. **interaction-layer-phase-1.js** — Core state management & logic
3. **interaction-layer-ui.js** — UI initialization & event handling
4. **interaction-layer-components.html** — UI component snippets
5. **INTERACTION_LAYER_INTEGRATION_GUIDE.md** — This file

### Installation (3 steps)

#### Step 1: Add JavaScript Files
Add to your existing HTML files (before closing `</body>`):

```html
<!-- Phase 1 Core Logic -->
<script src="interaction-layer-phase-1.js"></script>

<!-- Phase 1 UI Initialization -->
<script src="interaction-layer-ui.js"></script>
```

**Recommended order** (if multiple script files):
```html
<!-- Glyph data must load first -->
<script src="glyph_metrics_600.js"></script>  <!-- or equivalent -->

<!-- Then interaction layer -->
<script src="interaction-layer-phase-1.js"></script>
<script src="interaction-layer-ui.js"></script>

<!-- Then your existing viz code -->
<script src="your_existing_code.js"></script>
```

#### Step 2: Add UI Components to HTML

**For Command Panel (glyph_cp.html):**
- Copy the "Daily Glyph Draw Panel" component
- Paste near the top of the main content area
- Add the "Resonance Tab" component to your tab section

**For Glyph Atlas (glyph_atlas.html):**
- Copy the "Glyph Quests Section" component
- Paste into the glyph detail panel (after metrics)
- Copy quest item template + quest modal

**For Semantic Gravity Viewer (semantic_gravity_viewer.html):**
- Copy the "Embodiment Modal" component
- Paste before closing `</body>`

#### Step 3: Initialize Interaction Layer

Ensure glyph data is loaded BEFORE initializing:

```javascript
// After GLYPHS_DATA is loaded:
document.addEventListener('glyphsDataReady', () => {
  InteractionLayerUI.init();
  console.log('Interaction Layer ready');
});

// OR manually:
window.addEventListener('load', () => {
  if (window.GLYPHS_DATA) {
    InteractionLayerUI.init();
  }
});
```

---

## INTEGRATION POINTS BY FILE

### 1. glyph_cp.html (Command Panel)

#### Add Daily Draw Panel
**Location**: In the main content area, near the top

```html
<!-- After existing content header -->
<div id="main-content">
  <!-- INSERT: interaction-layer-components.html → "COMPONENT 1: DAILY GLYPH DRAW PANEL" -->

  <!-- Existing content follows -->
  <div id="tabs">
    <!-- ... -->
  </div>
</div>
```

#### Add Resonance Tab
**Location**: In your tabs section

```html
<div id="tabs">
  <button class="tab-button" data-tab="glyphs">Glyphs</button>
  <button class="tab-button" data-tab="network">Network</button>

  <!-- NEW: Resonance Tab -->
  <button class="tab-button" data-tab="resonance">Resonance</button>

  <!-- Tab content -->
  <div id="tab-glyphs" class="tab-content"><!-- ... --></div>
  <div id="tab-network" class="tab-content"><!-- ... --></div>

  <!-- NEW: Resonance Tab Content -->
  <!-- INSERT: interaction-layer-components.html → "COMPONENT 5: RESONANCE PROFILE TAB" -->
</div>
```

#### Update Tab Click Handler
**In your JS code:**

```javascript
// Add this to your tab click handler
document.querySelectorAll('.tab-button').forEach(btn => {
  btn.addEventListener('click', function() {
    const tabName = this.dataset.tab;

    if (tabName === 'resonance') {
      // Refresh resonance when opened
      window.dispatchEvent(new CustomEvent('resonanceTabOpened'));
    }
  });
});
```

---

### 2. glyph_atlas.html (Glyph Atlas)

#### Add Quests Section to Glyph Detail Panel
**Location**: In the glyph detail panel (after metrics section)

```html
<!-- In glyph-detail.html or your detail template -->
<div class="glyph-detail-panel">
  <!-- Existing content -->
  <div class="metrics-section">
    <!-- Power, Complexity, Resonance, etc. -->
  </div>

  <!-- NEW: Quests Section -->
  <!-- INSERT: interaction-layer-components.html → "COMPONENT 2: GLYPH QUESTS SECTION" -->

  <!-- NEW: Quest Item Template -->
  <!-- INSERT: interaction-layer-components.html → "Template for individual quest item" -->
</div>
```

#### Add Modals to Page Bottom
**Location**: Before closing `</body>`

```html
  <!-- INSERT: interaction-layer-components.html → "COMPONENT 3: QUEST MODAL" -->

  <!-- INSERT: interaction-layer-components.html → "COMPONENT 4: EMBODIMENT PROMPT" -->

  <!-- Scripts -->
  <script src="interaction-layer-phase-1.js"></script>
  <script src="interaction-layer-ui.js"></script>
</body>
```

#### Emit glyphSelected Event When User Clicks a Glyph
**In your glyph selection handler:**

```javascript
function selectGlyph(glyphId) {
  // Your existing selection code...

  // NEW: Notify interaction layer
  window.dispatchEvent(new CustomEvent('glyphSelected', {
    detail: { glyphId }
  }));

  // Show detail panel, etc.
  displayGlyphDetail(glyphId);
}
```

---

### 3. semantic_gravity_viewer.html (Semantic Gravity Viewer)

#### Add Embodiment Modal
**Location**: Before closing `</body>`

```html
  <!-- INSERT: interaction-layer-components.html → "COMPONENT 4: EMBODIMENT PROMPT" -->

  <script src="interaction-layer-phase-1.js"></script>
  <script src="interaction-layer-ui.js"></script>
</body>
```

---

## ENABLE QUEST TRACKING

### Step 1: Add Quests to Glyph Data

Your existing `GLYPHS_DATA` structure should look like this:

```javascript
window.GLYPHS_DATA = {
  "G001": {
    "id": "G001",
    "name": "Aurix",
    "category": "Neural",
    "description": "...",
    "power": 0.85,
    // ... existing metrics ...

    // NEW: Add quests array
    "quests": [
      {
        "id": "G001_quest_clarity_1",
        "title": "Clarity Pulse",
        "description": "Spend 3 minutes naming the true source of a tension in your life today.",
        "estimated_duration": "3 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G001_quest_clarity_2",
        "title": "Decision Mirror",
        "description": "Name one decision you've been avoiding. Write one sentence about why.",
        "estimated_duration": "5 minutes",
        "intensity": "moderate",
        "type": "action"
      }
    ]
  },
  // ... more glyphs ...
};
```

### Step 2: Generate Quests (Optional Template)

**For initial seeding (10–20 glyphs with quests):**

```python
# Python script to generate quest templates
quests_by_glyph = {
    "G001": {  # Aurix (Neural, clarity)
        "quests": [
            {
                "id": "G001_clarity_1",
                "title": "Clarity Pulse",
                "description": "Spend 3 minutes naming the true source of a tension in your life today.",
                "estimated_duration": "3 minutes",
                "intensity": "gentle"
            },
            {
                "id": "G001_clarity_2",
                "title": "Decision Mirror",
                "description": "Name one decision you've been avoiding.",
                "estimated_duration": "5 minutes",
                "intensity": "moderate"
            }
        ]
    },
    # Add more glyphs...
}
```

---

## TRACK GLYPH STATS

The interaction layer automatically tracks:
- Glyph detail views (`updateAffinity('view', glyphId)`)
- Quest completions
- Constellation additions
- Notes written
- Network selection events
- Real-world embodiments

### How to Trigger Tracking Events

**In your existing code, add these calls:**

#### When viewing a glyph detail:
```javascript
function showGlyphDetail(glyphId) {
  // Your existing code...
  InteractionLayer.updateAffinity('view', glyphId);
}
```

#### When writing a note on a glyph:
```javascript
function saveGlyphNote(glyphId, noteText) {
  // Your existing code...
  InteractionLayer.updateAffinity('note_write', glyphId);
}
```

#### When selecting a glyph in the network viewer:
```javascript
function onNodeClick(nodeData) {
  const glyphId = nodeData.id;
  // Your existing code...
  InteractionLayer.updateAffinity('viewer_select', glyphId);
}
```

---

## EMIT CUSTOM EVENTS

The interaction layer uses standard JS events. You can emit them:

```javascript
// When daily draw button is clicked (already handled by UI init)
// When glyph is selected
window.dispatchEvent(new CustomEvent('glyphSelected', {
  detail: { glyphId: 'G001' }
}));

// When resonance tab is opened
window.dispatchEvent(new CustomEvent('resonanceTabOpened'));
```

---

## DEBUG & TEST

### Check User State
```javascript
// In browser console
InteractionLayer.debugState()

// Get specific data
InteractionLayer.getAffinityProfile()
InteractionLayer.getTopGlyphs(5)
InteractionLayer.getTodaysGlyph()
```

### Clear All Data (Dev Only)
```javascript
InteractionLayer.resetUserState()
localStorage.removeItem('LEDONOVA_USER_STATE')
```

### Test Quest Completion
```javascript
// Manually complete a quest
InteractionLayer.completeQuest('G001_clarity_1', 'yes', 'Great insight about timing')

// Check result
InteractionLayer.getUserState().quests_completed
```

### Test Daily Draw
```javascript
// Pick today's glyph
InteractionLayer.pickDailyGlyph()

// Get it
InteractionLayer.getTodaysGlyph()
```

---

## STYLING NOTES

### Color Scheme
The components use your existing LEDONOVA color system:
- Dark background: `#0a0e27`
- Category colors (Neural blue, Energy red, etc.)
- Subtle glows and transparent borders
- No heavy shadows

### Customization
All component styles are inline CSS. To customize:
1. Copy component HTML
2. Modify `style` attributes
3. Or move styles to your main CSS file

### Typography
Uses your existing font stack (inherit from body).

---

## PHASE 2 PREVIEW (Future)

After Phase 1 is integrated, Phase 2 will add:

- **Constellation system** (CRUD operations, visual cards)
- **Resonance narrative generation** (more sophisticated)
- **User notes & reflections** (persistent storage)
- **Milestone tracking** (achievements)

Phase 2 components will integrate similarly.

---

## TROUBLESHOOTING

### "InteractionLayer is not defined"
- Ensure `interaction-layer-phase-1.js` is loaded before other scripts
- Check browser console for load errors

### Quests don't appear
- Verify glyph data has `quests` array
- Check `getGlyphQuests()` returns data: `InteractionLayer.getGlyphQuests('G001')`

### Daily Draw button does nothing
- Ensure `InteractionLayer.init()` has been called
- Check if glyph data is loaded: `window.GLYPHS_DATA`

### Modals don't show
- Verify component HTML is present in the page
- Check browser console for errors
- Ensure modal IDs match: `quest-modal`, `embodiment-modal`

### State not persisting
- Check localStorage is enabled
- Look for "Failed to write to localStorage" errors
- Verify browser isn't in private/incognito mode

---

## NEXT STEPS

### After Phase 1 Integration:
1. Test all components in your browser
2. Adjust styling to match your design
3. Populate quests for 10–20 glyphs
4. Gather user feedback
5. Plan Phase 2 (constellations, challenges, evolution)

### Phase 2 Implementation:
- Follow similar patterns
- Add constellation CRUD operations
- Implement challenge system
- Add glyph evolution visuals

---

## FILE CHECKLIST

- [ ] `interaction-layer-phase-1.js` — loaded in HTML
- [ ] `interaction-layer-ui.js` — loaded in HTML
- [ ] Daily Draw Panel — added to glyph_cp.html
- [ ] Resonance Tab — added to glyph_cp.html
- [ ] Quests Section — added to glyph_atlas.html
- [ ] Quest Modal — added to glyph_atlas.html
- [ ] Embodiment Modal — added to glyph_atlas.html
- [ ] `glyphSelected` event — emitted when glyph is clicked
- [ ] Quests added to GLYPHS_DATA
- [ ] `InteractionLayerUI.init()` called after DOM ready

---

## SUPPORT

For questions or issues:
1. Check this guide's troubleshooting section
2. Review `INTERACTION_LAYER_DESIGN.md` for system architecture
3. Check browser console for error messages
4. Verify file structure matches the integration guide

---

**Status**: Ready for Integration
**Last Updated**: 2025-12-26
**System**: LEDONOVA Cognition Engine v1.0 + Interaction Layer Phase 1

