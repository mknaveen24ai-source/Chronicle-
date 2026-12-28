/**
 * Level Definitions and Tutorial Progression for Chronicle Aperture.
 * Level 1: The Illuminated Chamber (controlled tutorial room)
 * Level 2: The Last Illumination (high-pressure finale)
 */

export const LEVELS = {
  1: {
    id: 1,
    roman: 'I',
    name: 'The Illuminated Chamber',
    subtitle: 'Controlled Tutorial Chamber',
    targetCaptures: 6,
    lanes: [340],
    silhouetteSpeed: 84,
    spawnInterval: 3.1,
    maxConcurrentSilhouettes: 2,
    toleranceDeg: 24,
    lightDrainRate: 2.1, // % per second
    lightRestoreOnCapture: 12,
    lightPenaltyOnFail: 10,
    lightPenaltyOnEscape: 7,
    inkEnabled: true,
    inkStartCaptureThreshold: 1, // Ink begins appearing gradually after 1st capture
    inkSpeed: 42,
    inkInterval: 4.4,
    inkCurve: 10,
    passiveInkRate: 0.45,
    slitHitDanger: 14,
    deflectDanger: 2,
    failInkSurge: 10,
    escapeInkSurge: 7,
    baseScore: 150,
    maxStrikes: 3,
    parchmentVariant: 1,
    tutorials: [
      {
        atCaptures: 0,
        text: 'Step 1: Rotate the brass aperture (A / D or ← / →) to align the burgundy pointer with the approaching silhouette’s golden notch.',
      },
      {
        atCaptures: 1,
        text: 'Step 2: Wait until the silhouette enters the dashed Focal Ring, then press SPACE or click Activate Seal. Watch out for drifting marginalia ink!',
      },
      {
        atCaptures: 2,
        text: 'Step 3: One more capture triggers your first Conveyor Reversal! Every 3rd successful seal flips conveyor direction and purges ink.',
      },
      {
        atCaptures: 3,
        text: 'Conveyors Reversed! Notice the gears and silhouettes changed direction. Capture 3 more silhouettes to seal Folio I.',
      },
    ],
  },

  2: {
    id: 2,
    roman: 'II',
    name: 'The Last Illumination',
    subtitle: 'High-Pressure Finale',
    targetCaptures: 9,
    lanes: [276, 404],
    silhouetteSpeed: 138,
    spawnInterval: 2.15,
    maxConcurrentSilhouettes: 3,
    toleranceDeg: 15,
    lightDrainRate: 3.35, // Faster fading light
    lightRestoreOnCapture: 9,
    lightPenaltyOnFail: 15,
    lightPenaltyOnEscape: 11,
    inkEnabled: true,
    inkStartCaptureThreshold: 0, // Ink starts immediately
    inkSpeed: 68,
    inkInterval: 2.65,
    inkCurve: 26,
    passiveInkRate: 0.75,
    slitHitDanger: 19,
    deflectDanger: 3.5,
    failInkSurge: 15,
    escapeInkSurge: 10,
    baseScore: 260,
    maxStrikes: 3,
    parchmentVariant: 2,
    tutorials: [
      {
        atCaptures: 0,
        text: 'Folio II: Dual conveyors active, tighter alignment tolerance, faster light decay, and aggressive ink! Every 3rd activation reverses both tracks.',
      },
      {
        atCaptures: 6,
        text: 'Final Sequence! Only 3 silhouettes remain before the Last Illumination is preserved.',
      },
    ],
  },
};

export function getLevelConfig(levelNumber) {
  return LEVELS[levelNumber] || LEVELS[1];
}

export function getTutorialForState(levelConfig, captures) {
  if (!levelConfig.tutorials || levelConfig.tutorials.length === 0) return '';
  let chosen = '';
  for (const tip of levelConfig.tutorials) {
    if (captures >= tip.atCaptures) {
      chosen = tip.text;
    }
  }
  return chosen;
}
