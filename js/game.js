/**
 * Core Game Loop & State Machine for Chronicle Aperture.
 * Orchestrates delta-time simulation, aperture alignment & capture detection,
 * score/combo multipliers, light countdown, marginalia ink pressure,
 * every-3rd-activation conveyor reversal, and Level 1 -> Level 2 progression.
 */

import { Aperture, TWO_PI } from './aperture.js';
import { ConveyorSystem } from './conveyor.js';
import { InkSystem } from './ink.js';
import { ParticleSystem } from './particles.js';
import { Silhouette, SILHOUETTE_KINDS } from './silhouette.js';
import { getLevelConfig, getTutorialForState } from './levels.js';

export class Game {
  constructor({
    renderer = null,
    audio = null,
    ui = null,
    input = null,
    stageWidth = 1100,
    stageHeight = 680,
  } = {}) {
    this.renderer = renderer;
    this.audio = audio;
    this.ui = ui;
    this.input = input;
    this.stageWidth = stageWidth;
    this.stageHeight = stageHeight;

    this.aperture = new Aperture(stageWidth / 2, stageHeight / 2);
    this.conveyor = new ConveyorSystem(stageWidth, [340]);
    this.ink = new InkSystem();
    this.particles = new ParticleSystem();

    this.phase = 'menu'; // menu | instructions | credits | playing | paused | levelComplete | gameover | victory
    this.currentLevel = 1;
    this.levelConfig = getLevelConfig(1);

    this.silhouettes = [];
    this.nextSilhouetteId = 1;
    this.spawnTimer = 0.5;
    this.laneToggleIndex = 0;

    // Run & Level Metrics
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 1;
    this.levelCaptures = 0;
    this.totalCaptures = 0;
    this.totalAttempts = 0;
    this.successfulActivations = 0;
    this.reversals = 0;
    this.light = 100;
    this.strikes = 0;
    this.elapsedSeconds = 0;

    this._rafId = null;
    this._lastTimestamp = 0;
  }

  get toleranceRad() {
    return (this.levelConfig.toleranceDeg * Math.PI) / 180;
  }

