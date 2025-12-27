# LEDONOVA — Data Loading Diagnostics & Recovery Guide

**Status**: 🔧 Data Loading Logic Updated (v2)
**Last Updated**: 2025-12-26
**Issue Addressed**: "Error loading network data — Make sure gravity_simulation.json is in the same directory"

---

## What Was Fixed

The visualization interfaces now have **robust file-loading logic** with:

✅ **Multiple Fallback Paths** — Tries 4 different location patterns for each file
✅ **Detailed Console Logging** — Every attempt is logged with [PREFIX] tags
✅ **Clear Error Messages** — Shows exactly which paths were tried
✅ **Graceful Degradation** — Falls back to sample data if needed
✅ **No Silent Failures** — All errors logged to console

---

## Files Updated

### 1. **semantic_gravity_viewer.html**
- **What was fixed**: Network data loading (`gravity_simulation.json`)
- **How it works**:
  - Tries 4 paths in order
  - Each attempt logged with `[Network]` prefix
  - Shows attempted paths in UI if all fail
  - Error message displays where it looked for the file

**Paths attempted (in order):**
```
1. ./gravity_simulation.json
2. gravity_simulation.json
3. ./data/gravity_simulation.json
4. /gravity_simulation.json
```

### 2. **glyph_cp.html** (Command Panel)
- **Metrics file**: `glyph_metrics_600.csv`
  - Tries 4 paths with fallback to sample data
  - Logged with `[Metrics CP]` prefix

- **Network file**: `gravity_simulation.json`
  - Tries 4 paths (optional, graceful failure)
  - Logged with `[Network CP]` prefix

### 3. **glyph_atlas.html** (Standalone)
- **Metrics file**: `glyph_metrics_600.csv` → `.json` → sample data
  - Logged with `[Metrics]` prefix

- **Network file**: `gravity_simulation.json`
  - Tries 4 paths with `[Gravity Atlas]` prefix

- **Activation file**: `activation_timeseries.csv`
  - Tries 4 paths with `[Activation Atlas]` prefix

---

## How to Diagnose Issues

### Step 1: Open Browser Console

Press **F12** (or Cmd+Option+I on Mac) → Select **Console** tab

### Step 2: Look for Diagnostic Messages

You'll see messages like:

**Success case:**
```
[Network] Attempting to load from: ./gravity_simulation.json
[Network] ✓ Successfully loaded from: ./gravity_simulation.json
[Network] ✓ Data loaded successfully (600 nodes)
```

**Failure case:**
```
[Network] Attempting to load from: ./gravity_simulation.json
[Network] ✗ Failed (HTTP 404): ./gravity_simulation.json
[Network] Attempting to load from: gravity_simulation.json
[Network] ✗ Failed (HTTP 404): gravity_simulation.json
[Network] Attempting to load from: ./data/gravity_simulation.json
[Network] ✗ Failed (HTTP 404): ./data/gravity_simulation.json
[Network] Attempting to load from: /gravity_simulation.json
[Network] ✗ Failed (HTTP 404): /gravity_simulation.json
[ERROR] Could not load gravity_simulation.json from any of these paths
```

### Step 3: Interpret the Messages

| Message | Meaning |
|---------|---------|
| `✓ Successfully loaded from` | File found! Data is loading. |
| `✗ Failed (HTTP 404)` | File not found at that location. |
| `✗ Fetch failed` | Network error or CORS issue. |
| `Data loaded successfully (X nodes)` | Network data ready. |
| `Could not load ... from any of these paths` | File doesn't exist anywhere. |

---

## Common Issues & Solutions

### Issue 1: "Error loading network data"

**Symptom**:
- UI shows red error message
- Console shows 404 for all 4 gravity paths

**Cause**:
- `gravity_simulation.json` file doesn't exist
- File is in wrong location

**Solution**:

**Option A: Generate the data file**
```bash
cd /home/daveswo
python3 << 'EOF'
import sys
sys.path.insert(0, '.')
from semantic_gravity_simulator import SemanticGravitySimulator, SimulationConfig, create_sample_glyph_csv

# Generate 600-glyph metrics
create_sample_glyph_csv('glyph_metrics_600.csv', num_glyphs=600)

# Initialize and run simulator
config = SimulationConfig(iteration_limit=150, convergence_threshold=0.05)
sim = SemanticGravitySimulator(config)
sim.load_glyphs_from_csv('glyph_metrics_600.csv')
sim.build_gravity_network()
sim.initialize_layout_random(seed=42)
sim.run_layout_simulation()
sim.activate_glyphs([1, 2, 3])
sim.run_activation_simulation(timesteps=100)
sim.export_to_json('gravity_simulation.json')
sim.export_activation_timeseries('activation_timeseries.csv')
print("✓ All files generated")
EOF
```

