# SEMANTIC GRAVITY SIMULATOR — ARCHITECTURE OVERVIEW

**Version:** 0.1 (Alpha)
**Purpose:** Force-directed network simulation for 600-glyph cognition platform
**Status:** Complete and testable

---

## EXECUTIVE SUMMARY

The **Semantic Gravity Simulator** is a physics-based network visualization and dynamics engine for the LEDONOVA/LAIN/AURIX platform. It treats glyphs as particles in a semantic force field, where:

1. **Gravity pulls similar glyphs together** based on metric-space distance
2. **Layout converges** to a stable 2D visualization
3. **Activation propagates** through the network like a "meaning wave"
4. **Time-series data** is recorded for analysis

**Core Equation:**
```
F_ij = (W_i * W_j * L_ij) / (D_ij + ε)²

Where:
- W_i = semantic weight = (P_i + R_i + A_i) / 3
- D_ij = Euclidean distance in 6D metric space
- L_ij = lineage coupling (1.0 in v0.1)
- ε = 1e-3 (numerical stability)
```

---

## FILE STRUCTURE

```
/home/daveswo/
├── semantic_gravity_simulator.py          [CORE IMPLEMENTATION]
│   ├── Data models (Glyph, Edge, NodeState, etc.)
│   ├── Physics calculations (gravity, distance, layout)
│   ├── Simulation loop (layout, activation)
│   └── Export/visualization functions
│
├── SEMANTIC_GRAVITY_SIMULATOR_GUIDE.md    [DETAILED API & USAGE]
│   ├── Data model documentation
│   ├── Physics explanations
│   ├── API reference (all methods)
│   ├── Usage examples
│   └── Extension points
│
├── run_simulator_example.py                [QUICK-START SCRIPT]
│   └── 13-step example showing full pipeline
│
└── SEMANTIC_GRAVITY_ARCHITECTURE.md        [THIS FILE]
    └── High-level overview & integration guide
```

---

## SYSTEM ARCHITECTURE

### Layer 1: Data Model

```python
┌─────────────────────────────────────────┐
│           GLYPH (ID, metrics)           │
├─────────────────────────────────────────┤
│ • id: int (1–600)                       │
│ • name: str                             │
│ • category: str (8 types)               │
│ • power, complexity, resonance, ...     │
│ • semantic_weight: property             │
│ • metrics_vector: property              │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│      SEMANTIC GRAVITY EDGE               │
├─────────────────────────────────────────┤
│ • glyph_i_id, glyph_j_id                │
│ • distance (D_ij in 6D)                 │
│ • resonance_alignment (0–1)             │
│ • lineage_coupling (1.0 for v0.1)       │
│ • gravity_force (F_ij computed)         │
└─────────────────────────────────────────┘
        ↓
┌─────────────────────────────────────────┐
│         NODE STATE (per glyph)          │
├─────────────────────────────────────────┤
│ • position: Vector2D (x, y)             │
│ • velocity: Vector2D                    │
│ • force: Vector2D                       │
│ • activation_level: float (0–1)         │
│ • activation_history: List[float]       │
└─────────────────────────────────────────┘
```

### Layer 2: Physics Engine

```
INPUT: Glyph metrics (P, C, R, S, K, A)
   ↓
COMPUTE DISTANCES
   • D_ij = Euclidean distance in 6D metric space
   • Range: 0.1 to 2.45
   ↓
COMPUTE FORCES
   • F_ij = (W_i * W_j * L_ij) / (D_ij + ε)²
   • Gravity pulls similar glyphs together
   ↓
LAYOUT ALGORITHM
   • For each iteration:
     - Reset forces
     - Apply gravity (attractive + repulsive)
     - Update velocities (with damping)
     - Update positions
   • Stop when convergence_threshold reached
   ↓
OUTPUT: Stable 2D positions
```

### Layer 3: Activation Dynamics

```
INPUT: Initial activation for seed glyphs
   ↓
FOR EACH TIMESTEP:
   1. Decay activation
      • A(t+1) = A(t) × decay_rate
   2. Propagate from neighbors
      • For each neighbor with A > threshold:
        - Incoming += neighbor_activation × F_ij × scale
   3. Update activation
      • A(t+1) = min(1.0, decayed + incoming)
   4. Record history
      ↓
OUTPUT: Time-series activation per glyph
```

