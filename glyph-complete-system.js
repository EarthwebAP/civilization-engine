/**
 * LEDONOVA Complete Glyph System — Phase 2-5
 * Extends existing 600 glyphs with 5-pillar anatomy, formulas, and governance
 *
 * Input: glyph_metrics_600.csv
 * Output: Extended JSON with all pillars, formulas, and governance
 */

const GLYPH_SYSTEM = (() => {
  // Map existing metrics to PRAW model
  const mapMetricsToPRAW = (power, complexity, resonance, stability, connectivity, affinity) => {
    return {
      P: power,              // Pressure (ignition capacity)
      R: resonance,          // Resonance (coupling strength)
      A: stability,          // Alignment (semantic coherence)
      W: Math.round((power + resonance + stability + connectivity) / 4) // Weight (importance)
    };
  };

  /**
   * Lineage Pillar — Heritage and inheritance
   */
  const createLineagePillar = (glyphId, name, category, period, band) => {
    return {
      lineage: {
        // Parent nodes (derived from category + position)
        predecessors: [
          {
            relationship: "category-parent",
            glyphId: null, // Will be computed from category
            coupling: 0.7
          }
        ],
        // Sibling resonance
        siblings: [],
        // Descendants (will be populated during network analysis)
        descendants: [],
        // Lineage signature (hash of id || parent || category || period)
        signature: generateLineageSignature(glyphId, name, category, period),
        // Inheritance weight
        inheritanceWeight: 0.65,
        inheritanceCoefficient: 0.72
      }
    };
  };

  /**
   * Activation Pillar — States and behaviors
   */
  const createActivationPillar = (P, R, A, W) => {
    return {
      activation: {
        // Vector PRAW
        vector: { P, R, A, W },
        // Activation score: (P + R + A + W) / 4
        score: Math.round((P + R + A + W) / 4),
        // Signature: P·sin(ωt) + R·cos(ωt) + A·e^(-λt)
        signature: {
          formula: "P*sin(ωt) + R*cos(ωt) + A*exp(-λt)",
          omega: 0.314,  // Frequency constant (~2π/20)
          lambda: 0.012, // Decay rate
          period: 20     // Timesteps per cycle
        },
        // Modes and thresholds
        modes: {
          dormant: { threshold: 0.0, range: [0, 0.15], responsiveness: "3-5 ts" },
          present: { threshold: 0.25, range: [0.15, 0.65], responsiveness: "1-2 ts" },
          resonant: { threshold: 0.65, range: [0.65, 0.95], responsiveness: "immediate" },
          overdrive: { threshold: 0.95, range: [0.95, 1.0], responsiveness: "hyper" }
        },
        currentMode: "dormant",
        // Activation events
        events: [],
        lastActivation: null,
        activationCount: 0
      }
    };
  };

  /**
   * Routing Pillar — Network connections
   */
  const createRoutingPillar = (glyphId, affinity, connectivity) => {
    return {
      routing: {
        // Routing table: neighbors and weights
        neighbors: [],
        routingWeights: {},
        // Routing weight formula: affinity(Gi) * affinity(Gj) / distance(Gi, Gj)
        baseWeight: (affinity * connectivity) / 100,
        // Routing behaviors
        behaviors: {
          pull: 0,      // Attract similar glyphs
          push: 0,      // Repel dissimilar
          bind: 0,      // Form stable bonds
          split: 0,     // Separate into sub-networks
          merge: 0      // Combine with others
        },
        // Routing protocol
        protocol: {
          primary: "gravity-weighted",
          secondary: "harmonic-resonance",
          fallback: "random-walk"
        }
      }
    };
  };

  /**
   * Storage Pillar — Persistence and evolution
   */
  const createStoragePillar = (glyphId, score, activationCount) => {
    // Evolution stage: floor(log2(XP + 1)) where XP = activations + quests
    const evolutionStage = Math.floor(Math.log2(Math.max(1, activationCount + 1)));

    return {
      storage: {
        // Canonical storage (GDF format)
        canonical: {
          format: "GDF-2.0",
          vaultIndex: glyphId,
          created: new Date().toISOString(),
          lastModified: new Date().toISOString()
        },
        // User storage
        user: {
          notes: [],
          tags: [],
          constellations: []
        },
        // System storage
        system: {
          accessLog: [],
          affinityScore: score,
          viewCount: 0,
          questCount: 0,
          evolutionStage: evolutionStage
        },
        // Persistence score: α·vault + β·user + γ·system
        persistenceScore: Math.round(
          0.6 * score +      // α·vault weight
          0.25 * (activationCount * 10) + // β·user weight
          0.15 * (score / 2) // γ·system weight
        ),
        // Evolution stage
        evolutionStage: evolutionStage
      }
    };
  };

  /**
   * Governance Pillar — Rules and oversight
   */
  const createGovernancePillar = (glyphId, name) => {
    return {
      governance: {
        // Access control: stewards, editors, viewers
        accessControl: {
          public: true,
          stewards: [],
          editors: [],
          viewers: "all"
        },
        // Change log (append-only)
        changeLog: [
          {
            timestamp: new Date().toISOString(),
            action: "created",
            actor: "system",
            details: `Glyph ${name} (${glyphId}) initialized`,
            approved: true
          }
        ],
        // Lineage signature (immutable hash)
        lineageSignature: generateLineageSignature(glyphId, name, "system", 0),
        // Governance integrity metric
        integrityScore: 100,
        // Audit trail
        auditLog: [],
        // Conflict resolution
        conflictResolution: {
          threshold: 0.5,
          resolution: "governance-council"
        },
        // Evolution rules
        evolutionRules: {
          questCompletion: 1,
          activationEvent: 0.5,
          constellationAdd: 2,
          daysSinceCreation: "linear"
        }
      }
    };
  };

  /**
   * Generate lineage signature (SHA256-like)
   */
  function generateLineageSignature(glyphId, name, category, period) {
    const input = `${glyphId}||${name}||${category}||${period}`;
    let hash = 0;
    for (let i = 0; i < input.length; i++) {
      const char = input.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // 32-bit
    }
    return Math.abs(hash).toString(16).padStart(8, '0');
  }

  /**
   * Build complete glyph entry with all 5 pillars
   */
  function buildCompleteGlyph(id, name, category, power, complexity, resonance, stability, connectivity, affinity) {
    const glyphId = `G${String(id).padStart(3, '0')}`;
    const period = Math.floor((id - 1) / 50);
    const band = (id - 1) % 50;

    // Map to PRAW
    const praw = mapMetricsToPRAW(power, complexity, resonance, stability, connectivity, affinity);

    // Build 5 pillars
    const glyph = {
      // Canonical fields
      id: glyphId,
      name,
      category,
      period,
      band,
      // Original metrics
      originalMetrics: {
        power,
        complexity,
        resonance,
        stability,
        connectivity,
        affinity
      },
      // PRAW mapping
      praw,
      score: praw.P + praw.R + praw.A + praw.W,

      // 5-PILLAR ANATOMY
      ...createLineagePillar(glyphId, name, category, period, band),
      ...createActivationPillar(praw.P, praw.R, praw.A, praw.W),
      ...createRoutingPillar(glyphId, affinity, connectivity),
      ...createStoragePillar(glyphId, (praw.P + praw.R + praw.A + praw.W) / 4, 0),
      ...createGovernancePillar(glyphId, name)
    };

    return glyph;
  }

  /**
   * Load existing CSV, extend with 5-pillar anatomy
   */
  function extendFromCSV(csvContent) {
    const lines = csvContent.trim().split('\n');
    const header = lines[0].split(',');
    const glyphs = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',');
      if (values.length < 9) continue;

      const [id, name, category, power, complexity, resonance, stability, connectivity, affinity] = values;

      const glyph = buildCompleteGlyph(
        parseInt(id),
        name,
        category,
        parseInt(power),
        parseInt(complexity),
        parseInt(resonance),
        parseInt(stability),
        parseInt(connectivity),
        parseInt(affinity)
      );

      glyphs.push(glyph);
    }

    return glyphs;
  }

  /**
   * Export extended glyphs as JSON
   */
  function toJSON(glyphs) {
    return JSON.stringify({
      version: "2.0",
      timestamp: new Date().toISOString(),
      totalGlyphs: glyphs.length,
      schema: "GDM-2.0-Complete",
      glyphs
    }, null, 2);
  }

  return {
    mapMetricsToPRAW,
    buildCompleteGlyph,
    extendFromCSV,
    toJSON,
    generateLineageSignature
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GLYPH_SYSTEM };
}

if (typeof window !== 'undefined') {
  window.GLYPH_SYSTEM = GLYPH_SYSTEM;
}
