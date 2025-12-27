# LEDONOVA COGNITION ENGINE v1.0
## Unified Visualization Layer — Integration Guide

**Status**: ✅ Production Ready
**Date**: 2025-12-26
**Architecture**: Single Integrated Cognition Interface

---

## OVERVIEW

The LEDONOVA Visualization Layer now provides a **unified navigation experience** across all interfaces. Instead of opening new tabs or breaking navigation, users navigate seamlessly through a cohesive cognition environment.

### Three Complementary Interfaces:

1. **Glyph Command Panel** (`glyph_cp.html`)
   - **PRIMARY INTERFACE** — Start here
   - Two-pane unified layout
   - Left: 600-glyph atlas catalog
   - Right: Dynamic content (details, network, activation)
   - Global navigation bar
   - Seamless switching between views

2. **Glyph Atlas** (`glyph_atlas.html`)
   - **Standalone mode** — Full 600-glyph grid view
   - Can be opened directly from Command Panel
   - Back button to return to Command Panel
   - Full search, filter, sort capabilities
   - Detailed view with neighbors and gravity analysis

3. **Semantic Gravity Viewer** (`semantic_gravity_viewer.html`)
   - **Standalone mode** — Full force-directed network
   - Can be opened directly from Command Panel
   - Real-time activation playback
   - Click nodes to inspect in detail
   - Back button to return to Command Panel

---

## GETTING STARTED

### Prerequisites

Place these files in the same directory:

```
/your_project_directory/
├── glyph_cp.html                    ← PRIMARY INTERFACE
├── glyph_atlas.html                 ← Standalone Atlas
├── semantic_gravity_viewer.html      ← Standalone Viewer
├── glyph_metrics_600.csv            ← From simulator
├── gravity_simulation.json           ← From simulator
├── activation_timeseries.csv        ← From simulator (optional)
```

### Recommended Setup

**Option A: Full Unified Experience (RECOMMENDED)**

Open `glyph_cp.html` in your browser

```bash
# Using Python http-server
python3 -m http.server 8000

# Then visit:
http://localhost:8000/glyph_cp.html
```

**Option B: Individual Interfaces**

Open any interface directly:
- `glyph_atlas.html` — Full atlas view with back button
- `semantic_gravity_viewer.html` — Network view with back button
- Each has a back button to return to Command Panel

**Option C: Integration into Larger Application**

Embed Command Panel as an iframe in a larger Glyph Cockpit:

```html
<iframe src="glyph_cp.html" style="width: 100%; height: 100%;"></iframe>
```

---

## ARCHITECTURE

### Navigation Flow

```
User Opens Browser
    ↓
glyph_cp.html (Command Panel)
    ├─ Left Pane: Glyph Atlas
    │   └─ Click Glyph → Right Pane Updates
    │
    ├─ Right Pane: Dynamic Content
    │   ├─ Details Tab: Show glyph metrics & neighbors
    │   ├─ Network Tab: D3.js force-directed layout
    │   └─ Activation Tab: Playback controls
    │
    ├─ Back Button
    │   ├─ If history exists → window.history.back()
    │   └─ If no history → redirect to glyph_cp.html
    │
    └─ Global Nav Bar
        ├─ ⧮ LEDONOVA (logo)
        ├─ Glyph Atlas (set active view)
        ├─ Network (switch to network tab)
        ├─ Activation (future)
        ├─ Analysis (future)
        └─ ← Back / CP (return to Command Panel)
```

### User Journey Examples

**Scenario 1: Explore Glyphs → View Network → Inspect Node**

```
1. Open glyph_cp.html
2. Left pane shows all 600 glyphs
3. Click "AURIX"
   → Right pane shows AURIX metrics + neighbors
4. Click "Network" tab
   → Right pane shows force-directed network
5. Click AURIX node in network
   → Right pane shows AURIX details again
6. Click "← Back / CP"
   → (No effect, already in Command Panel)
```

**Scenario 2: Full Atlas View → Network View → Back to Command Panel**

```
1. In glyph_cp.html, click left pane
2. Opens glyph_atlas.html in context
3. (Or open glyph_atlas.html standalone)
4. Click "← Back / CP" button
   → Returns to glyph_cp.html
5. From Command Panel, click "Network" tab
   → Opens network visualization
6. Click node to inspect
   → Shows details in right pane
```