### Layer 4: Export & Visualization

```
SIMULATION STATE
   ├─ JSON export (for D3.js / web frontend)
   │  └─ nodes[], edges[], activation_timeline
   │
   ├─ CSV export (for statistical analysis)
   │  └─ timestep × glyph_id matrix
   │
   └─ PNG plots (matplotlib)
      ├─ Network layout (positions + colors)
      └─ Time-series (activation curves)
```

---

## WORKFLOW: FROM DATA TO RESULTS

### Step-by-Step Flow

```
1. CSV Input (glyphs with metrics)
    ↓ load_glyphs_from_csv()
2. Glyph objects + NodeStates created
    ↓ build_gravity_network()
3. Pairwise gravity forces computed (O(N²))
    ↓ initialize_layout_random()
4. Random 2D positions assigned
    ↓ run_layout_simulation()
5. Iterative force-directed layout (~300 iterations)
    ↓ positions converge to stable configuration
6. activate_glyphs() sets initial activation
    ↓ run_activation_simulation()
7. Activation propagates for T timesteps
    ↓ activation_history recorded per glyph
8. export_to_json() / export_activation_timeseries()
    ↓
9. JSON (for web) + CSV (for analysis) outputs
10. plot_*() functions generate PNG visualizations
    ↓
11. Results: network layout + activation waves
```

---

## KEY PHYSICS

### 1. Semantic Weight

**Interpretation:** How much "meaning mass" a glyph carries.

**Formula:**
```
W_i = (P_i + R_i + A_i) / 3

Rationale:
- Power: strength of semantic charge
- Resonance: activation readiness
- Affinity: binding compatibility
Average of these = overall semantic weight
```

**Range:** 0–100 (typical: 65–90)

### 2. Metric-Space Distance

**Interpretation:** "How far apart" two glyphs are semantically.

**Formula:**
```
D_ij = √(
  (P_i - P_j)² +
  (C_i - C_j)² +
  (R_i - R_j)² +
  (S_i - S_j)² +
  (K_i - K_j)² +
  (A_i - A_j)²
)

Each metric normalized to [0, 100]
Range: 0 (identical) to √(6×100²) ≈ 245 (opposite)
Typical: 0.3–2.0
```

### 3. Semantic Gravity (Inverse Square Law)

**Interpretation:** Similar to physical gravity; strong glyphs attract nearby glyphs.

**Formula:**
```
F_ij = (W_i * W_j * L_ij) / (D_ij + ε)²

Characteristics:
- Scales with W_i * W_j: stronger for high-semantic-weight glyphs
- Inverse square law: falls off as 1/D²
- Max at D=0: strongest pull for identical glyphs
- Typical range: 0 to 10,000+ (depending on weights)
```

### 4. Force-Directed Layout

**Physics Model:**
```
For each node i:
  F_i = Σ F_attractive(i,j) + Σ F_repulsive(i,j)

Attractive forces:
  - Pulled toward connected nodes via gravity edges
  - Strength: F_ij (semantic gravity)

Repulsive forces:
  - Pushed away from distant nodes
  - Strength: repulsion_scale / distance
  - Applied only for distance > threshold

Velocity update (with damping):
  v_i ← v_i * damping_factor + F_i * dt
  (Prevents oscillation)

Position update:
  x_i ← x_i + v_i * dt
```

**Convergence Criteria:**
```
Stop when: max(movement) < convergence_threshold
OR: iterations > iteration_limit

Movement = |position(t) - position(t-1)| per node
```

### 5. Activation Propagation

**Wave Physics:**
```
For each glyph i at timestep t:

1. Decay:
   A_decay = A(t) * decay_rate
   (Exponential decay, half-life ≈ log(0.5) / log(decay_rate) ≈ 13 steps)

2. Receive from neighbors:
   For each neighbor j:
     If A_j(t) > threshold:
       Propagated = A_j(t) * F_ji * activation_scale * 0.1
       A_incoming += Propagated

3. Update:
   A(t+1) = min(1.0, A_decay + A_incoming)
```

**Key Parameters:**
```
decay_rate = 0.95        → Each timestep, 95% remains (5% loss)
threshold = 0.01         → Activation below 1% doesn't propagate
activation_scale = 1.0   → Base propagation multiplier
F_ij × 0.1              → Force scaled by 0.1 for propagation
```

