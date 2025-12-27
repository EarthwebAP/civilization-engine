# LEDONOVA Interaction Layer — Complete Design & Implementation

**Status**: Phase 1 Ready for Implementation
**Date**: 2025-12-26
**Version**: 1.0 (Architectural Design)

---

## OVERVIEW

Seven interconnected systems to deepen user engagement with glyphs while honoring their symbolic and semantic nature. No gamification trivialization—every mechanic deepens meaning.

### Global Principles
1. **No trivial points or badges** — Progress connects to meaning, behavior, reflection
2. **Symbol first, mechanic second** — Every interaction deepens symbolism
3. **Real-world applicability** — Features invite off-screen exploration
4. **Continuity over novelty** — Unfolding relationship, not high scores
5. **Gentle pacing** — Spacious, intentional, no addictive loops

---

## SYSTEM 1: GLYPH QUESTS (Symbolic Micro-Rituals)

### Purpose
Every glyph has 1–3 "quests": small, real-world actions aligned with its meaning.

### Data Model

```json
{
  "id": "G001",
  "name": "Aurix",
  "category": "Neural",
  "quests": [
    {
      "id": "aurix_clarity_1",
      "title": "Clarity Pulse",
      "description": "Spend 3 minutes naming the true source of a tension in your life today.",
      "estimated_duration": "3 minutes",
      "intensity": "gentle",
      "type": "reflection"
    },
    {
      "id": "aurix_clarity_2",
      "title": "Decision Mirror",
      "description": "Name one decision you've been avoiding. Write one sentence about why.",
      "estimated_duration": "5 minutes",
      "intensity": "moderate",
      "type": "action"
    }
  ]
}
```

### State Tracking (localStorage)

```javascript
{
  "quests_completed": {
    "aurix_clarity_1": {
      "completed_at": "2025-12-26T14:30:00Z",
      "embodied": true,
      "reflection": "Found the tension was about timing, not substance."
    },
    "aurix_clarity_2": {
      "completed_at": "2025-12-26T15:00:00Z",
      "embodied": "partial",
      "reflection": null
    }
  }
}
```

### UI Integration
- **Location**: Glyph Detail Panel
- **Section**: "Quests" tab (new)
- **Components**:
  - Quest title + description
  - Duration badge
  - Intensity indicator (gentle/moderate/deep)
  - "Begin Quest" button
  - Modal: quest detail + reflection text area + "Mark as done"
  - Confirmation: quiet toast, subtle glow

### Behavior
1. User clicks "Begin Quest" → Opens quest modal
2. User completes real-world action
3. User returns to modal, optionally writes reflection
4. User clicks "Mark as done"
5. System logs completion, updates affinity +5, shows confirmation

---

## SYSTEM 2: DAILY GLYPH DRAW (Ritualized Randomizer)

### Purpose
One glyph per day becomes the user's "companion glyph." Ritual, not loot box.

### Logic

```javascript
function pickDailyGlyph(userState) {
  const today = new Date().toDateString();

  if (userState.dailyDraw?.date === today) {
    return userState.dailyDraw.glyphId; // Same glyph all day
  }

  // v1: Weighted toward rarely-visited glyphs
  const visited = userState.affinityProfile || {};
  const allGlyphs = getAllGlyph IDs(); // 600 glyphs
  const weights = allGlyphs.map(id => 1 / (visited[id] || 1));

  return randomWeightedPick(weights, allGlyphs);
}
```

### State Tracking

```javascript
{
  "dailyDraw": {
    "glyphId": "G042",
    "date": "Fri Dec 26 2025",
    "drawn_at": "2025-12-26T09:00:00Z",
    "seen": true,
    "quests_explored": ["G042_quest_1"]
  }
}
```

### UI

**Location**: New panel in Command Panel or Atlas header

