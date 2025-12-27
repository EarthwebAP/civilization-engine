# SEMANTIC GRAVITY SIMULATOR — IMPLEMENTATION GUIDE
## For LEDONOVA / LAIN / AURIX Cognition Platform

**Version:** 0.1 (Alpha)
**Status:** Core implementation complete, extensible architecture
**Date:** 2025-12-26

---

## TABLE OF CONTENTS

1. [Overview](#overview)
2. [Data Model](#data-model)
3. [Core Physics](#core-physics)
4. [API Reference](#api-reference)
5. [Usage Examples](#usage-examples)
6. [Visualization](#visualization)
7. [Extension Points](#extension-points)
8. [Performance Considerations](#performance-considerations)

---

## OVERVIEW

### What It Does

The **Semantic Gravity Simulator** treats your 600 glyphs as nodes in a force-directed network where:

1. **Glyphs attract each other** based on semantic similarity (distance in 6D metric space)
2. **Positions settle** into a stable 2D layout via iterative force simulation
3. **Activation propagates** through the network like a "meaning wave"
4. **Time-series data** is recorded for analysis and visualization

### Key Concepts

**Semantic Gravity (F_ij):**
```
F_ij = (W_i * W_j * L_ij) / (D_ij + epsilon)^2

Where:
- W_i = (P_i + R_i + A_i) / 3        [Semantic weight]
- D_ij = Euclidean distance in 6D     [Metric-space distance]
- L_ij = Lineage coupling             [1.0 for v0.1]
- epsilon = 1e-3                      [Avoid division by zero]
```

**Activation Dynamics:**
- Each glyph has activation level ∈ [0, 1]
- Each timestep:
  - Activation decays: `A_new = A_old × decay_rate`
  - Propagates to neighbors scaled by F_ij
  - Clamped to [0, 1] range

**Layout Algorithm:**
- Force-directed (spring-like) model
- Attractive forces: gravity pulls similar glyphs together
- Repulsive forces: pushes distant glyphs apart
- Iterates until convergence

---

## DATA MODEL

### Core Classes

#### `Glyph`
Represents a single glyph with metrics and metadata.

```python
@dataclass
class Glyph:
    id: int                      # Unique ID (1-600)
    name: str                    # Display name
    category: str                # One of 8 categories

    # 6 core metrics (0-100 scale)
    power: float
    complexity: float
    resonance: float
    stability: float
    connectivity: float
    affinity: float

    # Metadata (for future expansion)
    lineage_depth: int = 0
    contributors: List[str] = []
    parent_ids: List[int] = []

    @property
    def semantic_weight(self) -> float:
        """Return (P + R + A) / 3"""

    @property
    def metrics_vector(self) -> np.ndarray:
        """Return 6D vector for distance calculations"""
```

**Key Methods:**
- `to_dict()` — Export as dictionary
- `semantic_weight` — Property for gravity calculations
- `metrics_vector` — Property for distance calculations

---

#### `SemanticGravityEdge`
Represents the gravitational relationship between two glyphs.

```python
@dataclass
class SemanticGravityEdge:
    glyph_i_id: int              # Source glyph ID
    glyph_j_id: int              # Target glyph ID

    # Components
    distance: float              # D_ij (Euclidean in 6D)
    resonance_alignment: float   # 0-1 scale (R alignment)
    lineage_coupling: float      # L_ij (1.0 for v0.1)

    # Computed force
    gravity_force: float         # F_ij
```

---

#### `Vector2D`
Simple 2D vector with arithmetic operations.

```python
@dataclass
class Vector2D:
    x: float
    y: float

    # Operations
    def __add__(self, other): ...
    def __sub__(self, other): ...
    def __mul__(self, scalar): ...
    def magnitude(self): ...
    def normalize(self): ...
    def to_tuple(self) -> Tuple[float, float]: ...
```

---

#### `NodeState`
Per-glyph simulation state: position, velocity, activation.

```python
@dataclass
class NodeState:
    glyph_id: int
    position: Vector2D = Vector2D(0, 0)
    velocity: Vector2D = Vector2D(0, 0)
    force: Vector2D = Vector2D(0, 0)

    # Activation dynamics
    activation_level: float = 0.0      # [0, 1]
    activation_history: List[float] = []  # Time-series

    def to_dict(self) -> dict: ...
```

---

#### `SimulationConfig`
Tunable parameters for layout and activation.

```python
@dataclass
class SimulationConfig:
    # Force-directed layout
    gravity_scale: float = 1.0           # Multiplier for F_ij
    repulsion_scale: float = 0.5         # Repulsion factor
    damping_factor: float = 0.85         # Velocity damping [0, 1]

    # Distance calculations
    distance_epsilon: float = 1e-3       # Avoid division by zero

    # Activation dynamics
    activation_decay_rate: float = 0.95  # Per timestep [0, 1]
    activation_threshold: float = 0.01   # Minimum to propagate
    activation_scale: float = 1.0        # Propagation multiplier

    # Convergence
    max_velocity: float = 5.0            # Prevent instability
    iteration_limit: int = 500           # Max layout iterations
    convergence_threshold: float = 0.01  # Stop threshold
```

---

#### `SemanticGravitySimulator`
Main orchestrator class.

```python
class SemanticGravitySimulator:
    def __init__(self, config: Optional[SimulationConfig] = None)

    # State
    glyphs: Dict[int, Glyph]
    node_states: Dict[int, NodeState]
    edges: Dict[Tuple[int, int], SemanticGravityEdge]
    time_step: int
```

---

### Data Flow

```
CSV (glyph_id, name, category, metrics)
    ↓
load_glyphs_from_csv()
    ↓
glyphs: Dict[int, Glyph]
    ↓
build_gravity_network()
    ↓
edges: Dict[Tuple, SemanticGravityEdge]
    ↓
initialize_layout_random()
    ↓
node_states: Dict[int, NodeState] (with positions)
    ↓
run_layout_simulation()
    ↓
Converged positions in 2D space
    ↓
activate_glyphs() → Set initial activation
    ↓
run_activation_simulation()
    ↓
activation_history: List[float] per glyph
    ↓
export_to_json() / export_activation_timeseries()
    ↓
JSON / CSV for visualization
```

---

## CORE PHYSICS

### 1. Semantic Distance Calculation

**Purpose:** Determine how "far apart" two glyphs are in semantic space.

**Formula:**
```
D_ij = sqrt(
  (P_i - P_j)^2 +
  (C_i - C_j)^2 +
  (R_i - R_j)^2 +
  (S_i - S_j)^2 +
  (K_i - K_j)^2 +
  (A_i - A_j)^2
)
```

**Implementation:**
```python
@staticmethod
def _compute_distance(g_i: Glyph, g_j: Glyph) -> float:
    v_i = g_i.metrics_vector  # 6D vector
    v_j = g_j.metrics_vector
    return float(np.linalg.norm(v_i - v_j))
```

**Interpretation:**
- D_ij ≈ 0: Glyphs are nearly identical in all metrics
- D_ij ≈ 2.45: Completely opposite across all dimensions
- Typical range for diverse glyphs: 0.3–2.0

---

### 2. Resonance Alignment

**Purpose:** Measure how well two glyphs' resonance frequencies match.

**Formula:**
```
R_alignment = max(0, 1.0 - |R_i - R_j| / 100)

Returns [0, 1]:
- 1.0 = Perfect alignment (same resonance)
- 0.0 = Complete mismatch (90+ point difference)
```

**Implementation:**
```python
@staticmethod
def _compute_resonance_alignment(g_i: Glyph, g_j: Glyph) -> float:
    r_diff = abs(g_i.resonance - g_j.resonance)
    return max(0.0, 1.0 - (r_diff / 100.0))
```

---

### 3. Semantic Gravity Force

**Purpose:** Calculate attractive force between two glyphs.

**Formula:**
```
F_ij = (W_i * W_j * L_ij) / (D_ij + epsilon)^2

Where:
- W_i = (P_i + R_i + A_i) / 3
- L_ij = Lineage coupling (1.0 for v0.1)
- epsilon = 1e-3 (numerical stability)

Force scales as:
- W_i * W_j: Stronger for high-power, high-resonance, high-affinity glyphs
- 1 / D_ij^2: Inverse square law (far glyphs have weak force)
```

**Implementation:**
```python
def _compute_gravity_force(
    self,
    g_i: Glyph, g_j: Glyph,
    distance: float,
    lineage_coupling: float
) -> float:
    w_i = g_i.semantic_weight  # (P + R + A) / 3
    w_j = g_j.semantic_weight

    d_safe = max(distance, self.config.distance_epsilon)
    gravity = (w_i * w_j * lineage_coupling) / (d_safe ** 2)

    return gravity * self.config.gravity_scale
```

---

### 4. Force-Directed Layout

**Purpose:** Position nodes in 2D space such that similar glyphs cluster together.

**Algorithm (Simplified Fruchterman-Reingold):**

For each iteration:

1. **Reset forces** to zero for all nodes

2. **Apply gravity forces:**
   - For each edge (i, j):
     - Direction: `δ = position_j - position_i`
     - Magnitude: `|δ| = euclidean distance in 2D`
     - Normalized direction: `δ̂ = δ / |δ|`
     - Attractive force: `F_attract = F_ij × δ̂`
     - Repulsive force (if distant): `F_repel = -repulsion / (|δ| + 1)`
     - Net force on i: `F_i += (F_attract + F_repel)`

3. **Update velocities and positions:**
   - Apply damping: `velocity *= damping_factor`
   - Add force: `velocity += force × 0.01`
   - Cap velocity: `velocity = min(velocity_mag, max_velocity) × velocity_direction`
   - Update position: `position += velocity`

4. **Check convergence:**
   - If max(delta) < convergence_threshold: stop
   - Else: next iteration

**Key Parameters:**
```python
damping_factor = 0.85       # Friction (lower = more stable but slower)
repulsion_scale = 0.5       # Push-apart force for distant nodes
max_velocity = 5.0          # Cap to prevent oscillation
convergence_threshold = 0.01 # Stop when movement < this
```

---

### 5. Activation Propagation

**Purpose:** Simulate "meaning waves" propagating through the semantic network.

**Dynamics (per timestep):**

For each glyph i:

1. **Decay current activation:**
   ```
   A_i(t+1) = A_i(t) × decay_rate
   ```

2. **Receive propagation from neighbors:**
   ```
   For each neighbor j connected to i:
     If A_j(t) > activation_threshold:
       Propagated = A_j(t) × F_ji × activation_scale × 0.1
       Incoming += Propagated
   ```

3. **Update activation (clamped):**
   ```
   A_i(t+1) = min(1.0, A_i(t+1) + Incoming)
   ```

**Parameters:**
```python
activation_decay_rate = 0.95    # Per timestep (0-1)
activation_threshold = 0.01     # Minimum to propagate
activation_scale = 1.0          # Propagation multiplier
```

**Physical Interpretation:**
- Activation is like "semantic energy" spreading through the network
- Strong edges (high F_ij) transmit activation more readily
- Low-activation glyphs don't propagate further
- Exponential decay creates "waves" that fade over time

---

## API REFERENCE

### Initialization

```python
config = SimulationConfig(
    gravity_scale=1.0,
    repulsion_scale=0.5,
    damping_factor=0.85,
    activation_decay_rate=0.95,
)
sim = SemanticGravitySimulator(config)
```

### Loading Data

**From CSV:**
```python
sim.load_glyphs_from_csv('glyphs.csv')
# Expected columns: id, name, category, power, complexity, resonance, stability, connectivity, affinity
```

**Programmatically:**
```python
glyph = Glyph(
    id=1, name='AURIX', category='neural',
    power=92, complexity=68, resonance=85, stability=78, connectivity=64, affinity=88
)
sim.add_glyph(glyph)
```

### Network Construction

```python
sim.build_gravity_network()
# Computes all pairwise F_ij and creates edge set
```

### Layout Simulation

```python
sim.initialize_layout_random(seed=42)
# Random initial positions in [-100, 100] × [-100, 100]

sim.run_layout_simulation(max_iterations=500)
# Iterates until convergence or max iterations
```

### Activation Simulation

```python
sim.activate_glyphs([1, 5, 13], activation_level=1.0)
# Set initial activation for glyphs 1, 5, 13

sim.run_activation_simulation(timesteps=100)
# Propagate activation for 100 timesteps
```

### State Export

```python
sim.export_to_json('simulation.json')
# Exports nodes, edges, positions, activation history

sim.export_activation_timeseries('timeseries.csv')
# Exports per-glyph activation as CSV (timestep × glyph_id)
```

### Visualization

```python
fig, ax = sim.plot_network_layout(figsize=(14, 10))
plt.savefig('network.png')

fig, ax = sim.plot_activation_over_time(glyph_ids=[1, 5, 13])
plt.savefig('activation.png')
```

### Statistics

```python
stats = sim.get_summary_stats()
# Returns:
# {
#   'num_glyphs': 600,
#   'num_edges': 179700,
#   'position_bounds': {'x_min': ..., 'x_max': ..., 'y_min': ..., 'y_max': ...},
#   'activation_stats': {'current_mean': ..., 'current_max': ..., 'current_min': ...}
# }
```

---

## USAGE EXAMPLES

### Example 1: Basic Simulation

```python
from semantic_gravity_simulator import (
    SemanticGravitySimulator,
    SimulationConfig,
    create_sample_glyph_csv
)

# Generate sample data
create_sample_glyph_csv('glyphs.csv', num_glyphs=100)

# Initialize simulator
sim = SemanticGravitySimulator()

# Load data
sim.load_glyphs_from_csv('glyphs.csv')

# Build network
sim.build_gravity_network()

# Run layout
sim.initialize_layout_random()
sim.run_layout_simulation(max_iterations=300)

# Activate and propagate
sim.activate_glyphs([1, 5, 13])
sim.run_activation_simulation(timesteps=100)

# Export
sim.export_to_json('output.json')
sim.export_activation_timeseries('activation.csv')

# Visualize
sim.plot_network_layout()
sim.plot_activation_over_time()
```

### Example 2: Custom Configuration

```python
config = SimulationConfig(
    gravity_scale=2.0,           # Stronger attraction
    repulsion_scale=1.0,         # More repulsion
    damping_factor=0.90,         # Less friction
    activation_decay_rate=0.90,  # Slower decay
    activation_scale=2.0,        # Faster propagation
)

sim = SemanticGravitySimulator(config)
# ... continue as above
```

### Example 3: Multiple Activation Sources

```python
# Start with multiple "seed" glyphs
neural_glyphs = [1, 2, 3, 4, 5]          # Neural category
communication_glyphs = [13, 9, 10]        # Communication category

sim.activate_glyphs(neural_glyphs, activation_level=1.0)
sim.activate_glyphs(communication_glyphs, activation_level=0.5)

sim.run_activation_simulation(timesteps=200)
```

### Example 4: Analyzing Specific Glyphs

```python
# After simulation
for glyph_id in [1, 5, 13]:
    state = sim.node_states[glyph_id]
    glyph = sim.glyphs[glyph_id]

    print(f"{glyph.name}:")
    print(f"  Position: {state.position}")
    print(f"  Final activation: {state.activation_level:.4f}")
    print(f"  Activation history (first 10): {state.activation_history[:10]}")
    print(f"  Peak activation: {max(state.activation_history):.4f}")
```

---

## VISUALIZATION

### Output Formats

#### 1. JSON Export (`export_to_json`)

**Format:**
```json
{
  "nodes": [
    {
      "id": 1,
      "name": "AURIX",
      "category": "neural",
      "metrics": {
        "power": 92,
        "complexity": 68,
        ...
      },
      "position": [42.3, -15.7],
      "activation_level": 0.85,
      "activation_history": [1.0, 0.95, 0.90, ...]
    },
    ...
  ],
  "edges": [
    {
      "source": 1,
      "target": 5,
      "gravity_force": 12456.3,
      "distance": 0.27,
      "resonance_alignment": 0.95
    },
    ...
  ],
  "timesteps": 100
}
```

**Use case:** Feed directly to D3.js or Three.js for interactive visualization.

---

#### 2. CSV Time-Series Export (`export_activation_timeseries`)

**Format:**
```
timestep,glyph_1,glyph_2,glyph_3,...
0,1.0000,0.0000,0.0000,...
1,0.9500,0.0500,0.0050,...
2,0.9025,0.0975,0.0149,...
...
```

**Use case:** Import into pandas, R, or Excel for statistical analysis.

---

#### 3. PNG Visualizations

**Network Layout:**
- Nodes colored by activation level (hot colormap)
- Node size by semantic weight
- Edges shown for high-gravity connections
- Labels for high-weight nodes

**Activation Time-Series:**
- Multiple lines (one per glyph)
- X-axis: timestep
- Y-axis: activation level [0, 1]
- Shows propagation waves

---

### Interactive Visualization (Frontend)

The JSON export can be visualized with D3.js:

```html
<svg id="graph"></svg>

<script src="https://d3js.org/d3.v7.min.js"></script>
<script>
  fetch('simulation.json').then(r => r.json()).then(data => {
    const nodes = data.nodes;
    const edges = data.edges;

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(edges).distance(d => 50 / (d.gravity_force + 1)))
      .force('charge', d3.forceManyBody().strength(-100))
      .force('center', d3.forceCenter(400, 300));

    const svg = d3.select('#graph');
    // ... draw nodes and edges with d3
  });
</script>
```

---

## EXTENSION POINTS

### 1. Lineage-Based Coupling

**Current:** `L_ij = 1.0` (uniform)

**Future:** Use contributor lineage to modulate gravity.

```python
def _compute_lineage_coupling(self, g_i: Glyph, g_j: Glyph) -> float:
    """
    Glyphs with shared ancestors should attract more strongly.
    """
    # Find common ancestors
    ancestors_i = set(g_i.parent_ids)
    ancestors_j = set(g_j.parent_ids)
    common = ancestors_i & ancestors_j

    # Boost coupling if they share lineage
    if common:
        depth_factor = 1.0 + len(common) * 0.1
        return depth_factor
    else:
        # Slight penalty for unrelated glyphs
        return 0.9
```

---

### 2. Category-Specific Modifiers

**Current:** No category effect

**Future:** Same-category glyphs should prefer binding.

```python
def _compute_gravity_force(self, g_i: Glyph, g_j: Glyph, distance: float, lineage_coupling: float) -> float:
    w_i = g_i.semantic_weight
    w_j = g_j.semantic_weight

    d_safe = max(distance, self.config.distance_epsilon)
    gravity = (w_i * w_j * lineage_coupling) / (d_safe ** 2)

    # Category bonus: same category glyphs attract 20% more
    if g_i.category == g_j.category:
        gravity *= 1.2

    return gravity * self.config.gravity_scale
```

---

### 3. Time-Varying Activation Decay

**Current:** Constant decay rate

**Future:** Decay depends on stability.

```python
def run_activation_simulation(self, timesteps: int):
    for t in range(timesteps):
        new_activation = {}

        for glyph_id, state in self.node_states.items():
            glyph = self.glyphs[glyph_id]

            # Decay depends on stability
            stability_factor = 1.0 + (glyph.stability / 200.0)  # 0.5–1.5x
            decay = self.config.activation_decay_rate ** stability_factor

            decayed = state.activation_level * decay

            # ... propagation as before
            incoming = 0.0
            # ... compute incoming activation

            new_activation[glyph_id] = min(1.0, decayed + incoming)

        # Update all
        for glyph_id, new_level in new_activation.items():
            self.node_states[glyph_id].activation_level = new_level
            self.node_states[glyph_id].activation_history.append(new_level)
```

---

### 4. Selective Edge Computing

**Current:** Builds complete graph (O(n²) edges)

**Future:** Only compute edges for "nearby" glyphs in metric space.

```python
def build_gravity_network_sparse(self, distance_threshold: float = 1.5):
    """
    Only create edges between glyphs within distance_threshold in metric space.
    Reduces edges from ~180k (600²) to ~10-20k (sparse).
    """
    glyph_ids = sorted(self.glyphs.keys())

    for i, id_i in enumerate(glyph_ids):
        for j, id_j in enumerate(glyph_ids):
            if i >= j:
                continue

            glyph_i = self.glyphs[id_i]
            glyph_j = self.glyphs[id_j]

            distance = self._compute_distance(glyph_i, glyph_j)

            # Skip if too far
            if distance > distance_threshold:
                continue

            # ... compute and store edge
```

---

### 5. Activation with Decay Functions

**Current:** Exponential decay

**Future:** Support different decay profiles (logarithmic, polynomial, etc.).

```python
class ActivationDecayFunction:
    def __call__(self, activation: float, glyph: Glyph, timestep: int) -> float:
        raise NotImplementedError

class ExponentialDecay(ActivationDecayFunction):
    def __call__(self, activation: float, glyph: Glyph, timestep: int) -> float:
        return activation * 0.95

class StabilityBasedDecay(ActivationDecayFunction):
    def __call__(self, activation: float, glyph: Glyph, timestep: int) -> float:
        factor = 1.0 + (glyph.stability / 200.0)
        return activation * (0.95 ** factor)

# Use in simulation:
sim.config.decay_function = StabilityBasedDecay()
```

---

### 6. Event Logging & Analysis

**Future:** Record all events for offline analysis.

```python
class SimulationEventLog:
    def __init__(self):
        self.events = []

    def log_event(self, event_type: str, data: dict):
        self.events.append({
            'timestep': self.timestep,
            'type': event_type,
            'data': data
        })

    def filter_by_glyph(self, glyph_id: int):
        return [e for e in self.events if e['data'].get('glyph_id') == glyph_id]

# In simulation:
sim.event_log = SimulationEventLog()
sim.event_log.log_event('activation_threshold_crossed', {
    'glyph_id': 5,
    'activation': 0.51
})
```

---

## PERFORMANCE CONSIDERATIONS

### Time Complexity

| Operation | Complexity | Notes |
|-----------|-----------|-------|
| Load N glyphs | O(N) | Linear CSV read |
| Build gravity network | O(N²) | All-pairs distance + force |
| Layout (K iterations) | O(K × E) | E ≈ N² edges, force update per edge |
| Activation (T timesteps) | O(T × E) | Propagation per edge per timestep |
| Export to JSON | O(N + E) | Serialize all nodes and edges |

### For 600 glyphs:
- **N² edges**: 360,000 directed edges (180,000 unique)
- **Layout**: ~5-10 minutes for 500 iterations (depending on hardware)
- **Activation (100 timesteps)**: ~10-20 seconds
- **Full simulation**: ~10-15 minutes total

### Optimization Strategies

**1. Sparse networks (distance threshold):**
```python
sim.build_gravity_network_sparse(distance_threshold=1.5)
# Reduces edges to ~5-10% of full graph
# Layout: 1-2 minutes
```

**2. GPU acceleration (future):**
- Use CuPy or JAX for distance calculations
- Parallelize force updates
- Potential speedup: 10-50x

**3. Approximate layout (Barnes-Hut quadtree):**
- Replace O(N²) repulsion with O(N log N)
- Implement via networkx or custom
- Speedup: 5-10x for large networks

**4. Batch activation propagation:**
- Use sparse matrix multiplication (scipy.sparse)
- Matrix form: A(t+1) = decay × A(t) + F × A(t)
- Speedup: 5-10x

---

### Memory Usage

- **Glyphs**: ~600 × 100 bytes ≈ 60 KB
- **Node states**: ~600 × 500 bytes (positions, velocities, history) ≈ 300 KB
- **Edges**: ~180,000 × 100 bytes ≈ 18 MB
- **Activation history (100 timesteps)**: ~600 × 100 × 8 bytes ≈ 480 KB

**Total**: ~20 MB per simulation

---

## NEXT STEPS

**Completed (v0.1):**
✓ Data model (Glyph, Edge, NodeState)
✓ Semantic gravity calculation
✓ Force-directed layout
✓ Activation propagation
✓ JSON/CSV export
✓ Basic visualization

**Planned (v0.2):**
□ Lineage coupling implementation
□ Category modifiers
□ Event logging
□ Sparse network support
□ Stability-based decay

**Planned (v0.3+):**
□ GPU acceleration (CuPy)
□ Barnes-Hut quadtree
□ Interactive web visualization (D3.js)
□ Meta-level clustering analysis
□ Meaning wave detection algorithm
□ Network topology metrics (centrality, community detection)

---

**Document End**

For questions or contributions, refer to the source code comments and docstrings.
