/**
 * LEDONOVA Activation Formula Module — Phase 3
 * Computes activation vectors, time-series signatures, and mode transitions
 *
 * Formulas:
 * - Activation vector: A(G) = (P, R, A, W)
 * - Activation score: score(G) = (P + R + A + W) / 4
 * - Activation signature: S(G,t) = P·sin(ωt) + R·cos(ωt) + A·e^(-λt)
 * - Mode transitions: based on normalized activation over time
 */

const ACTIVATION_FORMULAS = (() => {
  // Constants from specification
  const SIGNATURE_CONSTANTS = {
    omega: 0.314,      // Frequency (~2π/20)
    lambda: 0.012,     // Decay rate
    period: 20,        // Timesteps per cycle
    maxTimesteps: 100  // Maximum simulation length
  };

  const MODES = {
    dormant: {
      threshold: 0.0,
      range: [0, 0.15],
      responsiveness: "3-5 ts",
      xpMultiplier: 0.5
    },
    present: {
      threshold: 0.25,
      range: [0.15, 0.65],
      responsiveness: "1-2 ts",
      xpMultiplier: 1.0
    },
    resonant: {
      threshold: 0.65,
      range: [0.65, 0.95],
      responsiveness: "immediate",
      xpMultiplier: 2.0
    },
    overdrive: {
      threshold: 0.95,
      range: [0.95, 1.0],
      responsiveness: "hyper",
      xpMultiplier: 3.0
    }
  };

  /**
   * Compute activation score from PRAW vector
   * Formula: score = (P + R + A + W) / 4
   */
  function computeActivationScore(P, R, A, W) {
    return Math.round((P + R + A + W) / 4);
  }

  /**
   * Compute activation signature at time t
   * Formula: S(G,t) = P·sin(ωt) + R·cos(ωt) + A·e^(-λt)
   * Normalized to 0-1 range
   */
  function computeActivationSignature(P, R, A, t) {
    const { omega, lambda } = SIGNATURE_CONSTANTS;

    // Raw signature value
    const sinComponent = P * Math.sin(omega * t);
    const cosComponent = R * Math.cos(omega * t);
    const decayComponent = A * Math.exp(-lambda * t);
    const raw = sinComponent + cosComponent + decayComponent;

    // Normalize to 0-1 range based on max possible (P + R + A)
    const maxPossible = P + R + A;
    const normalized = maxPossible > 0 ? Math.max(0, Math.min(1, raw / maxPossible)) : 0;

    return {
      raw,
      normalized,
      sinComponent,
      cosComponent,
      decayComponent
    };
  }

  /**
   * Compute activation timeseries (full cycle)
   * Returns array of activation values from t=0 to t=period
   */
  function computeActivationTimeseries(P, R, A, timesteps = SIGNATURE_CONSTANTS.period) {
    const timeseries = [];

    for (let t = 0; t <= timesteps; t++) {
      const signature = computeActivationSignature(P, R, A, t);
      timeseries.push({
        t,
        activation: signature.normalized,
        raw: signature.raw
      });
    }

    return timeseries;
  }

  /**
   * Determine activation mode based on current activation value
   * Returns mode name and metadata
   */
  function determineActivationMode(normalizedActivation) {
    const modes = ['dormant', 'present', 'resonant', 'overdrive'];

    for (const mode of modes) {
      const [min, max] = MODES[mode].range;
      if (normalizedActivation >= min && normalizedActivation <= max) {
        return {
          mode,
          threshold: MODES[mode].threshold,
          range: MODES[mode].range,
          responsiveness: MODES[mode].responsiveness,
          xpMultiplier: MODES[mode].xpMultiplier
        };
      }
    }

    return {
      mode: 'dormant',
      threshold: 0,
      range: [0, 0.15],
      responsiveness: '3-5 ts',
      xpMultiplier: 0.5
    };
  }

  /**
   * Compute activation event from interaction
   * Event types: activation, interaction, resonance, evolution
   * Returns event object with metadata
   */
  function createActivationEvent(type, metadata = {}) {
    return {
      timestamp: new Date().toISOString(),
      type, // "activation" | "interaction" | "resonance" | "evolution"
      metadata,
      xpGain: metadata.xpGain || 0
    };
  }

  /**
   * Simulate activation response curve over time
   * Shows how a glyph's activation evolves through a series of events
   */
  function simulateActivationResponse(baseP, baseR, baseA, events = [], timesteps = 100) {
    const timeline = [];
    let currentP = baseP;
    let currentR = baseR;
    let currentA = baseA;

    // Normalize base values to 0-1
    const pNorm = baseP / 100;
    const rNorm = baseR / 100;
    const aNorm = baseA / 100;

    for (let t = 0; t <= timesteps; t++) {
      // Apply events that occur at this timestep
      let eventBoost = 0;
      const eventsAtT = events.filter(e => e.timestep === t);

      eventsAtT.forEach(event => {
        switch (event.type) {
          case 'activation':
            eventBoost += event.strength || 0.1;
            break;
          case 'resonance':
            eventBoost += event.strength || 0.15;
            break;
          case 'evolution':
            eventBoost += event.strength || 0.2;
            break;
          default:
            eventBoost += 0.05;
        }
      });

      // Compute activation at this timestep
      const signature = computeActivationSignature(
        pNorm * 100 + (eventBoost * 20),
        rNorm * 100 + (eventBoost * 15),
        aNorm * 100 + (eventBoost * 10),
        t
      );

      const mode = determineActivationMode(signature.normalized);

      timeline.push({
        t,
        activation: signature.normalized,
        mode: mode.mode,
        events: eventsAtT,
        totalActivation: signature.normalized
      });
    }

    return timeline;
  }

  /**
   * Compute activation potential (capacity for growth)
   * Based on current score relative to max possible (400)
   */
  function computeActivationPotential(score) {
    const maxScore = 100; // Average of 100 per component
    const potential = Math.max(0, (maxScore - (score / 4)) / maxScore);
    return Math.round(potential * 100) / 100;
  }

  /**
   * Apply activation formulas to all glyphs
   * Computes scores, signatures, timeseries, and potential
   */
  function applyActivationFormulas(glyphs) {
    console.log('[Activation] Computing activation formulas for 600 glyphs...');

    const enhanced = glyphs.map(glyph => {
      const { P, R, A, W } = glyph.praw;

      // Compute score
      const score = computeActivationScore(P, R, A, W);

      // Compute base signature at t=0
      const baseSignature = computeActivationSignature(P, R, A, 0);

      // Compute initial mode
      const initialMode = determineActivationMode(baseSignature.normalized);

      // Compute timeseries (full cycle)
      const timeseries = computeActivationTimeseries(P, R, A);

      // Compute potential
      const potential = computeActivationPotential(score);

      return {
        ...glyph,
        activation: {
          ...glyph.activation,
          vector: { P, R, A, W },
          score,
          potential,
          signature: {
            formula: "P*sin(ωt) + R*cos(ωt) + A*exp(-λt)",
            omega: SIGNATURE_CONSTANTS.omega,
            lambda: SIGNATURE_CONSTANTS.lambda,
            period: SIGNATURE_CONSTANTS.period,
            baseValue: Math.round(baseSignature.normalized * 100) / 100
          },
          timeseries: timeseries.map(t => ({
            t: t.t,
            activation: Math.round(t.activation * 100) / 100
          })),
          modes: MODES,
          currentMode: initialMode.mode,
          modeMetadata: initialMode,
          events: [],
          lastActivation: null,
          activationCount: 0,
          peakActivation: Math.round(Math.max(...timeseries.map(t => t.activation)) * 100) / 100,
          averageActivation: Math.round((timeseries.reduce((sum, t) => sum + t.activation, 0) / timeseries.length) * 100) / 100
        }
      };
    });

    console.log('[Activation] ✓ Activation formulas applied to all glyphs');
    return enhanced;
  }

  return {
    computeActivationScore,
    computeActivationSignature,
    computeActivationTimeseries,
    determineActivationMode,
    createActivationEvent,
    simulateActivationResponse,
    computeActivationPotential,
    applyActivationFormulas,
    MODES,
    SIGNATURE_CONSTANTS
  };
})();

// Export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { ACTIVATION_FORMULAS };
}

if (typeof window !== 'undefined') {
  window.ACTIVATION_FORMULAS = ACTIVATION_FORMULAS;
}
