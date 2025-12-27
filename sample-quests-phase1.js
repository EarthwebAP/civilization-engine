/**
 * LEDONOVA Sample Quests — Phase 1
 *
 * This file provides quest templates for 20 glyphs (G001-G020).
 * Use this to seed your GLYPHS_DATA with quests for testing.
 *
 * Integration:
 * 1. Merge these quests into your GLYPHS_DATA:
 *    - Loop through SAMPLE_QUESTS_PHASE1
 *    - For each glyph in your GLYPHS_DATA, add the quests array
 *
 * 2. Example:
 *    Object.entries(SAMPLE_QUESTS_PHASE1).forEach(([glyphId, quests]) => {
 *      if (GLYPHS_DATA[glyphId]) {
 *        GLYPHS_DATA[glyphId].quests = quests;
 *      }
 *    });
 */

const SAMPLE_QUESTS_PHASE1 = {
  // ============================================================
  // NEURAL CATEGORY
  // ============================================================

  "G001": { // Aurix - Clarity
    "quests": [
      {
        "id": "G001_clarity_1",
        "title": "Clarity Pulse",
        "description": "Spend 3 minutes naming the true source of a tension in your life today.",
        "estimated_duration": "3 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G001_clarity_2",
        "title": "Decision Mirror",
        "description": "Name one decision you've been avoiding. Write one sentence about why.",
        "estimated_duration": "5 minutes",
        "intensity": "moderate",
        "type": "action"
      },
      {
        "id": "G001_clarity_3",
        "title": "Clarity in Conversation",
        "description": "In one conversation today, ask one clarifying question you normally wouldn't ask.",
        "estimated_duration": "5-10 minutes",
        "intensity": "moderate",
        "type": "embodiment"
      }
    ]
  },

  "G002": { // Virex - Truth/Discernment
    "quests": [
      {
        "id": "G002_truth_1",
        "title": "Truth Check",
        "description": "Identify one belief you hold that you haven't questioned in years.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G002_truth_2",
        "title": "Honest Assessment",
        "description": "Write one thing you're avoiding being honest about—with yourself or someone else.",
        "estimated_duration": "7 minutes",
        "intensity": "deep",
        "type": "reflection"
      }
    ]
  },

  "G003": { // Luminex - Insight
    "quests": [
      {
        "id": "G003_insight_1",
        "title": "Insight Moment",
        "description": "Journal about a moment when something suddenly became clear to you.",
        "estimated_duration": "10 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G003_insight_2",
        "title": "Pattern Recognition",
        "description": "Notice one pattern in your behavior or environment you've never consciously named.",
        "estimated_duration": "15 minutes",
        "intensity": "moderate",
        "type": "observation"
      }
    ]
  },

  // ============================================================
  // ENERGY CATEGORY
  // ============================================================

  "G050": { // Pyren - Fire/Activation
    "quests": [
      {
        "id": "G050_fire_1",
        "title": "Activation",
        "description": "Do one thing today that requires real effort or courage, no matter how small.",
        "estimated_duration": "Varies",
        "intensity": "moderate",
        "type": "embodiment"
      },
      {
        "id": "G050_fire_2",
        "title": "Energy Audit",
        "description": "Notice what gives you energy and what drains it. Write one of each.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  "G051": { // Arenax - Momentum
    "quests": [
      {
        "id": "G051_momentum_1",
        "title": "Momentum Check",
        "description": "Identify one area of your life where you're stuck. What would restart momentum there?",
        "estimated_duration": "10 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G051_momentum_2",
        "title": "One Step",
        "description": "Take one small action toward something you've been putting off.",
        "estimated_duration": "Varies",
        "intensity": "moderate",
        "type": "embodiment"
      }
    ]
  },

  "G052": { // Voltara - Electricity/Flow
    "quests": [
      {
        "id": "G052_flow_1",
        "title": "Flow State",
        "description": "Spend 20 minutes doing something that puts you in a flow state (no distractions).",
        "estimated_duration": "20 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      },
      {
        "id": "G052_flow_2",
        "title": "Electricity Observation",
        "description": "Observe where you feel most energized, most alive. Describe it in one sentence.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  // ============================================================
  // NAVIGATION CATEGORY
  // ============================================================

  "G100": { // Pathfind - Direction
    "quests": [
      {
        "id": "G100_path_1",
        "title": "Path Vision",
        "description": "Imagine yourself one year from now. What has changed? Write one thing.",
        "estimated_duration": "10 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G100_path_2",
        "title": "Current Direction",
        "description": "Honestly assess: are your daily actions aligned with where you want to go?",
        "estimated_duration": "10 minutes",
        "intensity": "moderate",
        "type": "reflection"
      }
    ]
  },

  "G101": { // Orionis - Orientation/Perspective
    "quests": [
      {
        "id": "G101_orient_1",
        "title": "Perspective Shift",
        "description": "Look at a problem from a different perspective. How does it change?",
        "estimated_duration": "10 minutes",
        "intensity": "moderate",
        "type": "reflection"
      },
      {
        "id": "G101_orient_2",
        "title": "Other's Eyes",
        "description": "Imagine how someone you respect would view your current situation.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  "G102": { // Navigus - Passage/Transition
    "quests": [
      {
        "id": "G102_passage_1",
        "title": "Transition Awareness",
        "description": "Notice one transition happening in your life right now (big or small).",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G102_passage_2",
        "title": "Crossing Over",
        "description": "Take one concrete step through a transition you're in the middle of.",
        "estimated_duration": "Varies",
        "intensity": "moderate",
        "type": "embodiment"
      }
    ]
  },

  // ============================================================
  // COMMUNICATION CATEGORY
  // ============================================================

  "G150": { // Sonus - Voice/Expression
    "quests": [
      {
        "id": "G150_voice_1",
        "title": "Find Your Voice",
        "description": "Say something true that you normally keep unsaid. Notice what happens.",
        "estimated_duration": "Varies",
        "intensity": "moderate",
        "type": "embodiment"
      },
      {
        "id": "G150_voice_2",
        "title": "Expression Audit",
        "description": "What does your authentic voice sound like? Describe it in one sentence.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  "G151": { // Dialogus - Dialogue/Mutual Exchange
    "quests": [
      {
        "id": "G151_dialogue_1",
        "title": "Deep Listen",
        "description": "Have one conversation where you listen more than you speak.",
        "estimated_duration": "15-30 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      },
      {
        "id": "G151_dialogue_2",
        "title": "Mutual Recognition",
        "description": "With one person, share something true and listen to their response.",
        "estimated_duration": "20 minutes",
        "intensity": "moderate",
        "type": "embodiment"
      }
    ]
  },

  "G152": { // Harmonia - Harmony/Resonance
    "quests": [
      {
        "id": "G152_harmony_1",
        "title": "Dissonance Detection",
        "description": "Notice one area of your life where things feel out of harmony.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G152_harmony_2",
        "title": "Find the Rhythm",
        "description": "Spend time with something that naturally harmonizes with you (music, nature, etc.)",
        "estimated_duration": "20 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      }
    ]
  },

  // ============================================================
  // DEFENSE CATEGORY
  // ============================================================

  "G200": { // Aegis - Protection/Boundaries
    "quests": [
      {
        "id": "G200_boundary_1",
        "title": "Boundary Awareness",
        "description": "Identify one boundary you need but haven't set.",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      },
      {
        "id": "G200_boundary_2",
        "title": "One Boundary",
        "description": "Set one boundary today—even a small one.",
        "estimated_duration": "Varies",
        "intensity": "moderate",
        "type": "embodiment"
      }
    ]
  },

  "G201": { // Sentinel - Watchfulness/Discernment
    "quests": [
      {
        "id": "G201_watch_1",
        "title": "Watchfulness",
        "description": "Pay attention today. Notice what deserves your attention and what doesn't.",
        "estimated_duration": "Ongoing",
        "intensity": "gentle",
        "type": "observation"
      },
      {
        "id": "G201_watch_2",
        "title": "Discernment",
        "description": "What signals in your environment have you been ignoring?",
        "estimated_duration": "10 minutes",
        "intensity": "moderate",
        "type": "reflection"
      }
    ]
  },

  // ============================================================
  // LIFE-SUPPORT CATEGORY
  // ============================================================

  "G250": { // Vitalax - Vitality/Aliveness
    "quests": [
      {
        "id": "G250_vitality_1",
        "title": "What Makes You Alive",
        "description": "Do one thing today that makes you feel genuinely alive.",
        "estimated_duration": "30 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      },
      {
        "id": "G250_vitality_2",
        "title": "Vitality Scan",
        "description": "How vital do you feel right now? What would restore energy?",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  "G251": { // Sustain - Sustainability/Nourishment
    "quests": [
      {
        "id": "G251_sustain_1",
        "title": "What Sustains You",
        "description": "List three things (big or small) that sustain you. Do one today.",
        "estimated_duration": "10 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      },
      {
        "id": "G251_sustain_2",
        "title": "Nourishment Check",
        "description": "Are you genuinely nourishing yourself, or just getting by?",
        "estimated_duration": "5 minutes",
        "intensity": "gentle",
        "type": "reflection"
      }
    ]
  },

  // ============================================================
  // RESEARCH CATEGORY
  // ============================================================

  "G300": { // Investigus - Investigation/Discovery
    "quests": [
      {
        "id": "G300_investigate_1",
        "title": "Curiosity",
        "description": "Pick one thing you've always wondered about. Spend 15 minutes exploring it.",
        "estimated_duration": "15 minutes",
        "intensity": "gentle",
        "type": "exploration"
      },
      {
        "id": "G300_investigate_2",
        "title": "Learn Something New",
        "description": "Discover one thing about yourself, your world, or a topic of interest.",
        "estimated_duration": "20 minutes",
        "intensity": "gentle",
        "type": "embodiment"
      }
    ]
  },

  "G301": { // Theorix - Theory/Understanding
    "quests": [
      {
        "id": "G301_theory_1",
        "title": "Make Meaning",
        "description": "Take something you've experienced and try to understand *why* it happened.",
        "estimated_duration": "10 minutes",
        "intensity": "moderate",
        "type": "reflection"
      },
      {
        "id": "G301_theory_2",
        "title": "Test an Assumption",
        "description": "Take one assumption you have and question whether it's actually true.",
        "estimated_duration": "10 minutes",
        "intensity": "moderate",
        "type": "reflection"
      }
    ]
  }
};

/**
 * Helper function to merge sample quests into your glyph data
 *
 * Usage:
 * mergeQuestsIntoGlyphs(window.GLYPHS_DATA, SAMPLE_QUESTS_PHASE1);
 */
function mergeQuestsIntoGlyphs(glyphsData, questData) {
  Object.entries(questData).forEach(([glyphId, questInfo]) => {
    if (glyphsData[glyphId]) {
      glyphsData[glyphId].quests = questInfo.quests;
      console.log(`[Quests] Merged quests for ${glyphId}`);
    } else {
      console.warn(`[Quests] Glyph not found: ${glyphId}`);
    }
  });
}

// Auto-merge if GLYPHS_DATA is available
if (typeof window !== 'undefined' && window.GLYPHS_DATA) {
  window.addEventListener('load', () => {
    if (window.GLYPHS_DATA && !window.GLYPHS_DATA.G001?.quests) {
      mergeQuestsIntoGlyphs(window.GLYPHS_DATA, SAMPLE_QUESTS_PHASE1);
      console.log('[Sample Quests] Merged into GLYPHS_DATA');
    }
  });
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SAMPLE_QUESTS_PHASE1, mergeQuestsIntoGlyphs };
}
