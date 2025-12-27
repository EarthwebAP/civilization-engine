# Browser Testing Guide — Activation Playback

**Status**: ✅ Ready to Test
**Date**: 2025-12-26
**Tested**: Server running, all files serving correctly

---

## Server Status ✅

```
✅ HTTP Server: Running on localhost:8000
✅ semantic_gravity_viewer.html: SERVING
✅ gravity_simulation.json: SERVING (600 nodes, 179K edges)
✅ activation_timeseries.csv: SERVING (600 glyphs × 100 timesteps)
✅ glyph_metrics_600.csv: SERVING
```

All required files are accessible from the browser.

---

## Step-by-Step Testing

### Step 1: Open the Viewer

**URL**: http://localhost:8000/semantic_gravity_viewer.html

**Expected Result:**
- Page loads in 2-3 seconds
- Title shows: "Semantic Gravity Viewer — LEDONOVA Cognition Engine"
- Network visualization appears with 600 nodes
- Nodes colored by category:
  - 🔵 Blue = Neural
  - 🔴 Red = Propulsion
  - 🟢 Green = Navigation
  - 🟡 Yellow = Communication
  - 🟠 Orange = Energy
  - 🟣 Purple = Defense
  - 🟢 Teal = Life-Support
  - 🟣 Lavender = Research

**If page doesn't load:**
- Check console: F12 → Console tab
- Look for errors starting with `[Network]` or `[Activation]`
- Verify server is running: `ps aux | grep http.server`

---

### Step 2: Check Playback Controls

**Look for:**
1. **Playback Section** — appears below controls
   - Should show: `▶ Play` button
   - Should show: Time slider
   - Should show: `Activation: 0/100` label

**If controls don't appear:**
- Activation data didn't load
- Check console for `[Activation]` error messages
- Verify `activation_timeseries.csv` file exists: `ls -la activation_timeseries.csv`

---

### Step 3: Click Play Button

**Action**: Click the `▶ Play` button

**Expected Result (Immediate):**
- Button text changes to `⏸ Pause`
- Toast notification: "▶ Activation playback started"
- Time display updates: `Activation: 0/100`

**Expected Result (Visual - over 6 seconds):**
- Nodes gradually brighten and fade in a wave
- G001, G002, G003 glow first (seed glyphs)
- Activation spreads outward through the network
- Nodes have semi-transparent halos around them
- Edges connecting active nodes highlight
- After ~6 seconds, animation loops back to start

**If animation doesn't start:**
- Check console (F12 → Console)
- Look for `[Playback]` messages
- Try pressing Space key instead
- Refresh page (F5) and try again

---

### Step 4: Observe Visual Effects

**What to Watch:**

**Node Brightness:**
- Brightest nodes = highest activation
- Dim nodes = low activation
- Animation flows across the network
- Similar glyphs activate together (gravity clustering)

**Node Pulse (Size):**
- Nodes slightly enlarge during high activation
- Creates pulsing effect as waves spread
- Size returns to normal as activation decays

**Glow Halos:**
- Semi-transparent colored circles around active nodes
- Color matches glyph category
- Most visible around G001, G002, G003
- Spreads outward in waves

**Edge Highlighting:**
- Edges between active glyphs become more visible
- Shows information flow paths
- Highlights semantic relationships

**Time Display:**
- Updates in real-time: `Activation: 15/100`
- Shows current frame out of 100 total

---

### Step 5: Test Playback Controls

#### Play/Pause Toggle

**Action 1**: Click `⏸ Pause` button (while playing)

**Expected**:
- Animation stops immediately
- Button changes back to `▶ Play`
- Toast shows: "⏸ Playback paused"
- Network frozen at current frame

**Action 2**: Click `▶ Play` button again

**Expected**:
- Animation resumes from same point
- No jump or restart
- Continues smoothly

#### Timeline Slider

**Action**: Drag the slider to different positions

**Expected**:
- Animation pauses automatically
- Network updates to show that timestep
- Node activation/brightness changes immediately
- Time display updates: `Activation: 42/100`

