/**
 * LEDONOVA Glyph Naming System
 * Generates 600 unique glyph names using morphological rules
 *
 * Structure: [PREFIX] + [ROOT] + [SUFFIX]
 * Example: AU-RIX = AURIX (clarity/problem-solving)
 */

const GLYPH_NAMING = (() => {
  // Prefix families (semantic base concepts)
  const PREFIXES = {
    // Neural/Mind (AU, VI, LU, RA)
    AU: { meaning: "clarity, beginning", category: "neural" },
    VI: { meaning: "truth, seeing", category: "neural" },
    LU: { meaning: "light, insight", category: "neural" },
    RA: { meaning: "ray, beam, focus", category: "neural" },

    // Energy/Force (PY, VO, AR, EN)
    PY: { meaning: "fire, activation", category: "energy" },
    VO: { meaning: "voice, resonance", category: "energy" },
    AR: { meaning: "arrow, direction", category: "energy" },
    EN: { meaning: "energy, power", category: "energy" },

    // Structure/Form (ST, SO, KA, ME)
    ST: { meaning: "structure, form", category: "structural" },
    SO: { meaning: "solid, stable", category: "structural" },
    KA: { meaning: "core, center", category: "structural" },
    ME: { meaning: "measure, bound", category: "structural" },

    // Emotional/Relational (HE, AM, CO, RE)
    HE: { meaning: "heart, feeling", category: "emotional" },
    AM: { meaning: "bond, connection", category: "emotional" },
    CO: { meaning: "compassion, care", category: "emotional" },
    RE: { meaning: "relationship, reciprocal", category: "emotional" },

    // Temporal/Flow (FL, TE, CY, TI)
    FL: { meaning: "flow, movement", category: "temporal" },
    TE: { meaning: "tempo, timing", category: "temporal" },
    CY: { meaning: "cycle, return", category: "temporal" },
    TI: { meaning: "tide, wave", category: "temporal" },

    // Spatial/Navigation (PA, OR, NE, MA)
    PA: { meaning: "path, way", category: "spatial" },
    OR: { meaning: "origin, source", category: "spatial" },
    NE: { meaning: "near, proximity", category: "spatial" },
    MA: { meaning: "map, terrain", category: "spatial" },

    // Symbolic/Abstract (SY, AR, MY, IS)
    SY: { meaning: "symbol, sign", category: "symbolic" },
    AE: { meaning: "aether, transcendent", category: "symbolic" },
    MY: { meaning: "mystery, hidden", category: "symbolic" },
    IS: { meaning: "essence, being", category: "symbolic" },

    // Ancestral/Legacy (AN, AR, GA, HE)
    AN: { meaning: "ancestor, past", category: "ancestral" },
    AG: { meaning: "age, epoch", category: "ancestral" },
    GA: { meaning: "gate, threshold", category: "ancestral" },
    LE: { meaning: "legacy, inheritance", category: "ancestral" }
  };

  // Root morphemes (semantic modifiers)
  const ROOTS = {
    // Verbs of becoming
    IX: "to solve, resolve",
    ON: "to activate, ignite",
    EL: "to clarify, illuminate",
    EN: "to contain, hold",
    AN: "to announce, declare",
    UM: "to understand, grasp",
    ER: "to evolve, emerge",
    AZ: "to harmonize, balance",

    // Nouns of state
    EX: "essence, core",
    OR: "origin, source",
    AX: "axis, center",
    OL: "whole, complete",
    IM: "image, form",
    US: "use, function",
    AR: "art, craft",
    OM: "unity, one",

    // Adjectives of quality
    ENA: "radiant, glowing",
    ARA: "swift, quick",
    INA: "deep, profound",
    ORA: "golden, precious",
    URA: "pure, clean",
    TEN: "strong, firm",
    VEN: "vital, alive",
    SEN: "wise, knowing"
  };

  // Suffix families (emotional/functional qualifiers)
  const SUFFIXES = {
    // -EX family (clarity, resolution, exactness)
    EX: { meaning: "exact, solution-focused", tone: "active" },
    AX: { meaning: "axial, central", tone: "passive" },
    IX: { meaning: "intrinsic, essential", tone: "contemplative" },

    // -ON family (activation, ongoing processes)
    ON: { meaning: "ongoing, activated", tone: "dynamic" },
    UN: { meaning: "unified, one", tone: "integrative" },
    EN: { meaning: "enclosed, protected", tone: "safe" },

    // -EL family (luminous, clarity)
    EL: { meaning: "luminous, clear", tone: "bright" },
    EEL: { meaning: "very luminous", tone: "radiant" },
    AEL: { meaning: "almost luminous", tone: "hopeful" },

    // -ENA family (radiating, becoming)
    ENA: { meaning: "radiating outward", tone: "expansive" },
    INA: { meaning: "deeply radiating", tone: "profound" },
    ONA: { meaning: "resonantly radiating", tone: "harmonic" },

    // -ARA family (swift, moving)
    ARA: { meaning: "swiftly moving", tone: "urgent" },
    ERA: { meaning: "emerging movement", tone: "nascent" },
    ORA: { meaning: "golden movement", tone: "precious" },

    // -TEN family (strong, holding)
    TEN: { meaning: "strongly holding", tone: "stable" },
    VEN: { meaning: "vitalizing hold", tone: "energetic" },
    SEN: { meaning: "wise holding", tone: "knowing" },

    // -UM family (understanding, comprehension)
    UM: { meaning: "understanding", tone: "cognitive" },
    RUM: { meaning: "relating understanding", tone: "connective" },
    SUM: { meaning: "summary understanding", tone: "conclusive" }
  };

  /**
   * Generate a unique glyph name from components
   */
  function generateName(prefixKey, rootKey, suffixKey) {
    const prefix = prefixKey;
    const root = rootKey;
    const suffix = suffixKey;
    return (prefix + root + suffix).toUpperCase();
  }

  /**
   * Generate all 600 glyph names
   * Distribution: 12 periods × 50 bands
   */
  function generateAll600() {
    const glyphs = [];
    const prefixEntries = Object.entries(PREFIXES);
    const rootEntries = Object.entries(ROOTS);
    const suffixEntries = Object.entries(SUFFIXES);

    let id = 1;
    let period = 0;
    let band = 0;

    // Generate glyphs systematically
    for (let p = 0; p < prefixEntries.length; p++) {
      const [prefixKey, prefixData] = prefixEntries[p];

      for (let r = 0; r < rootEntries.length; r++) {
        const [rootKey, rootMeaning] = rootEntries[r];

        for (let s = 0; s < suffixEntries.length; s++) {
          const [suffixKey, suffixData] = suffixEntries[s];

          // Generate glyph
          const name = generateName(prefixKey, rootKey, suffixKey);
          const meaning = `${rootMeaning} — ${suffixData.meaning}`;
          const category = prefixData.category;

          glyphs.push({
            id: `G${String(id).padStart(3, '0')}`,
            name,
            meaning,
            category,
            prefix: prefixKey,
            prefixMeaning: prefixData.meaning,
            root: rootKey,
            rootMeaning,
            suffix: suffixKey,
            suffixMeaning: suffixData.meaning,
            suffixTone: suffixData.tone,
            period: period % 12,
            band: band % 50,
            glyphIndex: id - 1
          });

          id++;
          band++;
          if (id > 600) break;
        }
        if (id > 600) break;
      }

      // Advance period every ~50 glyphs
      if (id % 51 === 0) period++;
      if (id > 600) break;
    }

    // Trim to exactly 600
    return glyphs.slice(0, 600);
  }

  /**
   * Get glyph metadata
   */
  function getMetadata(glyphName) {
    // Find the glyph by name
    const prefix = glyphName.slice(0, 2);
    const root = glyphName.slice(2, 4);
    const suffix = glyphName.slice(4);

    return {
      prefix: { key: prefix, data: PREFIXES[prefix] },
      root: { key: root, data: ROOTS[root] },
      suffix: { key: suffix, data: SUFFIXES[suffix] }
    };
  }

  return {
    PREFIXES,
    ROOTS,
    SUFFIXES,
    generateAll600,
    generateName,
    getMetadata
  };
})();

// Generate all 600 glyphs
const GLYPHS_600 = GLYPH_NAMING.generateAll600();

console.log(`[Glyph Naming] Generated ${GLYPHS_600.length} glyphs`);
console.log(`[Glyph Naming] Sample glyphs:`, GLYPHS_600.slice(0, 5));

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { GLYPH_NAMING, GLYPHS_600 };
}

window.GLYPH_NAMING = GLYPH_NAMING;
window.GLYPHS_600 = GLYPHS_600;