**Option B: Place file in correct location**
```bash
# File should be in same directory as HTML files
ls -la /home/daveswo/gravity_simulation.json

# If file is elsewhere, copy it:
cp /path/to/gravity_simulation.json /home/daveswo/
```

**Option C: Create data/ subdirectory**
```bash
# If you prefer to organize data files:
mkdir -p /home/daveswo/data
cp gravity_simulation.json /home/daveswo/data/
```

### Issue 2: "Using sample data"

**Symptom**:
- Toast notification says "Using sample data"
- Only 15 documented glyphs shown

**Cause**:
- `glyph_metrics_600.csv` not found
- Interface falls back to built-in sample data

**Solution**:
```bash
cd /home/daveswo
python3 << 'EOF'
from semantic_gravity_simulator import create_sample_glyph_csv
create_sample_glyph_csv('glyph_metrics_600.csv', num_glyphs=600)
print("✓ Generated glyph_metrics_600.csv")
EOF
```

### Issue 3: Network tab shows empty

**Symptom**:
- Network tab exists but shows "Network data not found" message
- No nodes or edges visible

**Cause**:
- `gravity_simulation.json` loaded but is corrupted or incomplete
- Check file size: should be 50-100 MB

**Solution**:
```bash
# Check file size
ls -lh /home/daveswo/gravity_simulation.json

# Validate JSON
python3 -m json.tool /home/daveswo/gravity_simulation.json > /dev/null && echo "✓ Valid JSON" || echo "✗ Corrupted JSON"

# Regenerate if corrupted
cd /home/daveswo
python3 run_simulator_example.py
```

### Issue 4: Activation playback not available

**Symptom**:
- Toast says "Network data loaded" but "Activation data not available"
- Playback controls don't appear

**Cause**:
- `activation_timeseries.csv` not found (optional file)
- This is normal — activation visualization is optional

**Solution**:
Generate it with the simulator:
```bash
cd /home/daveswo
python3 << 'EOF'
# ... (run simulator as above)
# The simulator.export_activation_timeseries() call will create it
EOF
```

### Issue 5: Server not found / localhost not responding

**Symptom**:
- Browser shows "Cannot GET /glyph_cp.html"
- Connection refused error

**Cause**:
- Python HTTP server not running
- Running on wrong port

**Solution**:
```bash
cd /home/daveswo
python3 -m http.server 8000

# Output should show:
# Serving HTTP on 0.0.0.0 port 8000 (http://0.0.0.0:8000/) ...
```

Then navigate to: **http://localhost:8000/glyph_cp.html**

### Issue 6: CORS or "Fetch failed" errors

**Symptom**:
- Console shows fetch errors
- "Fetch failed: ./gravity_simulation.json"

**Cause**:
- File-serving issue (usually not a problem with Python HTTP server)
- May indicate file permissions

**Solution**:
```bash
# Check file exists and is readable
ls -la /home/daveswo/gravity_simulation.json

# Set readable permissions
chmod 644 /home/daveswo/*.csv /home/daveswo/*.json

# Restart HTTP server
# (Ctrl+C to stop, then restart)
python3 -m http.server 8000
```

---

## How File Loading Works

### For Each Visualization Interface

**1. Start Page Load**
```javascript
loadData()
  ↓
  Attempt paths for metrics file (CSV/JSON)
  ↓
  Load glyphs into interface
  ↓
  Attempt paths for network file (async)
  ↓
  Attempt paths for activation file (async, optional)
```

**2. For Each File**
```javascript
for (const path of [path1, path2, path3, path4]) {
    try {
        fetch(path)
        if (response.ok) {
            // SUCCESS - Use this file
            return;
        } else {
            // 404 Not Found - Try next path
        }
    } catch (err) {
        // Fetch failed - Try next path
    }
}
// All paths failed - Fall back to sample data or show error
```

**3. Console Output**
```
[Prefix] Attempting to load from: path1
[Prefix] ✗ Failed (HTTP 404): path1
[Prefix] Attempting to load from: path2
[Prefix] ✓ Successfully loaded from: path2
[Prefix] ✓ Data loaded successfully (X items)
```

---

## Check Your Current Setup

### 1. Verify All Files Exist

```bash
cd /home/daveswo

# Core files (must exist)
ls -la glyph_cp.html                 # Command Panel
ls -la glyph_atlas.html              # Atlas
ls -la semantic_gravity_viewer.html   # Viewer

# Data files (CSV/JSON - should exist after generation)
ls -la glyph_metrics_600.csv         # Metrics (23 KB)
ls -la gravity_simulation.json       # Network (50-100 MB)
ls -la activation_timeseries.csv     # Activation (200-500 KB)
```