**Action**: Click at a specific point on slider

**Expected**:
- Jumps to that timestep instantly
- Animation stops
- Nodes update to match new timestep

---

### Step 6: Test Keyboard Shortcuts

#### Space Key

**Action**: Press Space

**Expected**:
- Toggles play/pause
- Button state changes
- Animation starts/stops

#### Arrow Keys

**Action**: Press **← (left arrow)**

**Expected**:
- Playback pauses (if playing)
- Goes back 1 frame
- Network updates
- Time decreases by 1

**Action**: Press **→ (right arrow)**

**Expected**:
- Playback pauses (if playing)
- Advances 1 frame
- Network updates
- Time increases by 1

#### Home Key

**Action**: Press **Home**

**Expected**:
- Jumps to start (t=0)
- G001, G002, G003 are brightest
- Most other glyphs dim

#### End Key

**Action**: Press **End**

**Expected**:
- Jumps to end (t=100)
- Most glyphs are dim (decay phase)
- Only high-connectivity nodes stay bright

---

### Step 7: Check Console Diagnostics

**Action**: Open browser console (F12 → Console tab)

**Look for messages:**

**Successful Loading:**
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

**If you see errors:**
```
[Activation] ✗ Parse error: ...
[Playback] Error initializing controls: ...
```

Check `DATA_LOADING_DIAGNOSTICS.md` for troubleshooting.

---

### Step 8: Explore the Network

**Interactive Features:**

1. **Hover over nodes** (optional, shows name)
2. **Click on nodes** to select
3. **Watch propagation patterns**
4. **Note semantic clustering** (similar glyphs group together)

---

## What You Should See

### Phase 0 (t=0-5): Seed Activation
- G001, G002, G003 are brightest
- Clear halos around seed glyphs
- Strong glow effect

### Phase 1 (t=5-20): Initial Spread
- Neural neighbors light up
- Activation spreads to high-gravity edges
- Visual wave spreading outward

### Phase 2 (t=20-50): Broader Propagation
- Reaches further clusters
- Less similar glyphs activate (weaker gravity)
- Multiple wave fronts visible

### Phase 3 (t=50-100): Decay
- Overall brightness decreases
- Only high-connectivity nodes stay bright
- Shows which glyphs sustain activation

---

## Test Results Template

Use this to document your testing:

```
Date: [date]
Browser: [Chrome/Firefox/Safari/Edge + version]

✅ Page loads
✅ Network renders (600 nodes visible)
✅ Playback controls appear
✅ Play button toggles
✅ Animation is smooth
✅ Nodes brighten/dim
✅ Glow halos visible
✅ Edges highlight
✅ Slider works
✅ Keyboard shortcuts work
✅ Console shows no errors
✅ Looping works (goes to end then restarts)

Performance:
- Frame rate: [smooth/acceptable/choppy]
- CPU usage: [low/medium/high]

Notes:
- [any observations]
```

---

## Performance Expectations

### Expected Performance
- Frame rate: 16.7 fps (60ms per frame)
- Smooth animation across 600 nodes
- Responsive to mouse/keyboard input
- No lag or stuttering

### Factors Affecting Performance
- Browser (Chrome fastest, Safari slower)
- Other tabs/applications running
- System CPU/memory usage
- Monitor refresh rate

### If Performance is Poor

1. **Close other browser tabs**
2. **Restart browser**
3. **Increase frame time** (slower animation):
   - Open DevTools (F12)
   - Edit `playbackInterval` value: change 60 to 100
4. **Disable browser extensions**
5. **Try different browser** (Chrome recommended)

---

## Common Issues & Solutions

### "Playback controls don't appear"
- Activation CSV didn't load
- Check console (F12) for errors
- Verify file: `ls activation_timeseries.csv`
- Refresh page (F5)

### "Play button doesn't work"
- Click it, nothing happens
- Try pressing Space key instead
- Check console for error messages
- Restart animation from beginning

### "Animation is choppy/slow"
- Normal if system is busy
- Try restarting browser
- Close other tabs
- Increase frame time (slower animation)

