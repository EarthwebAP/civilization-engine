/**
 * LEDONOVA Routing Formula Module — Phase 3
 * Computes network connections, routing weights, and behavior distributions
 *
 * Formulas:
 * - Routing weight: w(Gi,Gj) = affinity(Gi) × affinity(Gj) / distance(Gi,Gj)
 * - Neighbor discovery: proximity-based + affinity-weighted
 * - Behavior distribution: pull, push, bind, split, merge
 */

const ROUTING_FORMULAS = (() => {
  /**
   * Compute Euclidean distance in glyph space
   * Space: (period, band, category_index)
   * Categories indexed 0-7
   */
  function computeGlyphDistance(glyph1, glyph2, categoryMap = {}) {
    const catIndex1 = categoryMap[glyph1.category] || 0;
    const catIndex2 = categoryMap[glyph2.category] || 0;

    // 3D distance: period, band, category
    const dPeriod = glyph1.period - glyph2.period;
    const dBand = glyph1.band - glyph2.band;
    const dCategory = (catIndex1 - catIndex2) * 2; // Category distance weighted

    const distance = Math.sqrt(dPeriod * dPeriod + dBand * dBand + dCategory * dCategory);
    return Math.max(0.1, distance); // Prevent division by zero
  }

  /**
   * Compute routing weight between two glyphs
   * Formula: w(Gi,Gj) = (affinity_i × affinity_j) / distance(Gi,Gj)
   * Normalized to 0-1 range
   */
  function computeRoutingWeight(affinity1, affinity2, distance, connectivity1 = 50, connectivity2 = 50) {
    // Base weight from affinity
    const affinityProduct = (affinity1 / 100) * (affinity2 / 100);

    // Distance decay
    const distanceDecay = 1 / (1 + distance);

    // Connectivity boost (average connectivity of both glyphs)
    const connectivityBoost = ((connectivity1 + connectivity2) / 200);

    // Combined weight
    const weight = affinityProduct * distanceDecay * connectivityBoost;

    return Math.round(weight * 100) / 100;
  }

  /**
   * Discover neighbors for a glyph
   * Returns list of neighbors sorted by routing weight
   * OPTIMIZED: Sample-based discovery for large networks
   */
  function discoverNeighbors(glyph, allGlyphs, categoryMap, limit = 10) {
    const neighbors = [];
    const sampleSize = Math.min(150, allGlyphs.length); // Sample ~25% of glyphs

    // Strategy: First check nearby period/band, then sample rest
    const nearbyGlyphs = allGlyphs.filter(g => {
      if (g.id === glyph.id) return false;
      const periodDist = Math.abs(g.period - glyph.period);
      const bandDist = Math.abs(g.band - glyph.band);
      return periodDist <= 2 || bandDist <= 5; // Nearby = within 2 periods or 5 bands
    });

    // Add random samples from remaining glyphs
    const remaining = allGlyphs.filter(g => !nearbyGlyphs.includes(g) && g.id !== glyph.id);
    const sampleCount = Math.max(0, sampleSize - nearbyGlyphs.length);
    const sampled = [];

    if (remaining.length > sampleCount) {
      for (let i = 0; i < sampleCount; i++) {
        const idx = Math.floor(Math.random() * remaining.length);
        sampled.push(remaining[idx]);
      }
    } else {
      sampled.push(...remaining);
    }

    const candidateGlyphs = [...nearbyGlyphs, ...sampled];

    // Compute weights
    candidateGlyphs.forEach(other => {
      const distance = computeGlyphDistance(glyph, other, categoryMap);
      const weight = computeRoutingWeight(
        glyph.originalMetrics.affinity,
        other.originalMetrics.affinity,
        distance,
        glyph.originalMetrics.connectivity,
        other.originalMetrics.connectivity
      );

      // Only include neighbors with meaningful weight
      if (weight > 0.01) {
        neighbors.push({
          glyphId: other.id,
          glyphName: other.name,
          weight,
          distance: Math.round(distance * 100) / 100,
          category: other.category
        });
      }
    });

    // Sort by weight (strongest connections first)
    neighbors.sort((a, b) => b.weight - a.weight);

    return neighbors.slice(0, limit);
  }

  /**
   * Compute behavior weights based on glyphs' properties
   * Behaviors: pull (attract), push (repel), bind (stabilize), split (diverge), merge (converge)
   */
  function computeBehaviors(glyph, allNeighbors, baseMetrics) {
    // Base computation from glyph properties
    const avgRanking = (g) => (g.originalMetrics.power + g.originalMetrics.resonance + g.originalMetrics.stability) / 3;
    const glyphRanking = avgRanking(glyph);

    // Default behavior distribution (will be modulated)
    const behaviors = {
      pull: 0,      // Attract similar glyphs
      push: 0,      // Repel dissimilar
      bind: 0,      // Form stable bonds
      split: 0,     // Separate into sub-networks
      merge: 0      // Combine with others
    };

    if (allNeighbors.length === 0) return behaviors;

    // Count neighbors in different categories
    const categoryGroups = {};
    allNeighbors.forEach(n => {
      categoryGroups[n.category] = (categoryGroups[n.category] || 0) + 1;
    });

    const uniqueCategories = Object.keys(categoryGroups).length;

    // Computation rules based on network topology
    const avgWeight = allNeighbors.reduce((sum, n) => sum + n.weight, 0) / allNeighbors.length;

    // Pull: strong affinity, high weight neighbors
    behaviors.pull = Math.min(1, avgWeight * glyph.originalMetrics.affinity / 100);

    // Push: low weight or dissimilar neighbors
    const lowWeightNeighbors = allNeighbors.filter(n => n.weight < avgWeight).length;
    behaviors.push = Math.min(1, lowWeightNeighbors / Math.max(1, allNeighbors.length));

    // Bind: high stability + many neighbors
    const stabilityFactor = glyph.originalMetrics.stability / 100;
    behaviors.bind = Math.min(1, stabilityFactor * (allNeighbors.length / 10));

    // Split: low connectivity or many different categories
    behaviors.split = Math.min(1, (glyph.originalMetrics.connectivity / 100) * (uniqueCategories / 8));

    // Merge: high resonance + high weight neighbors
    const resonanceFactor = glyph.originalMetrics.resonance / 100;
    behaviors.merge = Math.min(1, resonanceFactor * (avgWeight * 2));

    // Normalize so they sum to <= 1
    const total = behaviors.pull + behaviors.push + behaviors.bind + behaviors.split + behaviors.merge;
    if (total > 1) {
      Object.keys(behaviors).forEach(key => {
        behaviors[key] = Math.round((behaviors[key] / total) * 100) / 100;
      });
    }

    return behaviors;
  }

  /**
   * Select routing protocol based on network characteristics
   * Primary: gravity-weighted (similarity-based)
   * Secondary: harmonic-resonance (coupling-based)
   * Fallback: random-walk (exploration)
   */
  function selectRoutingProtocol(glyph, totalNeighbors, avgNeighborWeight) {
    let selected = {
      primary: "gravity-weighted",
      secondary: "harmonic-resonance",
      fallback: "random-walk"
    };

    // Switch primary protocol based on network density
    if (totalNeighbors < 3) {
      selected.primary = "random-walk";
      selected.secondary = "gravity-weighted";
    } else if (avgNeighborWeight > 0.5) {
      selected.primary = "harmonic-resonance";
      selected.secondary = "gravity-weighted";
    }

    return selected;
  }

  /**
   * Compute network density around a glyph
   * Returns 0-1 indicating local network density
   */
  function computeNetworkDensity(glyph, allNeighbors) {
    if (allNeighbors.length === 0) return 0;

    const avgWeight = allNeighbors.reduce((sum, n) => sum + n.weight, 0) / allNeighbors.length;
    const density = Math.min(1, (allNeighbors.length / 100) * avgWeight);

    return Math.round(density * 100) / 100;
  }

  /**
   * Apply routing formulas to all glyphs
   * Computes neighbors, weights, behaviors, and protocols
   */
  function applyRoutingFormulas(glyphs) {
    console.log('[Routing] Computing routing networks for 600 glyphs...');

    // Create category map (0-7)
    const categories = [...new Set(glyphs.map(g => g.category))];
    const categoryMap = {};
    categories.forEach((cat, idx) => {
      categoryMap[cat] = idx;
    });

    const enhanced = glyphs.map(glyph => {
      // Discover neighbors
      const neighbors = discoverNeighbors(glyph, glyphs, categoryMap, 15);

      // Compute routing weights
      const routingWeights = {};
      neighbors.forEach(n => {
        routingWeights[n.glyphId] = n.weight;
      });

      // Compute base weight
      const affinityConnectivity = (glyph.originalMetrics.affinity * glyph.originalMetrics.connectivity) / 100;
      const baseWeight = Math.min(100, affinityConnectivity) / 100;

      // Compute behaviors
      const behaviors = computeBehaviors(glyph, neighbors, glyph.originalMetrics);

      // Compute network density
      const avgNeighborWeight = neighbors.length > 0
        ? neighbors.reduce((sum, n) => sum + n.weight, 0) / neighbors.length
        : 0;
      const networkDensity = computeNetworkDensity(glyph, neighbors);

      // Select protocol
      const protocol = selectRoutingProtocol(glyph, neighbors.length, avgNeighborWeight);

      return {
        ...glyph,
        routing: {
          neighbors,
          routingWeights,
          baseWeight: Math.round(baseWeight * 100) / 100,
          networkDensity,
          neighborCount: neighbors.length,
          behaviors,
          protocol
        }
      };
    });

    console.log('[Routing] ✓ Routing formulas applied to all glyphs');
    return enhanced;
  }

  return {
    computeGlyphDistance,
    computeRoutingWeight,
    discoverNeighbors,
    computeBehaviors,
    selectRoutingProtocol,
    computeNetworkDensity,
    applyRoutingFormulas
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ROUTING_FORMULAS };
}

if (typeof window !== 'undefined') {
  window.ROUTING_FORMULAS = ROUTING_FORMULAS;
}