```html
<div class="daily-draw-panel">
  <h3>Today's Companion</h3>

  <button id="draw-button" class="draw-btn">Draw Today's Glyph</button>

  <div id="daily-glyph-display" style="display: none;">
    <div class="glyph-card">
      <h4 id="daily-name"></h4>
      <p id="daily-category" class="category-badge"></p>
      <p id="daily-meaning" class="meaning-line"></p>

      <div class="daily-quest">
        <h5>Today's Quest</h5>
        <p id="daily-quest-title"></p>
        <p id="daily-quest-desc"></p>
        <button class="open-btn">Open in Atlas</button>
      </div>
    </div>
  </div>
</div>
```

### Behavior
1. User clicks "Draw Today's Glyph" (or auto-draws on first visit each day)
2. System picks a glyph, persists it
3. Display shows glyph + one primary quest
4. Clicking glyph name opens it in Atlas detail panel
5. User can complete the daily quest to earn affinity +3

---

## SYSTEM 3: GLYPH AFFINITY PROFILE (Semantic Personality)

### Purpose
Build a per-user "resonance" profile reflecting engagement with glyphs and categories.

### Data Model

```javascript
{
  "affinity_by_glyph": {
    "G001": 17,
    "G042": 9,
    "G103": 5,
    ...
  },
  "affinity_by_category": {
    "Neural": 35,
    "Energy": 12,
    "Navigation": 8,
    ...
  },
  "total_interactions": 122,
  "last_updated": "2025-12-26T15:30:00Z"
}
```

### Scoring Model

| Action | Points |
|--------|--------|
| Glyph detail view | +1 |
| Quest completion | +5 |
| Added to constellation | +3 |
| Note written | +4 |
| Selected in Viewer | +2 |
| Embodied (real-world) | +2 bonus |

### Logic

```javascript
function updateAffinity(action, glyphId, metadata = {}) {
  const scores = {
    'view': 1,
    'quest_complete': 5,
    'constellation_add': 3,
    'note_write': 4,
    'viewer_select': 2,
    'embodied': 2
  };

  const points = scores[action] || 0;
  userState.affinity_by_glyph[glyphId] =
    (userState.affinity_by_glyph[glyphId] || 0) + points;

  // Update category affinity
  const glyph = getGlyph(glyphId);
  userState.affinity_by_category[glyph.category] =
    (userState.affinity_by_category[glyph.category] || 0) + points;

  userState.total_interactions += 1;
  saveUserState();
}
```

### UI

**Location**: New "Resonance" tab in Command Panel

```html
<div class="resonance-tab">
  <h3>Your Resonance Profile</h3>

  <section class="top-glyphs">
    <h4>Top 5 Glyphs</h4>
    <ul id="top-glyphs-list"></ul>
  </section>

  <section class="category-affinity">
    <h4>Category Resonance</h4>
    <div id="category-chart" class="simple-bar-chart"></div>
  </section>

  <section class="narrative">
    <p id="resonance-narrative"></p>
  </section>
</div>
```

### Narrative Generation

```javascript
function generateAffinityNarrative(affinity) {
  const categories = Object.entries(affinity.affinity_by_category)
    .sort((a, b) => b[1] - a[1]);

  const dominant = categories[0][0];
  const secondary = categories[1]?.[0];
  const emerging = categories.slice(0, 3).map(c => c[0]);

  return `You are currently leaning toward ${dominant} glyphs, with a growing relationship to ${secondary} glyphs. Your resonance spans ${emerging.join(', ')}.`;
}
```

---

## SYSTEM 4: CONSTELLATION GROWTH (Living Artifacts)

### Purpose
Users create and grow personal constellations as living, deepening groupings.

### Data Model

```javascript
{
  "constellations": [
    {
      "id": "constellation_001",
      "name": "After the Storm",
      "purpose": "Grief integration and renewal",
      "glyphIds": ["G001", "G042", "G103"],
      "created_at": "2025-12-20T10:00:00Z",
      "updated_at": "2025-12-26T14:30:00Z",
      "stage": 2,
      "notes": "Growing as I work through this"
    }
  ]
}
```

