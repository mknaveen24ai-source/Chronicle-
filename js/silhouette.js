/**
 * Silhouette entities & custom illuminated-manuscript silhouette artwork.
 * Silhouettes ride along the adjacent conveyor tracks across the aperture focal ring.
 */

import { TWO_PI, normalizeAngle } from './aperture.js';

export const SILHOUETTE_KINDS = [
  'crown',
  'owl',
  'stag',
  'chalice',
  'wyvern',
  'astrolabe',
];

export class Silhouette {
  constructor({
    id,
    kind,
    x,
    y,
    lane,
    speed,
    targetAngle,
    radius = 30,
  }) {
    this.id = id;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.lane = lane; // -1 (upper) or 1 (lower) or 0 (center)
    this.speed = speed;
    this.targetAngle = normalizeAngle(targetAngle);
    this.radius = radius;
    this.captured = false;
    this.escaped = false;
    this.inFocalZone = false;
    this.bobPhase = Math.random() * TWO_PI;
  }

  update(dt, conveyorDir, stageWidth, focalCenter, focalRadius) {
    if (this.captured || this.escaped) return;

    this.x += conveyorDir * this.speed * dt;
    this.bobPhase += dt * 3.2;

    const dx = this.x - focalCenter.x;
    const dy = this.y - focalCenter.y;
    const dist = Math.hypot(dx, dy);
    this.inFocalZone = dist <= focalRadius - 12;

    if (conveyorDir > 0 && this.x > stageWidth + 55) {
      this.escaped = true;
    } else if (conveyorDir < 0 && this.x < -55) {
      this.escaped = true;
    }
  }

