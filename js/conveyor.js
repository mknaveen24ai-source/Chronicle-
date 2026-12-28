/**
 * Adjacent gear-driven conveyor mechanisms.
 * Renders upper and lower illuminated brass-and-vellum conveyor tracks,
 * rotating cogs, directional chevrons, and reversal shockwave animations.
 */

import { TWO_PI } from './aperture.js';

export class ConveyorSystem {
  constructor(stageWidth = 1100, lanes = [276, 404]) {
    this.stageWidth = stageWidth;
    this.lanes = lanes;
    this.direction = 1; // 1 = left-to-right (Forward), -1 = right-to-left (Reversed)
    this.beltOffset = 0;
    this.gearAngle = 0;
    this.reversalFlash = 0;
  }

  reset(lanes = [276, 404]) {
    this.lanes = lanes;
    this.direction = 1;
    this.beltOffset = 0;
    this.gearAngle = 0;
    this.reversalFlash = 0;
  }

  reverse() {
    this.direction *= -1;
    this.reversalFlash = 1;
    return this.direction;
  }

  update(dt, baseSpeed = 95) {
    this.beltOffset = (this.beltOffset + this.direction * baseSpeed * dt) % 48;
    if (this.beltOffset < 0) this.beltOffset += 48;
    this.gearAngle = (this.gearAngle + this.direction * (baseSpeed / 22) * dt) % TWO_PI;
    if (this.reversalFlash > 0) {
      this.reversalFlash = Math.max(0, this.reversalFlash - dt * 1.6);
    }
  }

  render(ctx, activeLanes = this.lanes) {
    const startX = 48;
    const endX = this.stageWidth - 48;

    ctx.save();
    for (const laneY of activeLanes) {
      // Parchment rail backing
      ctx.fillStyle = this.reversalFlash > 0
        ? `rgba(107, 29, 47, ${0.14 + this.reversalFlash * 0.2})`
        : 'rgba(140, 102, 28, 0.14)';
      ctx.fillRect(startX, laneY - 12, endX - startX, 24);

      // Brass upper & lower guide rails
      ctx.strokeStyle = this.reversalFlash > 0 ? '#922841' : '#8c661c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(startX, laneY - 12);
      ctx.lineTo(endX, laneY - 12);
      ctx.moveTo(startX, laneY + 12);
      ctx.lineTo(endX, laneY + 12);
      ctx.stroke();

      // Animated directional chevron ticks along the belt
      ctx.strokeStyle = this.direction > 0 ? '#5c6643' : '#6b1d2f';
      ctx.lineWidth = 2;
      for (let x = startX + 20 + this.beltOffset; x < endX - 18; x += 48) {
        const dir = this.direction;
        ctx.beginPath();
        ctx.moveTo(x - dir * 6, laneY - 5);
        ctx.lineTo(x + dir * 5, laneY);
        ctx.lineTo(x - dir * 6, laneY + 5);
        ctx.stroke();
      }

      // Flanking brass cogwheels at both ends of each track
      this._drawGear(ctx, startX, laneY, 16);
      this._drawGear(ctx, endX, laneY, 16);
    }
    ctx.restore();
  }

  _drawGear(ctx, gx, gy, radius) {
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(this.gearAngle);

    ctx.fillStyle = this.reversalFlash > 0 ? '#922841' : '#c99a3b';
    ctx.strokeStyle = '#3d2b22';
    ctx.lineWidth = 1.5;

    const teeth = 8;
    ctx.beginPath();
    for (let i = 0; i < teeth; i++) {
      const a1 = (i * TWO_PI) / teeth;
      const a2 = a1 + TWO_PI / (teeth * 2.4);
      const rOut = radius + 4;
      const rIn = radius - 2;
      if (i === 0) {
        ctx.moveTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      } else {
        ctx.lineTo(Math.cos(a1) * rIn, Math.sin(a1) * rIn);
      }
      ctx.lineTo(Math.cos(a1) * rOut, Math.sin(a1) * rOut);
      ctx.lineTo(Math.cos(a2) * rOut, Math.sin(a2) * rOut);
      ctx.lineTo(Math.cos(a2) * rIn, Math.sin(a2) * rIn);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner hub
    ctx.fillStyle = '#fbf6ec';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.38, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }
}