### Stage Definition

| Stage | Criteria | Meaning |
|-------|----------|---------|
| 1 | 1–3 glyphs | Formation: initial intention |
| 2 | 4–7 glyphs, 2+ categories | Growth: deepening complexity |
| 3 | 8+ glyphs, 3+ categories | Maturity: rich interdependence |

### UI

**In Glyph Detail Panel:**
```html
<div class="constellation-action">
  <button id="add-to-constellation-btn">Add to Constellation...</button>
</div>
```

**Modal: Add to Constellation**
```html
<div class="constellation-modal">
  <h3>Add to Constellation</h3>

  <div class="existing-constellations">
    <h4>Existing</h4>
    <ul id="constellation-list"></ul>
  </div>

  <div class="create-new">
    <h4>Create New</h4>
    <input type="text" id="new-constellation-name" placeholder="Name...">
    <textarea id="new-constellation-purpose" placeholder="Purpose (optional)"></textarea>
    <button id="create-constellation-btn">Create</button>
  </div>
</div>
```

**Constellations Panel:**
```html
<div class="constellations-tab">
  <h3>My Constellations</h3>
  <div id="constellations-grid" class="constellation-grid">
    <!-- Each constellation card -->
    <div class="constellation-card">
      <h4></h4>
      <p class="glyph-count"></p>
      <p class="dominant-category"></p>
      <p class="stage-indicator"></p>
      <button class="open-btn">Open</button>
    </div>
  </div>
</div>
```

---

## SYSTEM 5: ACTIVATION CHALLENGES (Network Puzzles)

### Purpose
Turn the network into semantic puzzles without trivializing it.

### Challenge Types

#### 5.1 Ignition Path
```javascript
{
  "type": "ignition_path",
  "id": "challenge_path_001",
  "title": "The Clarity Chain",
  "description": "Work with these glyphs in this order over the next 3 days.",
  "glyphPath": ["G001", "G042", "G103"],
  "edges": [
    { "from": "G001", "to": "G042", "strength": 0.87 },
    { "from": "G042", "to": "G103", "strength": 0.92 }
  ],
  "progress": {
    "G001": { "quests_done": 1, "interactions": 3, "complete": true },
    "G042": { "quests_done": 0, "interactions": 1, "complete": false },
    "G103": { "quests_done": 0, "interactions": 0, "complete": false }
  },
  "created_at": "2025-12-24T10:00:00Z",
  "expires_at": "2025-12-31T23:59:59Z"
}
```

#### 5.2 Stabilization Trial
```javascript
{
  "type": "stabilization",
  "id": "challenge_balance_001",
  "title": "Energy Integration",
  "description": "You're leaning heavily toward Neural. Explore these Energy glyphs this week.",
  "suggested_glyphs": ["G201", "G202", "G203"],
  "reason": "Balance your Neural focus with energetic grounding",
  "progress": 1, // out of 3
  "created_at": "2025-12-26T10:00:00Z",
  "expires_at": "2026-01-02T23:59:59Z"
}
```

#### 5.3 Resonance Target
```javascript
{
  "type": "resonance_target",
  "id": "challenge_target_001",
  "title": "Emergence",
  "current_affinity": { "Neural": 35, "Energy": 12, "Navigation": 8 },
  "target_affinity": { "Neural": 30, "Energy": 25, "Navigation": 20 },
  "suggested_explorations": ["G201", "G202", "G150", "G151"],
  "created_at": "2025-12-26T10:00:00Z",
  "expires_at": "2027-01-26T23:59:59Z" // 1 month
}
```

### UI

