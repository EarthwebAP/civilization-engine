# LEDONOVA — Activation Playback Guide

**Feature**: Real-time visualization of activation propagation through semantic gravity network
**Status**: ✅ Complete and ready to use
**File**: semantic_gravity_viewer.html

---

## What is Activation Playback?

**Activation** is how "meaning" or "signal" propagates through the LEDONOVA cognition engine:

- **Seed glyphs** (G001, G002, G003) start with high activation
- **Activation spreads** through semantic gravity edges
- **Stronger gravity** = faster propagation
- **Over time**, activation decays exponentially
- **100 timesteps** captured showing complete propagation

**Playback** lets you **animate** this spread in real-time.

---

## How It Works

### Data Source

The playback uses `activation_timeseries.csv`:

```
glyph_id,t0,t1,t2,...,t99
1,1.0,0.95,0.9,0.857,...
2,1.0,0.95,0.9,0.857,...
3,1.0,0.95,0.9,0.857,...
4,0.0,0.05,0.095,0.142,...
...
```

- **Row 1**: Glyph ID
- **Columns t0-t99**: Activation level at each timestep (0.0 to 1.0)
- **600 rows**: One per glyph

### Visual Effects During Playback

**Node Glyph Appearance:**
- **Brightness**: High activation = brighter node
  - Range: 20% opacity (inactive) to 100% opacity (fully active)
  - Shows which glyphs are "thinking"

- **Size (Pulse)**: High activation = slightly larger
  - Range: 1.0× to 1.5× base size
  - Creates visual pulse effect as activation spreads

- **Glow Halo**: Active glyphs have semi-transparent glow
  - Color matches glyph category
  - Radius scales with activation
  - Shows propagation waves visually

**Edge (Connection) Appearance:**
- **Opacity**: Shows propagation paths
  - Edge highlights when either connected node is active
  - Indicates how "signal" flows through the network
  - Reveals semantic coupling

---

## How to Use Playback

### Start Playback

**Method 1: Click Play Button**
1. Open: http://localhost:8000/semantic_gravity_viewer.html
2. Look for playback controls (at top of network view)
3. Click **▶ Play** button
4. Animation starts automatically

**Method 2: Keyboard Shortcut**
- Press **Space** to toggle play/pause

### Control Playback

**Play/Pause:**
- Click **▶ Play** button or press **Space**

**Scrub Timeline:**
- Drag the **time slider** (horizontal bar)
- Clicking any position jumps to that timestep
- Automatically pauses playback

**Step Through:**
- **← Left arrow**: Previous timestep
- **→ Right arrow**: Next timestep

**Jump to Endpoints:**
- **Home key**: Go to start (t=0)
- **End key**: Go to end (t=99)

### Read the Display

**Current Time:**
```
Activation: 42/99
^           ^  ^
label      frame max-frames
```

Shows you're at timestep 42 out of 99 total.

**Play Button State:**
- **▶ Play** — Not playing, click to start
- **⏸ Pause** — Playing, click to pause

---

## What to Look For

### Activation Propagation Pattern

1. **t=0-5**: G001, G002, G003 glow brightly (seed activation)
2. **t=5-20**: Glyph neighbors light up (gravity coupling)
3. **t=20-50**: Broader clusters activate (spreading through network)
4. **t=50-99**: Fading (exponential decay)

### Network Topology Revealed

As activation spreads, you see:
- **Densely connected clusters** activate together (strong gravity)
- **Bridging nodes** light up between clusters (semantic bridges)
- **Isolated nodes** remain dim (weak connections)
- **Preferred pathways** show fastest propagation

### Semantic Relationships