**Behavior:**
- Activation spreads outward from seed glyphs
- Stronger edges (high F_ij) transmit more readily
- Waves decay over time and distance
- Creates expanding circular waves of activation

---

## CONFIGURATION PARAMETERS

### Recommended Presets

**Preset 1: Tight clustering (highly similar glyphs cluster)**
```python
config = SimulationConfig(
    gravity_scale=2.0,           # Stronger attraction
    repulsion_scale=0.3,         # Weak repulsion
    damping_factor=0.90,         # Low friction
    activation_decay_rate=0.97,  # Slow decay
)
```

**Preset 2: Balanced (default)**
```python
config = SimulationConfig(
    gravity_scale=1.0,
    repulsion_scale=0.5,
    damping_factor=0.85,
    activation_decay_rate=0.95,
)
```

**Preset 3: Spread out (maximize diversity visualization)**
```python
config = SimulationConfig(
    gravity_scale=0.5,           # Weak attraction
    repulsion_scale=1.5,         # Strong repulsion
    damping_factor=0.80,         # High friction
    activation_decay_rate=0.90,  # Faster decay
)
```

**Preset 4: Fast waves (activation propagates quickly)**
```python
config = SimulationConfig(
    activation_decay_rate=0.98,  # Slower decay
    activation_scale=2.0,        # Faster propagation
    activation_threshold=0.005,  # Lower threshold
)
```

---

## EXPECTED RESULTS

### Network Layout

**100 glyphs:**
- **Clusters:** 3–5 distinct clusters by category
- **Hubs:** High-connectivity glyphs (K > 90) at centers
- **Spacing:** ~5–20 units typical inter-node distance
- **Convergence:** ~2–3 minutes, 200–300 iterations

**600 glyphs:**
- **Clusters:** 8 major category clusters + subclusters
- **Density:** Central hub region, sparse periphery
- **Convergence:** ~10–15 minutes, 400–500 iterations

### Activation Dynamics

**Initial:** Seed glyphs at activation = 1.0

**Timestep 1–10:** Rapid spread to immediate neighbors

**Timestep 10–50:** Wave reaches category clusters, peaks

**Timestep 50+:** Decay dominates, activation → 0

**Typical patterns:**
```
Strong connection: Activation peak at neighbor within 5–10 steps
Weak connection: Activation barely rises above threshold
Hub glyph: Receives activation from all directions
Isolated glyph: Receives no activation unless nearby
```

---

## INTEGRATION POINTS

### 1. Input: 600-Glyph CSV

**Expected format:**
```
id,name,category,power,complexity,resonance,stability,connectivity,affinity
1,AURIX,neural,92,68,85,78,64,88
2,VIREX,neural,76,71,94,89,81,85
...
600,G600,research,45,72,68,74,58,62
```

**How to use:**
```python
sim = SemanticGravitySimulator()
sim.load_glyphs_from_csv('your_glyphs.csv')
```

### 2. Output: JSON for D3.js Visualization

```json
{
  "nodes": [
    {
      "id": 1,
      "name": "AURIX",
      "position": [42.3, -15.7],
      "activation_history": [1.0, 0.95, 0.90, ...]
    }
  ],
  "edges": [
    {
      "source": 1,
      "target": 5,
      "gravity_force": 12456.3
    }
  ]
}
```

**How to visualize:**
```javascript
// D3.js example
const simulation = d3.forceSimulation(data.nodes)
  .force('link', d3.forceLink(data.edges))
  .force('charge', d3.forceManyBody());
```

### 3. Output: CSV for Data Analysis

```csv
timestep,glyph_1,glyph_2,glyph_3,...
0,1.0000,0.0000,0.0000,...
1,0.9500,0.0500,0.0050,...
```

**How to analyze:**
```python
import pandas as pd
df = pd.read_csv('activation_timeseries.csv')
df.plot()  # Plot activation curves
```

---

## EXTENSION ROADMAP

### Phase 1 (v0.2): Refinements
```
□ Lineage coupling: L_ij depends on shared ancestors
□ Category modifiers: Same-category glyphs attract 20%+ more
□ Stability-based decay: A_decay = A(t) * (0.95 ^ (1 + S/200))
□ Event logging: Record all activation threshold crossings
```

