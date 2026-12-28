/**
 * Marginalia Ink System.
 * Spawns animated ink tendrils/motes along manuscript margins, drifts them
 * toward the central aperture, detects collisions against either the solid
 * shutter plates (deflected) or open sighting slit (penetrates & spikes danger),
 * and tracks overall ink danger accumulation (0-100%).
 */

import { TWO_PI } from './aperture.js';

export class InkSystem {
  constructor() {
    this.blots = [];
    this.stains = [];
    this.danger = 0; // 0 to 100
    this.spawnTimer = 0;
  }

  reset() {
    this.blots.length = 0;
    this.stains.length = 0;
    this.danger = 0;
    this.spawnTimer = 1.6;
  }

  addDanger(amount) {
    this.danger = Math.max(0, Math.min(100, this.danger + amount));
    return this.danger;
  }

  purgeInk(dangerReduction = 10, pulseCenter = null, purgeRadius = 240) {
    this.addDanger(-dangerReduction);
    if (!pulseCenter) return 0;

    let banished = 0;
    for (let i = this.blots.length - 1; i >= 0; i--) {
      const b = this.blots[i];
      const dist = Math.hypot(b.x - pulseCenter.x, b.y - pulseCenter.y);
      if (dist <= purgeRadius) {
        this.blots.splice(i, 1);
        banished += 1;
      }
    }
    if (this.stains.length > 0 && banished > 0) {
      this.stains.shift();
    }
    return banished;
  }

  spawnBlot(stageWidth, stageHeight, center, speed, curveStrength = 0) {
    // Choose a margin edge (top, bottom, left, right)
    const side = Math.floor(Math.random() * 4);
    let x = 0;
    let y = 0;
    if (side === 0) {
      x = 80 + Math.random() * (stageWidth - 160);
      y = 34;
    } else if (side === 1) {
      x = 80 + Math.random() * (stageWidth - 160);
      y = stageHeight - 34;
    } else if (side === 2) {
      x = 34;
      y = 70 + Math.random() * (stageHeight - 140);
    } else {
      x = stageWidth - 34;
      y = 70 + Math.random() * (stageHeight - 140);
    }

    const dx = center.x - x;
    const dy = center.y - y;
    const dist = Math.max(1, Math.hypot(dx, dy));

    this.blots.push({
      x,
      y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      speed,
      radius: 10 + Math.random() * 5,
      curveStrength,
      wobblePhase: Math.random() * TWO_PI,
    });
  }

  update(dt, config, aperture, conveyorDir, stageWidth, stageHeight) {
    const events = {
      slitHits: 0,
      deflections: 0,
      hitPositions: [],
      deflectPositions: [],
    };

    // Gradual passive ink pressure scaled by active blots
    if (this.blots.length > 0) {
      this.addDanger(this.blots.length * config.passiveInkRate * dt);
    }

    // Spawning
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && config.inkEnabled) {
      this.spawnBlot(
        stageWidth,
        stageHeight,
        { x: aperture.x, y: aperture.y },
        config.inkSpeed,
        config.inkCurve
      );
      this.spawnTimer = config.inkInterval;
    }

    // Move blots & detect collisions with the aperture ring
    for (let i = this.blots.length - 1; i >= 0; i--) {
      const b = this.blots[i];
      b.wobblePhase += dt * 4.5;

      // Subtle curve + conveyor drift influence
      const dx = aperture.x - b.x;
      const dy = aperture.y - b.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const perpX = -dy / dist;
      const perpY = dx / dist;

      const curveOffset = Math.sin(b.wobblePhase) * b.curveStrength;
      b.x += ((dx / dist) * b.speed + perpX * curveOffset + conveyorDir * 12) * dt;
      b.y += ((dy / dist) * b.speed + perpY * curveOffset) * dt;

      // Check collision with aperture outer ring
      const newDist = Math.hypot(b.x - aperture.x, b.y - aperture.y);
      if (newDist <= aperture.outerRadius + b.radius * 0.5) {
        const approachAngle = Math.atan2(b.y - aperture.y, b.x - aperture.x);
        const enteredSlit = aperture.isAngleInsideOpenSlit(approachAngle, 0.44);

        if (enteredSlit) {
          this.addDanger(config.slitHitDanger);
          this._addStain(b.x, b.y, 16 + Math.random() * 10);
          events.slitHits += 1;
          events.hitPositions.push({ x: b.x, y: b.y });
        } else {
          // Deflected by solid brass shutter blades (minor residual ink buildup)
          this.addDanger(config.deflectDanger);
          events.deflections += 1;
          events.deflectPositions.push({ x: b.x, y: b.y });
        }
        this.blots.splice(i, 1);
      }
    }

    return events;
  }

  _addStain(x, y, radius) {
    this.stains.push({ x, y, radius, alpha: 0.28 });
    if (this.stains.length > 14) {
      this.stains.shift();
    }
  }

  render(ctx, stageWidth, stageHeight) {
    ctx.save();

    // Persistent parchment ink stains
    for (const s of this.stains) {
      const grad = ctx.createRadialGradient(s.x, s.y, 2, s.x, s.y, s.radius);
      grad.addColorStop(0, `rgba(36, 25, 20, ${s.alpha})`);
      grad.addColorStop(0.6, `rgba(107, 29, 47, ${s.alpha * 0.65})`);
      grad.addColorStop(1, 'rgba(36, 25, 20, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, TWO_PI);
      ctx.fill();
    }

    // Creeping marginalia border vignette proportional to danger
    if (this.danger > 12) {
      const intensity = Math.min(0.55, (this.danger / 100) * 0.55);
      const borderGrad = ctx.createRadialGradient(
        stageWidth / 2,
        stageHeight / 2,
        stageHeight * 0.26,
        stageWidth / 2,
        stageHeight / 2,
        stageWidth * 0.62
      );
      borderGrad.addColorStop(0, 'rgba(36, 25, 20, 0)');
      borderGrad.addColorStop(1, `rgba(48, 13, 21, ${intensity})`);
      ctx.fillStyle = borderGrad;
      ctx.fillRect(0, 0, stageWidth, stageHeight);
    }

    // Active drifting ink motes / tendrils
    for (const b of this.blots) {
      ctx.save();
      ctx.translate(b.x, b.y);
      const wobble = 1 + Math.sin(b.wobblePhase) * 0.12;

      // Outer burgundy aura
      ctx.fillStyle = 'rgba(107, 29, 47, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 1.38 * wobble, 0, TWO_PI);
      ctx.fill();

      // Core dark ink drop
      ctx.fillStyle = '#241914';
      ctx.strokeStyle = '#6b1d2f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * wobble, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();

      // Tendril spur
      ctx.fillStyle = '#3d2b22';
      ctx.beginPath();
      ctx.arc(
        Math.cos(b.wobblePhase) * 4,
        Math.sin(b.wobblePhase) * 4,
        b.radius * 0.45,
        0,
        TWO_PI
      );
      ctx.fill();

      ctx.restore();
    }

    ctx.restore();
  }
}