**Scenario 3: Deep Dive with Activation Playback**

```
1. Select glyph in Command Panel
2. Click "Activation" tab
3. See glyph's activation history over time
4. (Future: Play/pause animation)
5. Click "← Back / CP" anytime to return
```

---

## FEATURES

### Glyph Command Panel (`glyph_cp.html`)

✅ **Two-Pane Layout**
- Left: Scrollable glyph catalog (compact cards)
- Right: Dynamic content area with tabs
- Drag divider to resize (future enhancement)

✅ **Global Navigation**
- Logo + App name
- Quick nav items (Atlas, Network, Activation, Analysis)
- Back button with history detection
- Polished header bar

✅ **Left Pane (Atlas)**
- Search by name/ID
- Filter by category
- Progressive rendering
- Click to select glyph
- Compact card design
- Favorites (⭐) support

✅ **Right Pane (Dynamic Content)**
- **Details Tab**: Full metrics, weight, neighbors
- **Network Tab**: D3.js force-directed layout
- **Activation Tab**: Activation visualization (future)
- Tab switching without page reload
- Header shows selected glyph name

✅ **Personalization**
- Favorites stored in localStorage
- Persists across sessions
- Click ⭐ to add/remove from favorites

### Back Button Logic

Both `glyph_atlas.html` and `semantic_gravity_viewer.html` include this function:

```javascript
function goBack() {
    if (window.history.length > 1) {
        window.history.back();  // Use browser history
    } else {
        window.location.href = 'glyph_cp.html';  // Fallback to Command Panel
    }
}
```

**Behavior:**
- If the page has history (opened from Command Panel) → go back
- If no history (opened directly, new tab) → redirect to Command Panel
- Always provides a way back — no broken navigation

---

## USAGE PATTERNS

### Pattern 1: Command Panel as Primary Interface

Users spend most time in `glyph_cp.html`:
- Search for glyphs in left pane
- View details in right pane
- Switch to network view
- Play activation time-series
- Never need to leave the page

### Pattern 2: Standalone Full-Screen Modes

Users can maximize individual views:
- Click "⛶" (fullscreen icon) in Command Panel
- Or open `glyph_atlas.html` / `semantic_gravity_viewer.html` directly
- Back button always available to return to Command Panel

### Pattern 3: Embedded in Glyph Cockpit

Integrate Command Panel into larger application:

```html
<!DOCTYPE html>
<html>
<head>
    <title>Glyph Cockpit</title>
</head>
<body style="margin: 0; padding: 0;">
    <iframe
        src="glyph_cp.html"
        style="width: 100vw; height: 100vh; border: none;">
    </iframe>
</body>
</html>
```

---

## CONFIGURATION

### Customizing Command Panel

Edit `glyph_cp.html` to customize:

**Change colors:**
```css
:root {
    --accent: #58a6ff;      /* Change from blue to custom color */
}
```

**Add more navigation items:**
```javascript
// In global nav bar
<button class="nav-item" onclick="setActiveTab('custom')">Custom View</button>
```

**Add right pane tabs:**
```html
<button class="tab" onclick="switchContentTab('custom')">Custom</button>
```

### Data File Locations

Command Panel looks for files in current directory:
- `glyph_metrics_600.csv` — Glyph metrics (required)
- `gravity_simulation.json` — Network data (required)
- `activation_timeseries.csv` — Activation data (optional)

If files not found:
- Atlas loads sample data (all 600 glyphs still available)
- Network shows message: "Network data not found"
- User can still explore with sample data

---

## PERSONALIZATION

### Favorites (LocalStorage)

Users can star glyphs:

```javascript
// Stored in browser
localStorage.setItem('glyphAtlasFavorites', JSON.stringify([1, 5, 13]))
```

Persists across:
- Page reloads
- Browser sessions
- Different interfaces (Atlas, Command Panel, Viewer)

### Future: Collections

Planning to add:

```javascript
// Save custom glyph collections
localStorage.setItem('glyphCollections', JSON.stringify({
    'Neural_Cluster': [1, 2, 3, ...],
    'High_Power': [4, 9, 14, ...],
    'My_Favorites': [1, 5, 13, ...]
}))
```

---

## TROUBLESHOOTING

### Issue: Opening Links Creates New Tabs

**Solution:** Use the unified Command Panel (`glyph_cp.html`)
- All navigation is within a single page
- No new tabs or page loads
- Back button always available

