/**
 * Rotating Parchment-Seal Aperture Mechanism.
 * Manages angular rotation, shutter blade iris animation, alignment math,
 * and ink-slit exposure detection.
 */

export const TWO_PI = Math.PI * 2;

export function normalizeAngle(rad) {
  let a = rad % TWO_PI;
  if (a < 0) a += TWO_PI;
  return a;
}

export function angleDifference(a, b) {
  let diff = normalizeAngle(a) - normalizeAngle(b);
  if (diff > Math.PI) diff -= TWO_PI;
  if (diff < -Math.PI) diff += TWO_PI;
  return diff;
}

export class Aperture {
  constructor(x = 550, y = 340) {
    this.x = x;
    this.y = y;
    this.outerRadius = 172;
    this.focalRadius = 128;
    this.baseInnerRadius = 104;
    this.angle = -Math.PI / 2; // Starts pointing straight up
    this.rotateSpeed = 2.6; // rad/s
    this.bladeCount = 8;

    // Shutter snap animation state
    this.snapTimer = 0;
    this.snapDuration = 0.24;
    this.lastSnapSuccess = true;
    this.flashAlpha = 0;
  }

  reset(x = 550, y = 340) {
    this.x = x;
    this.y = y;
    this.angle = -Math.PI / 2;
    this.snapTimer = 0;
    this.flashAlpha = 0;
  }

  rotate(direction, dt) {
    if (direction === 0) return false;
    this.angle = normalizeAngle(this.angle + direction * this.rotateSpeed * dt);
    return true;
  }

  setAngle(rad) {
    this.angle = normalizeAngle(rad);
  }

  triggerSnap(success) {
    this.snapTimer = this.snapDuration;
    this.lastSnapSuccess = success;
    this.flashAlpha = 1;
  }

  isAlignedWith(targetAngle, toleranceRad) {
    const absDiff = Math.abs(angleDifference(this.angle, targetAngle));
    return {
      aligned: absDiff <= toleranceRad,
      isPerfect: absDiff <= toleranceRad * 0.42,
      absDiff,
    };
  }

  isAngleInsideOpenSlit(incomingAngle, slitHalfWidth = 0.42) {
    return Math.abs(angleDifference(this.angle, incomingAngle)) <= slitHalfWidth;
  }

  update(dt) {
    if (this.snapTimer > 0) {
      this.snapTimer = Math.max(0, this.snapTimer - dt);
    }
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 3.4);
    }
  }

  getCurrentIrisRadius() {
    if (this.snapTimer <= 0) return this.baseInnerRadius;
    const t = 1 - this.snapTimer / this.snapDuration;
    // Closes rapidly in first 40% of snap, reopens smoothly
    const closure = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;
    return this.baseInnerRadius - closure * 62;
  }

  render(ctx, toleranceRad = 0.4, highlightAligned = false) {
    const { x, y, outerRadius, focalRadius } = this;
    const irisRadius = this.getCurrentIrisRadius();

    ctx.save();
    ctx.translate(x, y);

    // Subtle focal capture zone backdrop
    const focalGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, focalRadius);
    focalGrad.addColorStop(0, 'rgba(255, 252, 240, 0.36)');
    focalGrad.addColorStop(0.75, 'rgba(229, 190, 103, 0.14)');
    focalGrad.addColorStop(1, 'rgba(140, 102, 28, 0.04)');
    ctx.fillStyle = focalGrad;
    ctx.beginPath();
    ctx.arc(0, 0, focalRadius, 0, TWO_PI);
    ctx.fill();

    // Dashed focal boundary circle
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = highlightAligned ? '#5c6643' : 'rgba(140, 102, 28, 0.55)';
    ctx.lineWidth = highlightAligned ? 2.5 : 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, focalRadius, 0, TWO_PI);
    ctx.stroke();
    ctx.restore();

    // Rotating shutter blades clipped between inner iris and outer brass ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius - 10, 0, TWO_PI);
    ctx.arc(0, 0, Math.max(18, irisRadius), 0, TWO_PI, true);
    ctx.clip();

    for (let i = 0; i < this.bladeCount; i++) {
      const bladeAngle = this.angle + (i * TWO_PI) / this.bladeCount;
      ctx.save();
      ctx.rotate(bladeAngle);

      // Alternating brass & dark parchment leaf plates
      ctx.fillStyle = i % 2 === 0 ? '#d8ba76' : '#c59c4d';
      ctx.strokeStyle = '#6d4d11';
      ctx.lineWidth = 1.6;

      ctx.beginPath();
      ctx.moveTo(irisRadius - 8, -22);
      ctx.quadraticCurveTo(outerRadius * 0.65, -70, outerRadius, -14);
      ctx.lineTo(outerRadius, 62);
      ctx.quadraticCurveTo(outerRadius * 0.6, 26, irisRadius - 6, 36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Engraved rivet on each blade
      ctx.fillStyle = '#45101c';
      ctx.beginPath();
      ctx.arc(outerRadius - 26, 6, 3.2, 0, TWO_PI);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();

    // Outer engraved brass housing ring
    ctx.strokeStyle = '#8c661c';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius - 4, 0, TWO_PI);
    ctx.stroke();

    ctx.strokeStyle = '#e5be67';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, outerRadius - 4, 0, TWO_PI);
    ctx.stroke();

    // Degree tick marks on outer ring
    ctx.save();
    ctx.rotate(this.angle);
    for (let i = 0; i < 24; i++) {
      const a = (i * TWO_PI) / 24;
      const isMajor = i % 3 === 0;
      const r1 = outerRadius - (isMajor ? 14 : 10);
      const r2 = outerRadius + 2;
      ctx.strokeStyle = isMajor ? '#241914' : 'rgba(36, 25, 20, 0.55)';
      ctx.lineWidth = isMajor ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      ctx.stroke();
    }

    // Alignment tolerance wedge & Primary Sighting Notch at angle 0 (local rotated space)
    ctx.fillStyle = highlightAligned
      ? 'rgba(92, 102, 67, 0.28)'
      : 'rgba(229, 190, 103, 0.24)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(-toleranceRad) * (irisRadius - 4), Math.sin(-toleranceRad) * (irisRadius - 4));
    ctx.arc(0, 0, outerRadius + 6, -toleranceRad, toleranceRad);
    ctx.arc(0, 0, irisRadius - 4, toleranceRad, -toleranceRad, true);
    ctx.closePath();
    ctx.fill();

    // Primary Burgundy & Gold Sighting Arrowhead
    ctx.fillStyle = highlightAligned ? '#5c6643' : '#6b1d2f';
    ctx.strokeStyle = '#fbf6ec';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(outerRadius + 14, 0);
    ctx.lineTo(outerRadius - 14, -12);
    ctx.lineTo(outerRadius - 8, 0);
    ctx.lineTo(outerRadius - 14, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner sighting pip
    ctx.fillStyle = '#e5be67';
    ctx.beginPath();
    ctx.arc(irisRadius + 2, 0, 5, 0, TWO_PI);
    ctx.fill();

    ctx.restore();

    // Snap flash overlay
    if (this.flashAlpha > 0) {
      ctx.globalAlpha = this.flashAlpha * 0.45;
      ctx.fillStyle = this.lastSnapSuccess ? '#fffdf5' : '#8b1e34';
      ctx.beginPath();
      ctx.arc(0, 0, outerRadius, 0, TWO_PI);
      ctx.fill();
    }

    ctx.restore();
  }
}