### 2. Verify HTTP Server

```bash
# In one terminal, check if server is running
ps aux | grep "http.server"

# Expected output:
# python3 -m http.server 8000

# If not running, start it:
cd /home/daveswo
python3 -m http.server 8000
```

### 3. Test in Browser

1. Open http://localhost:8000/glyph_cp.html
2. Open Browser Console (F12 → Console)
3. Look for `[Metrics CP]` and `[Network CP]` messages
4. Check if any show `✓ Successfully loaded from`

### 4. Verify Data Quality

```bash
# Check file sizes
du -h /home/daveswo/glyph_metrics_600.csv
du -h /home/daveswo/gravity_simulation.json
du -h /home/daveswo/activation_timeseries.csv

# Expected sizes:
# glyph_metrics_600.csv  — 15-30 KB
# gravity_simulation.json — 50-150 MB
# activation_timeseries.csv — 200-500 KB

# Check JSON validity
python3 -c "import json; json.load(open('/home/daveswo/gravity_simulation.json'))" && echo "✓ Valid JSON"

# Check CSV validity
head /home/daveswo/glyph_metrics_600.csv
# Should show: id,name,category,power,complexity,resonance,stability,connectivity,affinity
```

---

## Quick Recovery Checklist

If something isn't working:

- [ ] Press **F12** to open Browser Console
- [ ] Check for `[Network]` or `[Metrics]` prefixed messages
- [ ] Look for `✓ Successfully loaded` or `✗ Failed (HTTP 404)`
- [ ] If all paths show 404, file doesn't exist → Generate it
- [ ] If fetch failed, check HTTP server is running
- [ ] If JSON is corrupted, regenerate it
- [ ] If sample data is shown, that means real data isn't available (ok, but limited)
- [ ] Verify paths match: paths tried are `./file`, `file`, `./data/file`, `/file`

---

## Console Log Prefixes Reference

| Prefix | File | Location |
|--------|------|----------|
| `[Metrics CP]` | glyph_metrics_600.csv | glyph_cp.html |
| `[Network CP]` | gravity_simulation.json | glyph_cp.html |
| `[Metrics]` | glyph_metrics_600.csv | glyph_atlas.html |
| `[Gravity Atlas]` | gravity_simulation.json | glyph_atlas.html |
| `[Activation Atlas]` | activation_timeseries.csv | glyph_atlas.html |
| `[Network]` | gravity_simulation.json | semantic_gravity_viewer.html |
| `[Activation]` | activation_timeseries.csv | semantic_gravity_viewer.html |

---

## Advanced: Manual File Generation

If you need to generate data files manually:

```python
import sys
sys.path.insert(0, '/home/daveswo')

from semantic_gravity_simulator import (
    SemanticGravitySimulator,
    SimulationConfig,
    create_sample_glyph_csv,
)

# Step 1: Generate metrics
print("[1/6] Generating metrics...")
create_sample_glyph_csv('/home/daveswo/glyph_metrics_600.csv', num_glyphs=600)

# Step 2: Initialize simulator
print("[2/6] Initializing simulator...")
config = SimulationConfig(
    iteration_limit=150,
    convergence_threshold=0.05,
    gravity_scale=1.0,
    activation_decay_rate=0.95,
)
sim = SemanticGravitySimulator(config)

# Step 3: Load glyphs
print("[3/6] Loading glyphs...")
sim.load_glyphs_from_csv('/home/daveswo/glyph_metrics_600.csv')

# Step 4: Build network
print("[4/6] Building gravity network...")
sim.build_gravity_network()

# Step 5: Layout
print("[5/6] Computing layout...")
sim.initialize_layout_random(seed=42)
sim.run_layout_simulation()
sim.activate_glyphs([1, 2, 3])
sim.run_activation_simulation(timesteps=100)

# Step 6: Export
print("[6/6] Exporting...")
sim.export_to_json('/home/daveswo/gravity_simulation.json')
sim.export_activation_timeseries('/home/daveswo/activation_timeseries.csv')

print("✓ All files generated successfully")
```

---

## Status: Fixed ✅

All three visualization interfaces now have:
- ✅ Robust multi-path file loading
- ✅ Detailed console logging
- ✅ Clear error messages showing which paths were tried
- ✅ Graceful fallbacks to sample data
- ✅ No silent failures

**If you still see "Error loading network data", check console (F12) for detailed diagnostics.**

---

**Questions?** See:
- `LEDONOVA_SETUP_GUIDE.md` — Setup and configuration
- `LEDONOVA_COGNITION_ENGINE_v1.0.md` — Full specification
- `VISUALIZATION_LAYER_INTEGRATION_GUIDE.md` — Integration guide