### Issue: Back Button Doesn't Work

**Cause:** Likely opened page directly (no history)
**Solution:** Back button falls back to `glyph_cp.html`
- Button says "← Back / CP"
- Always returns to Command Panel
- No broken navigation

### Issue: Data Not Loading

**Cause:** CSV/JSON files not in same directory
**Solution:**
1. Run simulator to generate files: `python3 run_simulator_example.py`
2. Place files next to HTML files
3. Reload page
4. Or use sample data (built-in fallback)

### Issue: Scrolling is Sluggish

**Cause:** 600 glyphs in DOM (Command Panel)
**Solution:**
- Use full `glyph_atlas.html` for browsing
- Command Panel optimized for quick reference
- Virtualization planned for v1.1

---

## ROADMAP (Planned Enhancements)

### v1.1 (Planned)

✨ **Unified Features:**
- [ ] Drag to resize panes
- [ ] Split-screen (two glyphs side-by-side)
- [ ] Keyboard shortcuts (Cmd+K search, Escape to close, etc.)
- [ ] Bookmarks / Saved Views
- [ ] Annotation tool (add notes to glyphs)

✨ **Collections:**
- [ ] Create named collections
- [ ] Save glyph groups
- [ ] Compare collections
- [ ] Export as CSV

✨ **Network Enhancements:**
- [ ] Highlight activation waves in real-time
- [ ] Show propagation pathways
- [ ] Pause/resume activation
- [ ] Replay from any timestep

✨ **Performance:**
- [ ] Virtual scrolling for Atlas
- [ ] Lazy-load glyphs as needed
- [ ] WebGL rendering for network (millions of nodes)

### v1.2+ (Future)

- [ ] Lineage tree visualization
- [ ] Semantic reasoning queries
- [ ] 3D network visualization (Three.js)
- [ ] Real-time integration with running simulator
- [ ] Mobile responsive UI
- [ ] Dark mode toggle (currently dark-only)
- [ ] Export visualizations (SVG, PNG, PDF)

---

## INTEGRATION WITH GLYPH COCKPIT

To embed in a larger application:

```html
<!-- Glyph Cockpit Main Page -->
<!DOCTYPE html>
<html>
<head>
    <title>Glyph Cockpit</title>
    <style>
        body { margin: 0; padding: 0; }
        .cockpit { display: flex; height: 100vh; }
        .sidebar { width: 200px; background: #0f1117; border-right: 1px solid #30363d; padding: 16px; }
        .main-content { flex: 1; }
    </style>
</head>
<body>
    <div class="cockpit">
        <div class="sidebar">
            <!-- Side menu, status, etc. -->
        </div>
        <div class="main-content">
            <iframe
                src="glyph_cp.html"
                style="width: 100%; height: 100%; border: none;">
            </iframe>
        </div>
    </div>
</body>
</html>
```

---

## SUMMARY

The unified LEDONOVA Visualization Layer provides:

✅ **Seamless Navigation**
No broken links or new tabs — everything is connected

✅ **Three Complementary Interfaces**
- Command Panel (primary)
- Atlas (standalone)
- Viewer (standalone)

✅ **Personalization**
Favorites, notes, collections (future) stored locally

✅ **Production Ready**
- Pure HTML/CSS/JS (no frameworks)
- Real data loading (CSV/JSON)
- Error handling and fallbacks
- Responsive design

✅ **Extensible**
- Easy to add new views
- Supports embedding in larger apps
- Planned v1.1 enhancements

---

## QUICK START

1. **Download all files** to same directory
2. **Run simulator** to generate data files: `python3 run_simulator_example.py`
3. **Open in browser**: `glyph_cp.html`
4. **Click a glyph** on the left to view details
5. **Switch to Network tab** to see gravity relationships
6. **Use back button** to navigate (always works)

**You're now inside the LEDONOVA cognition interface.**

---

**Questions?** Refer to the main specification:
`LEDONOVA_COGNITION_ENGINE_v1.0.md`

**Need help?** Check these docs:
- `SEMANTIC_GRAVITY_SIMULATOR_GUIDE.md` — API reference
- `SEMANTIC_GRAVITY_ARCHITECTURE.md` — System design
- `SEMANTIC_GRAVITY_SIMULATOR_DELIVERABLES.md` — Feature summary