  startLoop() {
    if (typeof window === 'undefined' || this._rafId !== null) return;
    this._lastTimestamp = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0, (now - this._lastTimestamp) / 1000));
      this._lastTimestamp = now;

      if (this.phase === 'playing') {
        this.step(dt);
      } else {
        this.renderer?.updateEffects(dt);
      }
      this.renderer?.render(this.getRenderState());
      this._rafId = window.requestAnimationFrame(tick);
    };
    this._rafId = window.requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this._rafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  startNewGame() {
    this.audio?.unlock();
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 1;
    this.totalCaptures = 0;
    this.totalAttempts = 0;
    this.successfulActivations = 0;
    this.reversals = 0;
    this.elapsedSeconds = 0;
    this.startLevel(1);
  }

  startLevel(levelNumber) {
    this.currentLevel = levelNumber;
    this.levelConfig = getLevelConfig(levelNumber);

    this.aperture.reset(this.stageWidth / 2, this.stageHeight / 2);
    this.conveyor.reset(this.levelConfig.lanes);
    this.ink.reset();
    this.particles.clear();

    this.silhouettes = [];
    this.spawnTimer = 0.35;
    this.laneToggleIndex = 0;
    this.levelCaptures = 0;
    this.combo = 0;
    this.light = 100;
    this.strikes = 0;

    this.phase = 'playing';
    this.renderer?.triggerTransitionFlash();
    this.ui?.showScreen('playing');
    this.syncHUD();
    this.audio?.stopMusic();
    this.audio?.startMusic(levelNumber);
  }

  togglePause() {
    if (this.phase === 'playing') {
      this.phase = 'paused';
      this.audio?.stopMusic();
      this.ui?.showScreen('pause');
    } else if (this.phase === 'paused') {
      this.phase = 'playing';
      this._lastTimestamp = typeof performance !== 'undefined' ? performance.now() : 0;
      this.ui?.showScreen('playing');
      this.syncHUD();
      this.audio?.startMusic(this.currentLevel);
    }
  }

  returnToMenu() {
    this.phase = 'menu';
    this.audio?.stopMusic();
    this.ui?.showScreen('menu');
  }

  showInstructions() {
    this.phase = 'instructions';
    this.ui?.showScreen('instructions');
  }

  showCredits() {
    this.phase = 'credits';
    this.ui?.showScreen('credits');
  }

  step(dt) {
    if (this.phase !== 'playing') return;

    this.elapsedSeconds += dt;
    this.renderer?.updateEffects(dt);

    // Handle player rotation input
    const rotDir = this.input ? this.input.getRotationDirection() : 0;
    if (rotDir !== 0) {
      this.aperture.rotate(rotDir, dt);
      this.audio?.playRotateTick();
    }

    this.aperture.update(dt);
    this.conveyor.update(dt, this.levelConfig.silhouetteSpeed);
    this.particles.update(dt);

    // Spawn silhouettes along conveyor lanes
    this.spawnTimer -= dt;
    if (
      this.spawnTimer <= 0 &&
      this.silhouettes.length < this.levelConfig.maxConcurrentSilhouettes
    ) {
      this.spawnSilhouette();
      this.spawnTimer = this.levelConfig.spawnInterval;
    }

    // Update silhouettes
    const focalCenter = { x: this.aperture.x, y: this.aperture.y };
    for (let i = this.silhouettes.length - 1; i >= 0; i--) {
      const s = this.silhouettes[i];
      s.update(
        dt,
        this.conveyor.direction,
        this.stageWidth,
        focalCenter,
        this.aperture.focalRadius
      );

      if (s.captured) {
        this.silhouettes.splice(i, 1);
      } else if (s.escaped) {
        this.silhouettes.splice(i, 1);
        this.combo = 0;
        this.light = Math.max(0, this.light - this.levelConfig.lightPenaltyOnEscape);
        this.ink.addDanger(this.levelConfig.escapeInkSurge);
        this.particles.spawnFloatingText(
          this.aperture.x,
          this.aperture.y + 135,
          'SILHOUETTE ESCAPED!',
          '#8c661c'
        );
      }
    }

    // Update marginalia ink once past tutorial threshold
    const inkReady =
      this.levelCaptures >= this.levelConfig.inkStartCaptureThreshold;
    const activeInkConfig = {
      ...this.levelConfig,
      inkEnabled: this.levelConfig.inkEnabled && inkReady,
    };
    const inkEvents = this.ink.update(
      dt,
      activeInkConfig,
      this.aperture,
      this.conveyor.direction,
      this.stageWidth,
      this.stageHeight
    );

    if (inkEvents.slitHits > 0) {
      for (const pos of inkEvents.hitPositions) {
        this.particles.spawnInkBurst(pos.x, pos.y, 14);
      }
      this.particles.spawnFloatingText(
        this.aperture.x,
        this.aperture.y - 125,
        'INK BREACH!',
        '#6b1d2f'
      );
      this.renderer?.triggerShake(6, 0.2);
      this.audio?.playCaptureFail();
    }

    if (inkEvents.deflections > 0) {
      for (const pos of inkEvents.deflectPositions) {
        this.particles.spawnGoldBurst(pos.x, pos.y, 5);
      }
    }

    if (this.ink.danger >= 75) {
      this.audio?.playInkWarning();
    }

    // Drain candlelight
    this.light = Math.max(0, this.light - this.levelConfig.lightDrainRate * dt);

    // Check failure conditions
    if (this.light <= 0) {
      this.triggerGameOver(
        'The candlelight extinguished before the chronicle could be sealed.'
      );
      return;
    }

    if (this.ink.danger >= 100) {
      this.triggerGameOver(
        'Creeping marginalia ink overwhelmed the illuminated page.'
      );
      return;
    }

    this.syncHUD();
  }

  spawnSilhouette() {
    const lanes = this.levelConfig.lanes;
    const laneY = lanes[this.laneToggleIndex % lanes.length];
    this.laneToggleIndex += 1;

    const dir = this.conveyor.direction;
    const spawnX = dir > 0 ? -36 : this.stageWidth + 36;
    const kind =
      SILHOUETTE_KINDS[
        (this.nextSilhouetteId + this.currentLevel) % SILHOUETTE_KINDS.length
      ];

    // Step angle in clean 30-degree multiples so alignment targets are crisp
    const stepIdx = Math.floor(Math.random() * 12);
    const targetAngle = (stepIdx * TWO_PI) / 12;

    const speedJitter = 0.92 + Math.random() * 0.16;
    const silhouette = new Silhouette({
      id: this.nextSilhouetteId++,
      kind,
      x: spawnX,
      y: laneY,
      lane: laneY < this.stageHeight / 2 ? -1 : laneY > this.stageHeight / 2 ? 1 : 0,
      speed: this.levelConfig.silhouetteSpeed * speedJitter,
      targetAngle,
    });

    this.silhouettes.push(silhouette);
    return silhouette;
  }

  activateAperture() {
    if (this.phase !== 'playing') return { captured: false, reason: 'not-playing' };
    this.audio?.unlock();
    this.totalAttempts += 1;

    const tolerance = this.toleranceRad;
    const inZone = this.silhouettes.filter((s) => s.inFocalZone && !s.captured);

    // Pick aligned candidate closest to focal center if available, otherwise closest in zone
    let bestCandidate = null;
    let bestEval = null;
    let bestScoreRank = Infinity;

    for (const s of inZone) {
      const evalRes = this.aperture.isAlignedWith(s.targetAngle, tolerance);
      const dist = Math.hypot(s.x - this.aperture.x, s.y - this.aperture.y);
      const rank = (evalRes.aligned ? 0 : 10000) + dist;
      if (rank < bestScoreRank) {
        bestScoreRank = rank;
        bestCandidate = s;
        bestEval = evalRes;
      }
    }

    if (bestCandidate && bestEval?.aligned) {
      bestCandidate.captured = true;
      this.aperture.triggerSnap(true);

      this.combo += 1;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.levelCaptures += 1;
      this.totalCaptures += 1;
      this.successfulActivations += 1;

      const comboMult = 1 + (this.combo - 1) * 0.25;
      const perfectMult = bestEval.isPerfect ? 1.35 : 1;
      const points = Math.round(
        this.levelConfig.baseScore * comboMult * perfectMult
      );
      this.score += points;

      this.light = Math.min(100, this.light + this.levelConfig.lightRestoreOnCapture);
      this.ink.purgeInk(8, { x: this.aperture.x, y: this.aperture.y }, 215);

      this.particles.spawnGoldBurst(
        bestCandidate.x,
        bestCandidate.y,
        bestEval.isPerfect ? 32 : 22
      );
      this.particles.spawnShockwave(
        this.aperture.x,
        this.aperture.y,
        195,
        '#e5be67',
        3.5
      );
      this.particles.spawnFloatingText(
        bestCandidate.x,
        bestCandidate.y - 26,
        bestEval.isPerfect ? `PERFECT +${points}` : `+${points}`,
        '#5c6643'
      );
      this.audio?.playCaptureSuccess(this.combo, bestEval.isPerfect);

      // Every 3rd successful activation reverses adjacent conveyors
      let reversed = false;
      if (this.successfulActivations % 3 === 0) {
        const newDir = this.conveyor.reverse();
        this.reversals += 1;
        reversed = true;
        this.ink.purgeInk(14, { x: this.aperture.x, y: this.aperture.y }, 310);
        this.particles.spawnShockwave(
          this.aperture.x,
          this.aperture.y,
          310,
          '#6b1d2f',
          5
        );
        this.particles.spawnFloatingText(
          this.aperture.x,
          this.aperture.y - 148,
          'CONVEYORS REVERSED!',
          '#6b1d2f'
        );
        this.renderer?.triggerShake(6, 0.25);
        this.audio?.playConveyorReversal();
        this.ui?.showReversalToast(newDir);
      }

      this.syncHUD();

      if (this.levelCaptures >= this.levelConfig.targetCaptures) {
        if (this.currentLevel === 1) {
          this._completeLevel1();
        } else {
          this._triggerVictory();
        }
      }

      return { captured: true, points, reversed, isPerfect: bestEval.isPerfect };
    }

    // Failed capture (misaligned or empty focal zone)
    this.aperture.triggerSnap(false);
    this.combo = 0;
    this.strikes += 1;
    this.light = Math.max(0, this.light - this.levelConfig.lightPenaltyOnFail);
    this.ink.addDanger(this.levelConfig.failInkSurge);

    this.particles.spawnInkBurst(this.aperture.x, this.aperture.y, 16);
    this.particles.spawnFloatingText(
      this.aperture.x,
      this.aperture.y - 34,
      bestCandidate ? 'MISALIGNED!' : 'NO SILHOUETTE!',
      '#922841'
    );
    this.renderer?.triggerShake(8, 0.25);
    this.audio?.playCaptureFail();
    this.syncHUD();

    if (this.strikes >= this.levelConfig.maxStrikes) {
      this.triggerGameOver(
        'Incorrect aperture alignment shattered the parchment seal.'
      );
    } else if (this.light <= 0) {
      this.triggerGameOver(
        'The candlelight extinguished after a misfired seal.'
      );
    } else if (this.ink.danger >= 100) {
      this.triggerGameOver(
        'Ink surge from a misfired seal overwhelmed the manuscript stage.'
      );
    }

    return { captured: false, reason: bestCandidate ? 'misaligned' : 'empty' };
  }

  _completeLevel1() {
    this.phase = 'levelComplete';
    this.audio?.stopMusic();
    this.audio?.playLevelComplete();
    this.ui?.showLevelComplete(this.getStatsSnapshot());
  }

  _triggerVictory() {
    this.phase = 'victory';
    this.audio?.stopMusic();
    this.audio?.playVictory();
    this.ui?.showVictory(this.getStatsSnapshot());
  }

  triggerGameOver(reason) {
    this.phase = 'gameover';
    this.audio?.stopMusic();
    this.audio?.playGameOver();
    this.ui?.showGameOver(reason, this.getStatsSnapshot());
  }

  getStatsSnapshot() {
    return {
      score: this.score,
      totalCaptures: this.totalCaptures,
      totalAttempts: this.totalAttempts,
      reversals: this.reversals,
      maxCombo: this.maxCombo,
      elapsedSeconds: this.elapsedSeconds,
    };
  }

  getRenderState() {
    return {
      levelConfig: this.levelConfig,
      aperture: this.aperture,
      conveyor: this.conveyor,
      silhouettes: this.silhouettes,
      ink: this.ink,
      particles: this.particles,
      light: this.light,
      toleranceRad: this.toleranceRad,
    };
  }

  syncHUD() {
    if (!this.ui) return;
    this.ui.updateHUD({
      phase: this.phase,
      levelRoman: this.levelConfig.roman,
      levelName: this.levelConfig.name,
      score: this.score,
      combo: this.combo,
      levelCaptures: this.levelCaptures,
      targetCaptures: this.levelConfig.targetCaptures,
      light: this.light,
      inkDanger: this.ink.danger,
      successfulActivations: this.successfulActivations,
      conveyorDir: this.conveyor.direction,
      remainingStrikes: Math.max(0, this.levelConfig.maxStrikes - this.strikes),
      tutorialText: getTutorialForState(this.levelConfig, this.levelCaptures),
    });
  }
}
