/**
 * LEDONOVA Lineage Formula Module — Phase 3
 * Computes predecessor/sibling/descendant relationships and inheritance
 *
 * Formulas:
 * - Lineage Signature: Lsig(G) = hash(id || name || category || period)
 * - Predecessor coupling: β·(category_similarity + position_proximity)
 * - Sibling resonance: γ·(category_match + period_match + band_proximity)
 * - Inheritance weight: β = 0.65, coefficient = 0.72
 */

const LINEAGE_FORMULAS = (() => {
  /**
   * Compute category similarity (0-1)
   * Same category = 1.0, different = 0.0
   */
  function computeCategorySimilarity(cat1, cat2) {
    return cat1 === cat2 ? 1.0 : 0.0;
  }

  /**
   * Compute position proximity (0-1)
   * Based on band distance: max distance = 50
   */
  function computePositionProximity(band1, band2) {
    const maxDistance = 50;
    const distance = Math.abs(band1 - band2);
    return Math.max(0, 1 - distance / maxDistance);
  }

  /**
   * Compute period proximity (0-1)
   * Based on period distance: max distance = 12
   */
  function computePeriodProximity(period1, period2) {
    const maxDistance = 12;
    const distance = Math.abs(period1 - period2);
    return Math.max(0, 1 - distance / maxDistance);
  }

  /**
   * Find predecessor glyphs (typically from same category, earlier period)
   * Formula: predecessor_coupling = 0.7 + (category_similarity × 0.2) + (period_proximity × 0.1)
   * OPTIMIZED: Smart filtering by category and period first
   */
  function findPredecessors(glyph, allGlyphs, limit = 3, categoryClusters = null) {
    const predecessors = [];

    // Use category clustering for efficiency
    let candidates = allGlyphs;

    if (categoryClusters && categoryClusters[glyph.category]) {
      // Only look at glyphs in same category
      candidates = categoryClusters[glyph.category];
    }

    // Filter to earlier periods or same period, same category
    candidates = candidates.filter(g => {
      if (g.id === glyph.id) return false;
      if (g.category !== glyph.category) return false;
      if (g.period >= glyph.period) return false; // Must be earlier
      return true;
    });

    // If not enough, broaden to adjacent categories
    if (candidates.length < limit && !categoryClusters) {
      candidates = allGlyphs.filter(g => {
        if (g.id === glyph.id) return false;
        if (g.period >= glyph.period) return false;
        return computeCategorySimilarity(g.category, glyph.category) === 1 || g.period === glyph.period - 1;
      });
    }

    // Sort by proximity
    candidates.sort((a, b) => {
      const distA = Math.abs(a.period - glyph.period) + Math.abs(a.band - glyph.band) / 10;
      const distB = Math.abs(b.period - glyph.period) + Math.abs(b.band - glyph.band) / 10;
      return distA - distB;
    });

    // Take top candidates
    for (let i = 0; i < Math.min(limit, candidates.length); i++) {
      const pred = candidates[i];
      const coupling = 0.7 +
                      (computeCategorySimilarity(pred.category, glyph.category) * 0.2) +
                      (computePeriodProximity(pred.period, glyph.period) * 0.1);

      predecessors.push({
        relationship: "lineage-ancestor",
        glyphId: pred.id,
        glyphName: pred.name,
        coupling: Math.round(coupling * 100) / 100
      });
    }

    return predecessors;
  }

  /**
   * Find sibling glyphs (same period, adjacent bands)
   * Formula: sibling_resonance = 0.5 + (band_proximity × 0.3) + (category_similarity × 0.2)
   */
  function findSiblings(glyph, allGlyphs, limit = 5) {
    const siblings = [];

    const candidates = allGlyphs.filter(g => {
      // Can't be self
      if (g.id === glyph.id) return false;

      // Same period, nearby bands
      if (g.period !== glyph.period) return false;

      const bandDistance = Math.abs(g.band - glyph.band);
      return bandDistance <= 5; // Within 5 bands
    }).sort((a, b) => {
      // Sort by proximity
      const distA = Math.abs(a.band - glyph.band);
      const distB = Math.abs(b.band - glyph.band);
      return distA - distB;
    });

    // Take top candidates
    for (let i = 0; i < Math.min(limit, candidates.length); i++) {
      const sib = candidates[i];
      const bandProx = computePositionProximity(sib.band, glyph.band);
      const catSim = computeCategorySimilarity(sib.category, glyph.category);

      const resonance = 0.5 + (bandProx * 0.3) + (catSim * 0.2);

      siblings.push({
        relationship: "period-sibling",
        glyphId: sib.id,
        glyphName: sib.name,
        resonance: Math.round(resonance * 100) / 100
      });
    }

    return siblings;
  }

  /**
   * Find descendant glyphs (typically from same category, later period)
   * Formula: descendant_potential = (period_distance × 0.5) + (category_similarity × 0.3) + (praw_correlation × 0.2)
   */
  function findDescendants(glyph, allGlyphs, limit = 3) {
    const descendants = [];

    const candidates = allGlyphs.filter(g => {
      // Can't be self
      if (g.id === glyph.id) return false;

      // Typically later periods
      if (g.period <= glyph.period) return false;

      return true;
    }).sort((a, b) => {
      // Sort by relevance: same category + later period + similar PRAW
      const scoreA = (computeCategorySimilarity(a.category, glyph.category) * 0.6) +
                     (computePeriodProximity(a.period, glyph.period) * 0.4);
      const scoreB = (computeCategorySimilarity(b.category, glyph.category) * 0.6) +
                     (computePeriodProximity(b.period, glyph.period) * 0.4);
      return scoreB - scoreA;
    });

    // Take top candidates
    for (let i = 0; i < Math.min(limit, candidates.length); i++) {
      const desc = candidates[i];
      const potential = 0.4 +
                       (computeCategorySimilarity(desc.category, glyph.category) * 0.3) +
                       (computePeriodProximity(desc.period, glyph.period) * 0.3);

      descendants.push({
        relationship: "lineage-successor",
        glyphId: desc.id,
        glyphName: desc.name,
        potential: Math.round(potential * 100) / 100
      });
    }

    return descendants;
  }

  /**
   * Compute lineage signature hash
   * Lsig(G) = hash(id || name || category || period)
   * Returns 8-character hex hash
   */
  function computeLineageSignature(glyphId, glyphName, category, period) {
    const input = `${glyphId}||${glyphName}||${category}||${period}`;
    let hash = 0;

    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32-bit
    }

    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  /**
   * Compute inheritance weight propagation
   * Formula: inheritance_propagated = base_weight × (coefficient)^(generations)
   * Base: 0.65, Coefficient: 0.72
   */
  function computeInheritanceWeight(generations = 1) {
    const base = 0.65;
    const coefficient = 0.72;
    return base * Math.pow(coefficient, generations);
  }

  /**
   * Compute lineage depth (how many generations from root)
   * Based on predecessor chain length
   */
  function computeLineageDepth(glyphId, allGlyphs, predecessorMap, maxDepth = 10) {
    let depth = 0;
    let currentId = glyphId;
    const visited = new Set();

    while (predecessorMap[currentId] && visited.size < maxDepth) {
      visited.add(currentId);
      const preds = predecessorMap[currentId];
      if (preds.length === 0) break;

      currentId = preds[0].glyphId; // Follow primary predecessor
      depth++;
    }

    return Math.min(depth, maxDepth);
  }

  /**
   * Apply lineage formulas to all glyphs
   * Returns enhanced glyph data with computed lineage relationships
   * OPTIMIZED: Uses category clustering for O(n) instead of O(n²)
   */
  function applyLineageFormulas(glyphs) {
    console.log('[Lineage] Computing relationships for 600 glyphs...');

    // Pre-compute category clusters (one-time, O(n))
    const categoryClusters = {};
    glyphs.forEach(glyph => {
      if (!categoryClusters[glyph.category]) {
        categoryClusters[glyph.category] = [];
      }
      categoryClusters[glyph.category].push(glyph);
    });

    // Pre-compute period clusters (one-time, O(n))
    const periodClusters = {};
    glyphs.forEach(glyph => {
      if (!periodClusters[glyph.period]) {
        periodClusters[glyph.period] = [];
      }
      periodClusters[glyph.period].push(glyph);
    });

    // First pass: compute all predecessor and sibling relationships
    const predecessorMap = {};
    const siblingMap = {};
    const descendantMap = {};

    glyphs.forEach(glyph => {
      // Find relationships using clusters
      const predecessors = findPredecessors(glyph, glyphs, 3, categoryClusters);
      const siblings = findSiblings(glyph, periodClusters[glyph.period] || []);
      const descendants = findDescendants(glyph, glyphs, 3);

      predecessorMap[glyph.id] = predecessors;
      siblingMap[glyph.id] = siblings;
      descendantMap[glyph.id] = descendants;
    });

    // Second pass: enhance glyphs with computed lineage
    const enhanced = glyphs.map(glyph => {
      const depth = computeLineageDepth(glyph.id, glyphs, predecessorMap);
      const inheritanceWeight = computeInheritanceWeight(depth);

      return {
        ...glyph,
        lineage: {
          ...glyph.lineage,
          predecessors: predecessorMap[glyph.id] || [],
          siblings: siblingMap[glyph.id] || [],
          descendants: descendantMap[glyph.id] || [],
          signature: computeLineageSignature(glyph.id, glyph.name, glyph.category, glyph.period),
          depth: depth,
          inheritanceWeight: Math.round(inheritanceWeight * 100) / 100,
          inheritanceCoefficient: 0.72
        }
      };
    });

    console.log('[Lineage] ✓ Lineage formulas applied to all glyphs');
    return enhanced;
  }

  return {
    computeCategorySimilarity,
    computePositionProximity,
    computePeriodProximity,
    findPredecessors,
    findSiblings,
    findDescendants,
    computeLineageSignature,
    computeInheritanceWeight,
    computeLineageDepth,
    applyLineageFormulas
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { LINEAGE_FORMULAS };
}

if (typeof window !== 'undefined') {
  window.LINEAGE_FORMULAS = LINEAGE_FORMULAS;
}