**Challenges Tab:**
```html
<div class="challenges-tab">
  <h3>Active Challenges</h3>

  <div id="challenges-list">
    <div class="challenge-card">
      <h4></h4>
      <p class="challenge-description"></p>
      <div class="glyphs-involved"></div>
      <div class="progress-indicator">
        <div class="progress-bar"></div>
        <p class="progress-text"></p>
      </div>
      <button class="view-btn">View</button>
    </div>
  </div>
</div>
```

**Challenge Detail Modal:**
```html
<div class="challenge-detail">
  <h3></h3>
  <p class="challenge-type"></p>

  <div class="challenge-body">
    <!-- Type-specific content -->
  </div>

  <div class="glyphs-in-challenge">
    <h4>Glyphs Involved</h4>
    <div id="challenge-glyphs"></div>
  </div>
</div>
```

---

## SYSTEM 6: REAL-WORLD INTEGRATION (Embodiment Loop)

### Purpose
Close the loop between on-screen interaction and off-screen life.

### Workflow

After quest completion:

```
User clicks "Mark as done"
  ↓
Modal appears: "Did you embody this glyph today?"
  ├─ Yes
  ├─ Partially
  └─ Not really
  ↓
Optional: "One sentence about what happened?"
  ↓
System logs embodiment + reflection
```

### State Tracking

```javascript
{
  "embodiments": {
    "aurix_clarity_1": {
      "completion_date": "2025-12-26",
      "embodied": "yes", // "yes" | "partial" | "no"
      "reflection": "Realized the tension comes from perfectionism, not the task itself.",
      "context_tags": ["personal", "work", "emotional"]
    }
  }
}
```

### UI

**Post-Quest Modal:**
```html
<div class="embodiment-modal">
  <h3>Did you embody this?</h3>
  <p class="quest-summary"></p>

  <div class="embodiment-options">
    <button class="embodiment-btn" data-value="yes">Yes</button>
    <button class="embodiment-btn" data-value="partial">Partially</button>
    <button class="embodiment-btn" data-value="no">Not really</button>
  </div>

  <div class="reflection-box" style="display: none;">
    <label>One sentence about what happened (optional):</label>
    <textarea id="embodiment-reflection" maxlength="200"></textarea>
    <button id="embodiment-submit">Submit</button>
  </div>
</div>
```

### Behavior

```javascript
function recordEmbodiment(questId, embodiedValue, reflection) {
  const glyphId = getGlyphFromQuest(questId);

  const bonusMultiplier = {
    'yes': 1.0,
    'partial': 0.6,
    'no': 0.3
  };

  const bonus = bonusMultiplier[embodiedValue] * 2;
  updateAffinity('embodied', glyphId, { bonus });

  // Store reflection for later surfacing
  userState.embodiments[questId] = {
    completion_date: new Date().toISOString(),
    embodied: embodiedValue,
    reflection: reflection || null
  };

  saveUserState();
}
```

---

## SYSTEM 7: GLYPH EVOLUTION (Long-Term Progression)

### Purpose
Show that glyphs "change" as the relationship deepens. Visual, semantic, and behavioral shifts.

### Evolution Stages

```javascript
{
  "glyph_evolution": {
    "G001": {
      "stage": 2,
      "quests_completed": 3,
      "days_since_first_interaction": 14,
      "constellation_count": 2,
      "challenge_count": 1,
      "last_updated": "2025-12-26T15:30:00Z"
    }
  }
}
```

### Stage Thresholds

| Stage | Quests | Days | Contexts | Meaning |
|-------|--------|------|----------|---------|
| 1 | 0–2 | 0–6 | 0–1 | **Recognition**: You've discovered this glyph |
| 2 | 3–6 | 7–27 | 1–2 | **Familiarity**: This glyph has become a familiar ally |
| 3 | 7+ | 28+ | 3+ | **Integration**: This glyph is deeply woven in your field |

### Logic