The pattern shows:
- **Which glyphs are semantically similar** (activate together)
- **How information flows** through the cognition engine
- **Critical nodes** (light up early, high connectivity)
- **Dead-end clusters** (isolated groups that don't activate)

---

## Technical Details

### CSV Parsing

The viewer automatically:
1. Detects `activation_timeseries.csv`
2. Parses 600 glyphs × 100 timesteps
3. Validates data (checks for NaN, empty lines)
4. Logs to console: `[Activation] ✓ Parsed 600 glyphs with 100 timesteps`

**Format validation:**
- If CSV missing: Shows "Activation data not available"
- If malformed: Shows "Playback error: invalid format"
- If empty: Shows "No valid glyph data found in CSV"

### Animation Frame Rate

- **60ms per frame** = ~16.7 fps
- **Total duration**: ~6 seconds (100 frames)
- Smooth and visible propagation at human-eye speed
- Can be adjusted by modifying `playbackInterval = setInterval(..., 60)`

### Activation Formula (from simulator)

```
A(t+1) = A(t) × decay_rate × (1 + gravity_coupling)

Where:
- decay_rate = 0.95 per timestep
- gravity_coupling = gravity_force × resonance_alignment
- Result: Activation spreads faster through high-gravity edges
```

This is why you see different propagation speeds:
- High-gravity edges: rapid spread
- Low-gravity edges: slow spread
- No edges: no spread (isolated nodes stay inactive)

---

## Console Diagnostics

Press **F12 → Console** to see:

**Data Loading:**
```
[Activation] ✓ Loaded from: ./activation_timeseries.csv
[Activation] ✓ Parsed 600 glyphs with 100 timesteps
[Playback] ✓ Controls ready (100 timesteps)
```

**Playback Events:**
```
▶ Activation playback started
⏸ Playback paused
```

**Errors (if any):**
```
[Activation] ✗ Parse error: CSV has no data rows
[Playback] Error initializing controls: Cannot read property 'length' of undefined
```

---

## Keyboard Controls Reference

| Key | Action |
|-----|--------|
| **Space** | Play/Pause |
| **← Arrow** | Step backward |
| **→ Arrow** | Step forward |
| **Home** | Go to start |
| **End** | Go to end |

---

## Troubleshooting

### "Playback controls not showing"

**Cause**: `activation_timeseries.csv` not found
**Solution**:
1. Check file exists: `ls -la /home/daveswo/activation_timeseries.csv`
2. Verify HTTP server serving it: check browser Network tab (F12 → Network)
3. Check console (F12 → Console) for error messages
4. See `DATA_LOADING_DIAGNOSTICS.md` for file path help

### "Play button doesn't work"

**Cause**: Activation data failed to parse
**Solution**:
1. Open console (F12 → Console)
2. Look for `[Activation]` messages
3. Check CSV format (should be: glyph_id, t0, t1, ..., t99)
4. Verify no missing columns

### "Nodes don't glow or change size"

**Cause**: Activation visualization not updating
**Solution**:
1. Make sure you clicked Play or moved the slider
2. Check console for `[Playback]` messages
3. Verify activation data parsed successfully
4. Try refreshing page (F5)

### "Playback is too fast/slow"

**Cause**: Default 60ms per frame may not suit your hardware
**Solution**:
- Open browser DevTools (F12)
- Find line: `}, 60);` in the togglePlayback function
- Change 60 to:
  - **40** = faster (40ms per frame)
  - **100** = slower (100ms per frame)
- Refresh page

### "CSV file error"

**Symptom**: "Activation data not available"
**Check**:
1. File exists in same directory as HTML
2. File is readable: `chmod 644 activation_timeseries.csv`
3. File is not corrupted: `head -5 activation_timeseries.csv`
4. First row is headers: `glyph_id,t0,t1,...`
5. Data rows have 601 values (1 ID + 100 timesteps)

---

## Advanced: Customization

### Change Animation Speed

In the JavaScript code, find:
```javascript
playbackInterval = setInterval(() => {
    // ...
}, 60);  // <-- This number
```

Change 60 to:
- **30** = very fast
- **60** = normal (recommended)
- **100** = slow
- **200** = very slow (good for analysis)

### Change Glow Effect Intensity

Find the glow rendering code:
```javascript
.attr('opacity', activation * 0.3)  // <-- This multiplier
```

Change 0.3 to:
- **0.1** = subtle glow
- **0.3** = normal glow (recommended)
- **0.5** = intense glow

### Change Pulse Effect Magnitude

Find the size scaling:
```javascript
const scale = 1 + (activation * 0.5);  // <-- This multiplier
```

Change 0.5 to:
- **0.2** = subtle pulse
- **0.5** = normal pulse (recommended)
- **1.0** = dramatic pulse

---

## Example Scenarios

### Scenario 1: Watch G001 Activation Spread

1. Open semantic_gravity_viewer.html
2. Click Play
3. Watch G001 (Neural category, bright blue)
4. See activation spread to Neural neighbors first (gravity)
5. Then spread to other categories (weaker gravity)
6. Note which glyphs activate late (far in semantic space)

### Scenario 2: Identify Semantic Bridges

1. Play through a few cycles (6 seconds each)
2. Watch for glyphs that light up between clusters
3. These are **bridging glyphs** (connect semantic areas)
4. High-degree bridging nodes = important for cognition

### Scenario 3: Find Isolated Clusters

1. Play and pause at t=30 (mid-propagation)
2. Look for clusters that haven't activated yet
3. These are **semantically distant** from seed glyphs
4. Low gravity coupling with main network

### Scenario 4: Analyze Decay Pattern

1. Scrub to t=50 (decay phase)
2. Most glyphs should be dim (low activation)
3. Only **high-connectivity nodes** stay bright
4. Shows which glyphs maintain sustained activation

---

## API Reference

### togglePlayback()
```javascript
togglePlayback()
```
Toggles between playing and paused states.
- If playing: stops playback
- If paused: starts playback
- Returns: nothing (modifies global `isPlaying`)

### updateActivationVisualization()
```javascript
updateActivationVisualization()
```
Updates all nodes, edges, and UI based on current timestep.
- Called continuously during playback
- Called on slider change
- Called on keyboard navigation

### updatePlaybackControls()
```javascript
updatePlaybackControls()
```
Initializes playback UI based on loaded CSV data.
- Sets max timestep
- Enables playback section
- Validates data

### parseActivationCSV(csv)
```javascript
const data = parseActivationCSV(csvString)
```
Parses CSV string into activation data structure.
- **Input**: Raw CSV text
- **Output**: `{ glyphId: [t0, t1, ..., t99], ... }`
- **Returns**: null if parsing fails

---

## Integration with Command Panel

The same activation playback works in `glyph_cp.html` Network tab:

1. Open http://localhost:8000/glyph_cp.html
2. Click a glyph in left pane
3. Click "Network" tab in right pane
4. Same playback controls appear
5. Same keyboard shortcuts work

---

## Performance

### System Requirements

- **CPU**: Smooth playback requires modern CPU
  - D3.js simulation: ~16ms per frame
  - Activation update: ~10ms per frame
  - Total: ~26ms per frame = ~38 fps

- **Memory**:
  - CSV parsing: ~10 MB (600 glyphs × 100 timesteps)
  - D3 simulation: ~50 MB
  - Total: ~60 MB (typical browser usage)

- **Browser Support**:
  - Chrome 90+ ✅
  - Firefox 88+ ✅
  - Safari 14+ ✅
  - Edge 90+ ✅

### Optimization Tips

If playback is sluggish:
1. Close other browser tabs
2. Increase frame time (change 60ms to 100ms)
3. Use Chrome (faster D3.js rendering)
4. Clear browser cache (F12 → Network → Disable cache, then F5)

---

## See Also

- `LEDONOVA_COGNITION_ENGINE_v1.0.md` — Full technical spec
- `VISUALIZATION_LAYER_INTEGRATION_GUIDE.md` — UI integration
- `DATA_LOADING_DIAGNOSTICS.md` — File loading & troubleshooting
- `SEMANTIC_GRAVITY_SIMULATOR_GUIDE.md` — How data is generated

---

## Summary

**Activation Playback** shows how meaning spreads through the LEDONOVA network:

✅ **Animated visualization** of semantic gravity coupling
✅ **Real-time glow & pulse** effects based on activation
✅ **Interactive slider** for timeline scrubbing
✅ **Keyboard shortcuts** for detailed control
✅ **Edge highlighting** showing propagation paths
✅ **Loop playback** repeating 100-timestep cycle

**Get started**: Open semantic_gravity_viewer.html and click **▶ Play**

---

**Status**: ✅ Complete and Ready to Use
**Last Updated**: 2025-12-26
**System**: LEDONOVA Cognition Engine v1.0
