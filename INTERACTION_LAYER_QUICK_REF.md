# LEDONOVA Interaction Layer — Quick Reference

**Phase 1** | **7 Systems** | **Symbolic, Not Gamified** | **Ready Now**

---

## WHAT YOU GET

### System 1: Glyph Quests
**Small, real-world actions** aligned with each glyph's meaning.
- ~3 quests per glyph
- Gentle to deep intensity
- Reflection + embodiment options
- Affinity tracking (+5 points per completion)

### System 2: Daily Glyph Draw
**One companion glyph per day** (ritualized, not random).
- Weighted toward rarely-visited glyphs
- Persistent across session
- Resets at midnight
- Shows one primary quest

### System 3: Affinity Tracking
**Semantic personality profile** showing user's resonance with glyphs.
- Tracks all interactions (views, quests, notes, etc.)
- Per-glyph and per-category scores
- Top 5 glyphs ranking
- Generates narrative reflection

**Phase 2** will add:
- System 4: Constellation Growth (personal groupings)
- System 5: Activation Challenges (network puzzles)
- System 6: Real-World Integration (embodiment loop)
- System 7: Glyph Evolution (long-term progression)

---

## FILES INCLUDED

### Core Logic
1. **interaction-layer-phase-1.js** (9 KB)
   - State management (localStorage)
   - Glyph quests API
   - Daily draw logic
   - Affinity scoring

2. **interaction-layer-ui.js** (12 KB)
   - UI component initialization
   - Event handling
   - Modal management
   - Resonance profile rendering

### UI Components
3. **interaction-layer-components.html** (15 KB)
   - Daily draw panel
   - Quest sections
   - Quest & embodiment modals
   - Resonance tab

### Data Seeding
4. **sample-quests-phase1.js** (8 KB)
   - 20 glyphs with quests
   - Ready-to-merge template
   - All categories represented

### Documentation
5. **INTERACTION_LAYER_DESIGN.md** (18 KB) — Complete system design (all 7 systems)
6. **INTERACTION_LAYER_INTEGRATION_GUIDE.md** (12 KB) — Step-by-step integration
7. **INTERACTION_LAYER_QUICK_REF.md** — This file

---

## QUICK START (5 MINUTES)

### Step 1: Add Scripts
```html
<!-- In your HTML file, before </body> -->
<script src="interaction-layer-phase-1.js"></script>
<script src="interaction-layer-ui.js"></script>
```

### Step 2: Add Components
Copy these HTML snippets to your existing files:
- **Daily Draw Panel** → glyph_cp.html (header area)
- **Quests Section** → glyph_atlas.html (glyph detail panel)
- **Modals** → glyph_atlas.html (before closing body)
- **Resonance Tab** → glyph_cp.html (in tabs section)

### Step 3: Add Quests to Glyph Data
```javascript
// Add to your GLYPHS_DATA loading:
mergeQuestsIntoGlyphs(window.GLYPHS_DATA, SAMPLE_QUESTS_PHASE1);
```

### Step 4: Emit Events
When user selects a glyph:
```javascript
window.dispatchEvent(new CustomEvent('glyphSelected', {
  detail: { glyphId }
}));
```

### Done!
- Daily draw works
- Quests appear in glyph detail
- Affinity tracking starts automatically

---

## CORE API REFERENCE

### State Management
```javascript
InteractionLayer.getUserState()              // Get all state
InteractionLayer.saveUserState(state)        // Save state
InteractionLayer.resetUserState()            // Clear all (dev only)
```

### Quests
```javascript
InteractionLayer.getGlyphQuests(glyphId)     // Get quests for glyph
InteractionLayer.completeQuest(questId, embodied, reflection)
InteractionLayer.isQuestCompleted(questId)   // Check if done
```

### Daily Draw
```javascript
InteractionLayer.pickDailyGlyph()            // Pick today's glyph
InteractionLayer.getTodaysGlyph()            // Get current
InteractionLayer.markDailyGlyphSeen()        // Mark as seen
```

### Affinity
```javascript
InteractionLayer.updateAffinity(action, glyphId)  // Track action
InteractionLayer.getGlyphAffinity(glyphId)        // Get score
InteractionLayer.getTopGlyphs(5)                  // Top 5 glyphs
InteractionLayer.getCategoryAffinities()          // By category
InteractionLayer.getAffinityProfile()             // Full profile
```

### UI
```javascript
InteractionLayerUI.init()                    // Initialize
InteractionLayerUI.updateQuestsSection(glyphId)
InteractionLayerUI.renderResonanceProfile()
InteractionLayerUI.showToast(message)
```

---

## DATA STRUCTURES

### User State (localStorage: 'LEDONOVA_USER_STATE')
```javascript
{
  affinity_by_glyph: { "G001": 17, "G042": 9, ... },
  affinity_by_category: { "Neural": 35, "Energy": 12, ... },
  total_interactions: 122,
  quests_completed: {
    "G001_clarity_1": {
      completed_at: "2025-12-26T14:30:00Z",
      embodied: "yes",
      reflection: "Found the tension..."
    }
  },
  daily_draw: {
    glyph_id: "G042",
    date: "Fri Dec 26 2025",
    drawn_at: "2025-12-26T09:00:00Z",
    seen: true
  }
}
```

### Glyph Quest Data
```javascript
GLYPHS_DATA["G001"] = {
  id: "G001",
  name: "Aurix",
  category: "Neural",
  quests: [
    {
      id: "G001_clarity_1",
      title: "Clarity Pulse",
      description: "Spend 3 minutes naming...",
      estimated_duration: "3 minutes",
      intensity: "gentle",
      type: "reflection"
    }
  ]
}
```