  render(ctx, isAligned = false) {
    if (this.captured || this.escaped) return;

    const drawY = this.y + Math.sin(this.bobPhase) * 2.5;

    ctx.save();
    ctx.translate(this.x, drawY);

    // Parchment-seal halo around the silhouette
    ctx.fillStyle = this.inFocalZone
      ? isAligned
        ? 'rgba(92, 102, 67, 0.24)'
        : 'rgba(229, 190, 103, 0.28)'
      : 'rgba(251, 246, 236, 0.72)';
    ctx.strokeStyle = this.inFocalZone
      ? isAligned
        ? '#5c6643'
        : '#c99a3b'
      : 'rgba(140, 102, 28, 0.6)';
    ctx.lineWidth = this.inFocalZone ? 2.6 : 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius + 7, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // Orientation Seal Key Pointer (shows the angle the aperture notch must match)
    ctx.save();
    ctx.rotate(this.targetAngle);

    // Subtle target guide tick
    ctx.strokeStyle = isAligned && this.inFocalZone ? '#5c6643' : '#6b1d2f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(this.radius + 2, 0);
    ctx.lineTo(this.radius + 17, 0);
    ctx.stroke();

    // Gold-and-burgundy target pointer tip
    ctx.fillStyle = isAligned && this.inFocalZone ? '#5c6643' : '#6b1d2f';
    ctx.strokeStyle = '#fbf6ec';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(this.radius + 20, 0);
    ctx.lineTo(this.radius + 7, -7);
    ctx.lineTo(this.radius + 9, 0);
    ctx.lineTo(this.radius + 7, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Artwork oriented along targetAngle + PI/2 so the crest aligns visually
    ctx.rotate(Math.PI / 2);
    drawSilhouetteArtwork(ctx, this.kind, this.radius * 0.78);

    ctx.restore();
    ctx.restore();
  }
}

export function drawSilhouetteArtwork(ctx, kind, size) {
  ctx.save();
  ctx.fillStyle = '#241914';
  ctx.strokeStyle = '#c99a3b';
  ctx.lineWidth = 1.3;

  switch (kind) {
    case 'crown': {
      ctx.beginPath();
      ctx.moveTo(-size * 0.72, size * 0.45);
      ctx.lineTo(-size * 0.85, -size * 0.35);
      ctx.lineTo(-size * 0.35, size * 0.05);
      ctx.lineTo(0, -size * 0.72);
      ctx.lineTo(size * 0.35, size * 0.05);
      ctx.lineTo(size * 0.85, -size * 0.35);
      ctx.lineTo(size * 0.72, size * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-size * 0.72, size * 0.48, size * 1.44, size * 0.22);
      break;
    }

    case 'owl': {
      ctx.beginPath();
      ctx.ellipse(0, size * 0.12, size * 0.52, size * 0.65, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      // Ear tufts
      ctx.beginPath();
      ctx.moveTo(-size * 0.44, -size * 0.25);
      ctx.lineTo(-size * 0.6, -size * 0.78);
      ctx.lineTo(-size * 0.14, -size * 0.42);
      ctx.lineTo(size * 0.14, -size * 0.42);
      ctx.lineTo(size * 0.6, -size * 0.78);
      ctx.lineTo(size * 0.44, -size * 0.25);
      ctx.closePath();
      ctx.fill();
      // Eyes
      ctx.fillStyle = '#e5be67';
      ctx.beginPath();
      ctx.arc(-size * 0.2, -size * 0.14, size * 0.12, 0, TWO_PI);
      ctx.arc(size * 0.2, -size * 0.14, size * 0.12, 0, TWO_PI);
      ctx.fill();
      break;
    }

    case 'stag': {
      // Head & neck
      ctx.beginPath();
      ctx.moveTo(-size * 0.25, size * 0.7);
      ctx.lineTo(-size * 0.18, 0);
      ctx.lineTo(-size * 0.38, -size * 0.2);
      ctx.lineTo(0, -size * 0.42);
      ctx.lineTo(size * 0.38, -size * 0.2);
      ctx.lineTo(size * 0.18, 0);
      ctx.lineTo(size * 0.25, size * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Antlers
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-size * 0.16, -size * 0.32);
      ctx.quadraticCurveTo(-size * 0.65, -size * 0.52, -size * 0.62, -size * 0.92);
      ctx.moveTo(-size * 0.42, -size * 0.55);
      ctx.lineTo(-size * 0.22, -size * 0.85);
      ctx.moveTo(size * 0.16, -size * 0.32);
      ctx.quadraticCurveTo(size * 0.65, -size * 0.52, size * 0.62, -size * 0.92);
      ctx.moveTo(size * 0.42, -size * 0.55);
      ctx.lineTo(size * 0.22, -size * 0.85);
      ctx.stroke();
      break;
    }

    case 'chalice': {
      ctx.beginPath();
      ctx.moveTo(-size * 0.65, -size * 0.68);
      ctx.quadraticCurveTo(-size * 0.55, size * 0.1, 0, size * 0.18);
      ctx.quadraticCurveTo(size * 0.55, size * 0.1, size * 0.65, -size * 0.68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Stem & base
      ctx.fillRect(-size * 0.14, size * 0.15, size * 0.28, size * 0.44);
      ctx.beginPath();
      ctx.moveTo(-size * 0.55, size * 0.72);
      ctx.lineTo(size * 0.55, size * 0.72);
      ctx.lineTo(size * 0.3, size * 0.54);
      ctx.lineTo(-size * 0.3, size * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'wyvern': {
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.82);
      ctx.lineTo(size * 0.26, -size * 0.34);
      ctx.lineTo(size * 0.88, -size * 0.48);
      ctx.lineTo(size * 0.56, size * 0.15);
      ctx.lineTo(size * 0.16, size * 0.04);
      ctx.lineTo(size * 0.3, size * 0.72);
      ctx.lineTo(0, size * 0.44);
      ctx.lineTo(-size * 0.3, size * 0.72);
      ctx.lineTo(-size * 0.16, size * 0.04);
      ctx.lineTo(-size * 0.56, size * 0.15);
      ctx.lineTo(-size * 0.88, -size * 0.48);
      ctx.lineTo(-size * 0.26, -size * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'astrolabe':
    default: {
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#241914';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.65, 0, TWO_PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -size * 0.18, size * 0.34, 0, TWO_PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.9);
      ctx.lineTo(0, size * 0.85);
      ctx.moveTo(-size * 0.75, 0);
      ctx.lineTo(size * 0.75, 0);
      ctx.stroke();
      ctx.fillStyle = '#c99a3b';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.16, 0, TWO_PI);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