### "Nodes don't glow"
- Visual effect may be subtle
- Look at seed glyphs (G001, G002, G003) first
- They should have bright halos
- Try different browser (Chrome recommended)

### "Keyboard shortcuts don't work"
- Make sure focus is on page (click page first)
- Try clicking Play/Pause button instead
- Check console for errors

---

## Browser Compatibility

| Browser | Version | Status | Notes |
|---------|---------|--------|-------|
| Chrome | 90+ | ✅ Full | Recommended, fastest |
| Firefox | 88+ | ✅ Full | Good performance |
| Safari | 14+ | ✅ Full | May be slower |
| Edge | 90+ | ✅ Full | Good performance |

---

## Detailed Test Scenario

### "Watch Activation Propagation"

1. Open http://localhost:8000/semantic_gravity_viewer.html
2. Wait for network to load
3. Click **▶ Play**
4. **Watch for 6 seconds** and observe:
   - Where does activation start? (G001, G002, G003)
   - Which glyphs light up first? (Neural neighbors)
   - What pattern does it follow? (Gravity-weighted spreading)
   - Where does it spread slowest? (Distant clusters)
   - What's the decay pattern? (Exponential fade)

---

## Advanced Testing

### Console Script

To verify data in browser console (F12 → Console):

```javascript
// Check if activation data loaded
console.log(activationData ? '✅ Data loaded' : '❌ No data');
console.log(Object.keys(activationData).length + ' glyphs');

// Check current timestep
console.log('Current frame: ' + currentTimestep);

// Check max timestep
console.log('Max frames: ' + document.getElementById('max-timestep').textContent);

// Manually play
togglePlayback();  // Starts/stops animation
```

### Network Tab Testing

1. Open F12 → Network tab
2. Reload page
3. Check that these load:
   - ✅ semantic_gravity_viewer.html (HTML)
   - ✅ d3.v7.min.js (D3 library from CDN)
   - ✅ gravity_simulation.json (5-10 MB)
   - ✅ activation_timeseries.csv (400 KB)
   - ✅ glyph_metrics_600.csv (25 KB)

---

## Report Issues

If you find problems during testing:

1. **Document what you did** (steps to reproduce)
2. **Take a screenshot** (if possible)
3. **Check console** (F12 → Console)
4. **Look for error messages** (starting with `[Activation]` or `[Playback]`)
5. **Note browser/version**
6. **Report to**: `DATA_LOADING_DIAGNOSTICS.md` (troubleshooting section)

---

## Success Criteria

✅ **Activation Playback is working correctly if:**

1. Page loads in 2-3 seconds
2. Network renders with 600 nodes
3. Playback controls appear
4. Play/Pause button works
5. Animation runs smoothly (16.7 fps)
6. Nodes brighten and fade realistically
7. Glow halos are visible
8. Edges highlight during propagation
9. Slider scrubbing works
10. Keyboard shortcuts respond
11. Animation loops correctly
12. Console shows success messages
13. No errors in console

**If all ✅, activation playback is fully functional!**

---

## Next Steps After Testing

### If Everything Works ✅
- Enjoy exploring the semantic network!
- Try different timesteps to see activation patterns
- Watch how meaning propagates through glyphs
- Note which areas have strong/weak coupling

### If Issues Found ❌
- Check `DATA_LOADING_DIAGNOSTICS.md`
- Follow troubleshooting steps
- Check console for specific errors
- Verify all files are in place and accessible

---

## Summary

**To test activation playback:**

1. Open: http://localhost:8000/semantic_gravity_viewer.html
2. Wait for network to load (2-3 seconds)
3. Click **▶ Play** button
4. Observe activation spreading through 600 glyphs
5. Test slider, keyboard, and playback controls
6. Check browser console (F12) for success messages

**Expected result:** Smooth 6-second animation of activation propagation with visual effects (glow, pulse, edge highlighting).

---

**Status**: ✅ All Systems Ready for Testing
**Date**: 2025-12-26
**System**: LEDONOVA Cognition Engine v1.0