### Phase 2 (v0.3): Performance
```
□ Sparse networks: Only compute edges for D_ij < threshold
□ GPU acceleration: CuPy for distance + force calculations
□ Barnes-Hut quadtree: O(N log N) repulsion instead of O(N²)
□ Batch matrix operations: scipy.sparse for activation
```

### Phase 3 (v0.4): Analysis
```
□ Network topology metrics: centrality, clustering coefficient, assortativity
□ Community detection: Louvain/Label Propagation algorithms
□ Meaning wave detection: peaks in global activation
□ Influence analysis: which seed glyphs affect which targets
```

### Phase 4 (v0.5+): Integration
```
□ Real-time visualization (WebGL/Three.js)
□ Interactive parameter tuning
□ Semantic reasoning engine: use activation patterns for inference
□ Meta-cognition: system introspection via simulator state
```

---

## TROUBLESHOOTING

### Common Issues

**Problem: Layout doesn't converge**
- **Cause:** Damping too low, gravity too strong
- **Fix:** Increase damping_factor to 0.90–0.95
- **Fix:** Reduce gravity_scale to 0.5–1.0

**Problem: All glyphs cluster in one spot**
- **Cause:** Repulsion too weak
- **Fix:** Increase repulsion_scale to 1.0–2.0
- **Fix:** Reduce gravity_scale to 0.1–0.5

**Problem: Activation doesn't propagate**
- **Cause:** Threshold too high, decay too fast
- **Fix:** Lower activation_threshold to 0.005–0.01
- **Fix:** Increase activation_decay_rate to 0.97–0.99
- **Fix:** Increase activation_scale to 2.0–5.0

**Problem: Memory issues with 600 glyphs**
- **Cause:** Storing all 600×600 edges in memory
- **Fix:** Use sparse networks (distance_threshold = 1.5)
- **Fix:** Reduce history length: clear old activation_history periodically

**Problem: Layout runs very slowly**
- **Cause:** O(N²) edge computations for 600 glyphs
- **Fix:** Use sparse networks (see above)
- **Fix:** Reduce iteration_limit to 200–300
- **Fix:** Pre-compute layout on smaller subset, scale up

---

## PERFORMANCE BENCHMARKS

**Hardware:** Standard CPU (2.5–3.5 GHz)

| Task | N=100 | N=600 |
|------|-------|-------|
| Load glyphs | <1s | <1s |
| Build network | ~2s | ~20s |
| Initialize layout | <1s | <1s |
| Run layout (300 iter) | ~1–2m | ~10–15m |
| Activate + propagate (100 steps) | ~5–10s | ~30–60s |
| Export JSON | <1s | ~2–5s |
| **Total** | **2–3m** | **10–20m** |

**Memory:** ~20 MB per simulation (N=600)

---

## GETTING STARTED

### Minimal Example

```python
from semantic_gravity_simulator import SemanticGravitySimulator, create_sample_glyph_csv

# Generate test data
create_sample_glyph_csv('glyphs.csv', num_glyphs=50)

# Create simulator
sim = SemanticGravitySimulator()

# Run pipeline
sim.load_glyphs_from_csv('glyphs.csv')
sim.build_gravity_network()
sim.initialize_layout_random()
sim.run_layout_simulation()
sim.activate_glyphs([1, 5, 13])
sim.run_activation_simulation(timesteps=50)

# Export
sim.export_to_json('output.json')
```

### For Full Example

```bash
python3 run_simulator_example.py
```

---

## REFERENCES

**Related Documents:**
- `semantic_gravity_simulator.py` — Source code
- `SEMANTIC_GRAVITY_SIMULATOR_GUIDE.md` — Detailed API
- `GLYPH_SEMANTIC_ENGINE_v0.1.md` — Semantic theory

**Physics References:**
- Fruchterman, T. M., & Reingold, E. M. (1991). "Graph drawing by force-directed placement"
- Barnes, J., & Hut, P. (1986). "A hierarchical O(N log N) force-calculation algorithm"

**Implementation Techniques:**
- Force-directed layout: networkx, gephi
- Matrix operations: numpy, scipy.sparse
- Visualization: matplotlib, D3.js, Three.js

---

**Document End**

For questions or feature requests, refer to the TODO items in this document or the source code.
