/**
 * Canvas Rendering Engine for Chronicle Aperture.
 * Composites procedural parchment cache, conveyor mechanisms, silhouettes,
 * aperture blades, marginalia ink, particles, and dynamic candlelight illumination.
 */

import { createParchmentCache } from './textures.js';
import { TWO_PI } from './aperture.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas ? canvas.getContext('2d') : null;
    this.width = canvas ? canvas.width : 1100;
    this.height = canvas ? canvas.height : 680;
    this.parchmentCache = {};
    this.shakeTimer = 0;
    this.shakeMagnitude = 0;
    this.transitionFlash = 0;
  }

  triggerShake(magnitude = 7, duration = 0.22) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerTransitionFlash() {
    this.transitionFlash = 1;
  }

  updateEffects(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeMagnitude = 0;
    }
    if (this.transitionFlash > 0) {
      this.transitionFlash = Math.max(0, this.transitionFlash - dt * 1.8);
    }
  }

  _getParchment(variant) {
    if (!this.parchmentCache[variant]) {
      this.parchmentCache[variant] = createParchmentCache(
        this.width,
        this.height,
        variant
      );
    }
    return this.parchmentCache[variant];
  }

  render(state) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const { width, height } = this;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // Subtle screen shake on impact/reversal
    if (this.shakeTimer > 0) {
      const ox = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      const oy = (Math.random() - 0.5) * 2 * this.shakeMagnitude;
      ctx.translate(ox, oy);
    }

    // 1. Illuminated parchment background
    const variant = state.levelConfig ? state.levelConfig.parchmentVariant : 1;
    const bg = this._getParchment(variant);
    if (bg) {
      ctx.drawImage(bg, 0, 0);
    } else {
      ctx.fillStyle = '#f4ebd9';
      ctx.fillRect(0, 0, width, height);
    }

    // Header watermark title inside the folio margin
    this._renderFolioHeader(ctx, state);

    // 2. Adjacent conveyor mechanisms
    const lanes = state.levelConfig ? state.levelConfig.lanes : [340];
    state.conveyor.render(ctx, lanes);

    // 3. Approaching silhouettes
    const toleranceRad = state.toleranceRad;
    for (const s of state.silhouettes) {
      const alignment = state.aperture.isAlignedWith(s.targetAngle, toleranceRad);
      s.render(ctx, alignment.aligned);
    }

    // Check if any silhouette inside focal zone is currently aligned
    const anyAlignedInZone = state.silhouettes.some(
      (s) => s.inFocalZone && state.aperture.isAlignedWith(s.targetAngle, toleranceRad).aligned
    );

    // 4. Central rotating parchment-seal aperture
    state.aperture.render(ctx, toleranceRad, anyAlignedInZone);

    if (anyAlignedInZone) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px "Palatino Linotype", Georgia, serif';
      ctx.fillStyle = '#5c6643';
      ctx.fillText('✦ ALIGNED · SEAL NOW (SPACE)', state.aperture.x, state.aperture.y + state.aperture.outerRadius + 28);
      ctx.restore();
    }

    // 5. Marginalia ink motes, stains, and border tendrils
    state.ink.render(ctx, width, height);

    // 6. Particles, shockwaves & floating callouts
    state.particles.render(ctx);

    // 7. Fading candlelight vignette
    this._renderLighting(ctx, state.light, state.aperture);

    // 8. Level transition gold veil
    if (this.transitionFlash > 0) {
      ctx.fillStyle = `rgba(251, 246, 236, ${this.transitionFlash * 0.7})`;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.restore();
  }

  _renderFolioHeader(ctx, state) {
    if (!state.levelConfig) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(61, 43, 34, 0.72)';
    ctx.font = 'bold 14px "Palatino Linotype", Georgia, serif';
    ctx.fillText(
      `FOLIO ${state.levelConfig.roman}  ·  ${state.levelConfig.name.toUpperCase()}`,
      this.width / 2,
      54
    );

    // Subtle compass rose crosshair in center
    ctx.strokeStyle = 'rgba(140, 102, 28, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(state.aperture.x - 24, state.aperture.y);
    ctx.lineTo(state.aperture.x + 24, state.aperture.y);
    ctx.moveTo(state.aperture.x, state.aperture.y - 24);
    ctx.lineTo(state.aperture.x, state.aperture.y + 24);
    ctx.stroke();
    ctx.restore();
  }

  _renderLighting(ctx, lightPct, aperture) {
    const norm = Math.max(0, Math.min(1, lightPct / 100));
    const innerR = 120 + norm * 165;
    const outerR = 360 + norm * 420;
    const edgeDarkness = (1 - norm) * 0.78 + 0.08;

    const grad = ctx.createRadialGradient(
      aperture.x,
      aperture.y,
      innerR,
      aperture.x,
      aperture.y,
      outerR
    );
    grad.addColorStop(0, 'rgba(255, 244, 210, 0)');
    grad.addColorStop(0.65, `rgba(42, 26, 18, ${edgeDarkness * 0.45})`);
    grad.addColorStop(1, `rgba(18, 10, 7, ${edgeDarkness})`);

    ctx.save();
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Warm candle glow ring when light is healthy
    if (norm > 0.25) {
      ctx.strokeStyle = `rgba(229, 190, 103, ${norm * 0.2})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(aperture.x, aperture.y, aperture.outerRadius + 10, 0, TWO_PI);
      ctx.stroke();
    }
    ctx.restore();
  }
}