---

## INTERACTION POINTS

### Trigger Affinity Updates
```javascript
// View
InteractionLayer.updateAffinity('view', glyphId);

// Complete quest (automatic in modal)
InteractionLayer.completeQuest(questId, embodied, reflection);

// Add to constellation (Phase 2)
InteractionLayer.updateAffinity('constellation_add', glyphId);

// Write note
InteractionLayer.updateAffinity('note_write', glyphId);

// Select in viewer
InteractionLayer.updateAffinity('viewer_select', glyphId);
```

### Emit Events
```javascript
// When glyph is selected
window.dispatchEvent(new CustomEvent('glyphSelected', {
  detail: { glyphId }
}));

// When resonance tab opens
window.dispatchEvent(new CustomEvent('resonanceTabOpened'));
```

---

## STYLING NOTES

### Dark Theme
- Background: `#0a0e27`
- Borders: `rgba(255,255,255,0.1)`
- Text: `rgba(255,255,255,0.8)`

### Category Colors
```
Neural: rgba(66, 135, 245, ...)     // Blue
Energy: rgba(255, 107, 107, ...)    // Red
Navigation: rgba(76, 209, 55, ...)  // Green
Communication: rgba(255, 193, 7, ...)  // Yellow
Propulsion: rgba(255, 87, 34, ...)  // Deep Orange
Defense: rgba(156, 39, 176, ...)    // Purple
Life-Support: rgba(0, 188, 212, ...) // Cyan
Research: rgba(103, 58, 183, ...)   // Deep Purple
```

### Customize
All styles are inline CSS. Modify directly in HTML or move to stylesheet.

---

## TESTING CHECKLIST

- [ ] Scripts load without errors
- [ ] `window.InteractionLayer` is defined
- [ ] Daily draw button appears
- [ ] Daily draw picks a glyph
- [ ] Quests section shows in glyph detail
- [ ] Quest modal opens on "Begin Quest"
- [ ] Embodiment modal appears after quest completion
- [ ] Resonance tab loads
- [ ] localStorage has user state

### Debug in Console
```javascript
// Check state
InteractionLayer.debugState()

// Get profile
InteractionLayer.getAffinityProfile()

// Test daily draw
InteractionLayer.pickDailyGlyph()
InteractionLayer.getTodaysGlyph()

// Test quest
InteractionLayer.completeQuest('G001_clarity_1', 'yes', 'Great!')
InteractionLayer.getTopGlyphs()

// Clear state
InteractionLayer.resetUserState()
```

---

## COMMON TASKS

### Add Quests to a Glyph
```javascript
GLYPHS_DATA["G001"].quests = [
  {
    id: "G001_custom_1",
    title: "My Quest",
    description: "...",
    estimated_duration: "10 minutes",
    intensity: "gentle",
    type: "reflection"
  }
];
```

### Get Top Glyphs
```javascript
const top5 = InteractionLayer.getTopGlyphs(5);
// [{ id: "G001", score: 17 }, ...]
```

### Generate Resonance Narrative
```javascript
const narrative = InteractionLayer.generateAffinityNarrative();
// "You are currently leaning toward Neural glyphs..."
```

### Track User Activity
```javascript
// Whenever user interacts with a glyph:
InteractionLayer.updateAffinity('view', glyphId);  // View detail
InteractionLayer.updateAffinity('note_write', glyphId);  // Write note
InteractionLayer.updateAffinity('viewer_select', glyphId);  // Click in network
```

---

## PHASE 2 PREVIEW

After Phase 1 is working, Phase 2 will add:

**System 4: Constellations** — User-created glyph groupings
**System 5: Challenges** — Network-based semantic puzzles
**System 6: Embodiment** — Prompts after real-world actions
**System 7: Evolution** — Glyphs that "awaken" over time

All systems follow Phase 1 patterns and integrate seamlessly.

---

## TROUBLESHOOTING

| Issue | Solution |
|-------|----------|
| InteractionLayer undefined | Check script load order |
| Quests not appearing | Verify `GLYPHS_DATA[glyphId].quests` exists |
| Daily draw button grayed out | Ensure glyph data is loaded before UI init |
| Affinity not tracking | Check `updateAffinity()` calls are in your code |
| Modals not showing | Verify HTML component IDs match |
| State not persisting | Check localStorage is enabled |

---

## FILES SUMMARY

| File | Size | Purpose |
|------|------|---------|
| interaction-layer-phase-1.js | 9 KB | Core logic & state |
| interaction-layer-ui.js | 12 KB | UI & events |
| interaction-layer-components.html | 15 KB | UI templates |
| sample-quests-phase1.js | 8 KB | 20 sample quests |
| INTERACTION_LAYER_DESIGN.md | 18 KB | Full design |
| INTERACTION_LAYER_INTEGRATION_GUIDE.md | 12 KB | Step-by-step |
| INTERACTION_LAYER_QUICK_REF.md | This | Quick reference |

---

## NEXT STEPS

1. **Copy files to your project directory**
2. **Follow integration guide** (5–10 minutes)
3. **Test Phase 1** (load daily draw, complete quest)
4. **Gather feedback**
5. **Plan Phase 2** (constellations, challenges, evolution)

---

## PHILOSOPHY

**Symbol first, mechanic second.**

Every feature deepens the glyph's meaning and the user's real-world engagement. No gamification, no pressure, no addictive loops—just ritual, reflection, and meaning.

---

**Status**: Phase 1 Ready
**Date**: 2025-12-26
**System**: LEDONOVA Cognition Engine v1.0 + Interaction Layer

