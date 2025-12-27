/**
 * LEDONOVA Glyph Data Generator — Phase 1
 * Generates complete 600-glyph dataset with metrics, categories, and Atlas fields
 *
 * Output: JSON for CP integration, CSV for Atlas rendering
 */

// Ensure naming system is available
if (typeof GLYPHS_600 === 'undefined') {
  throw new Error('glyph-naming-system.js must be loaded first');
}

const GLYPH_GENERATOR = (() => {
  // 8 primary categories (from architecture map)
  const CATEGORIES = [
    { id: 'neural', label: 'Neural', color: '#4287f5', index: 0 },
    { id: 'energy', label: 'Energy', color: '#ff6b6b', index: 1 },
    { id: 'structural', label: 'Structural', color: '#51cf66', index: 2 },
    { id: 'emotional', label: 'Emotional', color: '#ffd43b', index: 3 },
    { id: 'temporal', label: 'Temporal', color: '#748ffc', index: 4 },
    { id: 'spatial', label: 'Spatial', color: '#ff922b', index: 5 },
    { id: 'symbolic', label: 'Symbolic', color: '#b197fc', index: 6 },
    { id: 'ancestral', label: 'Ancestral', color: '#a5d8ff', index: 7 }
  ];

  /**
   * Generate P, R, A, W metrics for a glyph
   * Based on: name morphology, position in grid, category
   *
   * P = Pressure (ignition capacity, 0-100)
   * R = Resonance (coupling strength, 0-100)
   * A = Alignment (semantic coherence, 0-100)
   * W = Weight (stability/importance, 0-100)
   */
  function generateMetrics(glyphId, name, category, period, band) {
    // Hash-like deterministic generation from name
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      const char = name.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32bit integer
    }

    const hashNorm = Math.abs(hash) / 2147483647; // Normalize to 0-1

    // Base metrics from category
    const categoryIndex = CATEGORIES.findIndex(c => c.id === category);
    const categoryBoost = (categoryIndex + 1) * 10;

    // Position-based modulation (period and band)
    const periodModulation = (period + 1) / 12 * 20; // 0-20 boost
    const bandModulation = (band + 1) / 50 * 15; // 0-15 boost

    // Generate metrics
    const P = Math.round(50 + hashNorm * 40 + categoryBoost * 0.3); // Pressure: 50-90
    const R = Math.round(45 + Math.sin(hashNorm * Math.PI) * 35 + periodModulation); // Resonance: 45-95
    const A = Math.round(55 + Math.cos(hashNorm * Math.PI) * 30 + bandModulation); // Alignment: 50-95
    const W = Math.round((P + R + A) / 3 * 0.9); // Weight: proportional to average

    return {
      P: Math.max(0, Math.min(100, P)),
      R: Math.max(0, Math.min(100, R)),
      A: Math.max(0, Math.min(100, A)),
      W: Math.max(0, Math.min(100, W))
    };
  }

  /**
   * Calculate score from P, R, A, W metrics
   * Formula: score(G) = (P + R + A + W) / 4
   */
  function calculateScore(P, R, A, W) {
    return Math.round((P + R + A + W) / 4);
  }

  /**
   * Generate meaningful one-sentence summary
   */
  function generateSummary(glyphData) {
    const { name, category, suffixTone, rootMeaning } = glyphData;

    const summaries = {
      neural: [
        `${name} clarifies the mind through ${rootMeaning}.`,
        `${name} illuminates understanding via ${suffixTone} presence.`,
        `${name} dissolves confusion with precision.`,
        `${name} focuses awareness on what matters.`
      ],
      energy: [
        `${name} channels vital force ${suffixTone}.`,
        `${name} awakens dormant power through activation.`,
        `${name} amplifies intention into action.`,
        `${name} ignites transformative energy.`
      ],
      structural: [
        `${name} holds form with steadfast integrity.`,
        `${name} builds foundations for lasting change.`,
        `${name} anchors meaning in solid ground.`,
        `${name} establishes patterns of endurance.`
      ],
      emotional: [
        `${name} opens the heart to connection.`,
        `${name} bridges souls through resonant presence.`,
        `${name} nurtures compassion in all forms.`,
        `${name} weaves bonds of belonging.`
      ],
      temporal: [
        `${name} flows with the rhythm of becoming.`,
        `${name} navigates cycles of transformation.`,
        `${name} moves time toward evolution.`,
        `${name} harmonizes past and future.`
      ],
      spatial: [
        `${name} reveals pathways through complexity.`,
        `${name} orients being toward true north.`,
        `${name} maps territories of possibility.`,
        `${name} opens doors to new horizons.`
      ],
      symbolic: [
        `${name} carries meaning beyond words.`,
        `${name} speaks the language of symbols.`,
        `${name} unveils the hidden architecture.`,
        `${name} translates essence into form.`
      ],
      ancestral: [
        `${name} honors wisdom from the past.`,
        `${name} carries the legacy of those who came before.`,
        `${name} bridges epochs with grace.`,
        `${name} preserves lineage across time.`
      ]
    };

    const categoryTag = category || 'neural';
    const summaryList = summaries[categoryTag] || summaries.neural;
    const index = name.charCodeAt(0) % summaryList.length;
    return summaryList[index];
  }

  /**
   * Generate complete glyph dataset (600 glyphs)
   */
  function generateComplete600() {
    const glyphsData = [];

    GLYPHS_600.forEach((baseGlyph, idx) => {
      const {
        id,
        name,
        category,
        period,
        band,
        meaning,
        rootMeaning,
        suffixTone
      } = baseGlyph;

      // Generate metrics
      const metrics = generateMetrics(id, name, category, period, band);
      const score = calculateScore(metrics.P, metrics.R, metrics.A, metrics.W);

      // Generate summary
      const summary = generateSummary(baseGlyph);

      // Create full glyph entry
      const glyph = {
        // Canonical fields
        id,
        name,
        category,
        period,
        band,

        // Metrics (Activation Vector)
        metrics: {
          P: metrics.P, // Pressure (ignition)
          R: metrics.R, // Resonance (coupling)
          A: metrics.A, // Alignment (coherence)
          W: metrics.W  // Weight (stability)
        },
        score,

        // Semantic fields
        meaning,
        summary,
        rootMeaning,
        suffixTone,

        // Grid position
        glyphIndex: idx,
        tier: Math.floor(idx / 50), // 0-11 (12 periods)
        position: idx % 50,           // 0-49 (50 bands)

        // Derived fields (for later phases)
        identity: null,     // Will be computed in Phase 2
        resonanceSignature: null,
        routing: {},
        governance: {
          stewards: [],
          changeLog: [],
          accessControl: 'public'
        }
      };

      glyphsData.push(glyph);
    });

    return glyphsData;
  }

  /**
   * Export as JSON (CP integration format)
   */
  function toJSON(glyphs) {
    return JSON.stringify({
      version: '1.0',
      timestamp: new Date().toISOString(),
      totalGlyphs: glyphs.length,
      categories: CATEGORIES,
      glyphs
    }, null, 2);
  }

  /**
   * Export as CSV (Atlas rendering format)
   */
  function toCSV(glyphs) {
    const headers = [
      'ID',
      'Name',
      'Category',
      'Period',
      'Band',
      'Tier',
      'Position',
      'P',
      'R',
      'A',
      'W',
      'Score',
      'Meaning',
      'Summary'
    ];

    const rows = glyphs.map(g => [
      g.id,
      g.name,
      g.category,
      g.period,
      g.band,
      g.tier,
      g.position,
      g.metrics.P,
      g.metrics.R,
      g.metrics.A,
      g.metrics.W,
      g.score,
      g.meaning,
      g.summary
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => {
        // Escape quotes in text fields
        if (typeof cell === 'string' && cell.includes(',')) {
          return `"${cell.replace(/"/g, '""')}"`;
        }
        return cell;
      }).join(','))
    ].join('\n');

    return csv;
  }

  return {
    CATEGORIES,
    generateMetrics,
    calculateScore,
    generateSummary,
    generateComplete600,
    toJSON,
    toCSV
  };
})();

// Generate complete 600-glyph dataset
console.log('[Glyph Generator] Generating complete 600-glyph dataset...');
const GLYPHS_COMPLETE_600 = GLYPH_GENERATOR.generateComplete600();

console.log(`[Glyph Generator] ✓ Generated ${GLYPHS_COMPLETE_600.length} glyphs`);
console.log('[Glyph Generator] Sample glyphs:');
console.log(GLYPHS_COMPLETE_600[0]);
console.log(GLYPHS_COMPLETE_600[299]);
console.log(GLYPHS_COMPLETE_600[599]);

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GLYPH_GENERATOR, GLYPHS_COMPLETE_600 };
}

window.GLYPH_GENERATOR = GLYPH_GENERATOR;
window.GLYPHS_COMPLETE_600 = GLYPHS_COMPLETE_600;