```javascript
function computeGlyphEvolution(glyphId, userState) {
  const stats = userState.glyph_stats[glyphId] || {
    quests_completed: 0,
    first_interaction: new Date(),
    constellation_count: 0,
    challenge_interactions: 0
  };

  const daysSinceFirst = (new Date() - new Date(stats.first_interaction)) / (1000 * 60 * 60 * 24);
  const contextCount = (stats.constellation_count > 0 ? 1 : 0) +
                       (stats.challenge_interactions > 0 ? 1 : 0) +
                       (stats.notes_written > 0 ? 1 : 0);

  if (stats.quests_completed >= 7 && daysSinceFirst >= 28 && contextCount >= 3) {
    return 3; // Integration
  } else if (stats.quests_completed >= 3 && daysSinceFirst >= 7 && contextCount >= 1) {
    return 2; // Familiarity
  }
  return 1; // Recognition
}
```

### Visual Effects

```javascript
const evolutionEffects = {
  1: { border: "1px solid rgba(255,255,255,0.3)", scale: 1.0, glow: 0 },
  2: { border: "2px solid rgba(255,255,255,0.6)", scale: 1.05, glow: 0.3 },
  3: { border: "2px solid rgba(255,215,0,0.8)", scale: 1.1, glow: 0.6 }
};
```

### UI

**In Glyph Detail:**
```html
<div class="evolution-section">
  <h4>Evolution</h4>
  <div class="evolution-stage">
    <p class="stage-label"></p>
    <div class="stage-progress-ring"></div>
  </div>
  <p class="evolution-description"></p>
  <div class="evolution-requirements">
    <p><strong>Quests:</strong> <span id="req-quests"></span>/7</p>
    <p><strong>Days:</strong> <span id="req-days"></span>/28</p>
    <p><strong>Contexts:</strong> <span id="req-contexts"></span>/3</p>
  </div>
</div>
```

**Unlocks at Evolution 2:**
- Secondary meaning line (deeper interpretation)
- Deeper quest (more substantial)

**Unlocks at Evolution 3:**
- Tertiary meaning
- Advanced quest
- Special activation animation in Viewer

---

## IMPLEMENTATION PHASING

### Phase 1 (Current)
- [x] Glyph Quests (data model + UI + state tracking)
- [x] Daily Glyph Draw (logic + UI)
- [x] Basic Affinity Tracking (scoring + storage)

### Phase 2 (2–3 weeks)
- [ ] Constellations (full CRUD + progression)
- [ ] Resonance Profile tab (narrative + visualization)

### Phase 3 (3–4 weeks)
- [ ] Activation Challenges (all 3 types + UI)
- [ ] Real-World Embodiment prompts
- [ ] Glyph Evolution (visual + behavioral effects)

---

## DATA INTEGRATION POINTS

### Existing Code Touch Points

1. **Glyph Detail Panel**
   - Add "Quests" section below existing metrics
   - Add "Add to Constellation" button
   - Add "Evolution" section with stage indicator

2. **Glyph Atlas Header**
   - Add Daily Glyph Draw panel

3. **Command Panel Tabs**
   - Add "Resonance" tab (affinity profile)
   - Add "Challenges" tab
   - Add "Constellations" tab

4. **Semantic Gravity Viewer**
   - Highlight challenge paths
   - Show evolution-based glyph appearance
   - Integrate challenge UI overlays

5. **localStorage Schema**
   ```javascript
   window.LEDONOVA_USER_STATE = {
     affinity_profile: {...},
     quests_completed: {...},
     dailyDraw: {...},
     constellations: [...],
     challenges: [...],
     embodiments: {...},
     glyph_evolution: {...},
     glyph_stats: {...}
   };
   ```

---

## CSS Framework (Utility-Based)

All new components use existing LEDONOVA design system:
- Dark background (#0a0e27)
- Category colors (Neural blue, Energy red, etc.)
- Subtle glows and borders
- No heavy shadows (minimalist aesthetic)

---

## NEXT STEP

→ Phase 1 implementation modules: `interaction-layer-phase-1.js` + component snippets

