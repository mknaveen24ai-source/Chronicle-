/**
 * Particle, shockwave, and floating manuscript callout system.
 */

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.rings = [];
    this.texts = [];
  }

  clear() {
    this.particles.length = 0;
    this.rings.length = 0;
    this.texts.length = 0;
  }

  spawnGoldBurst(x, y, count = 24) {
    const palette = ['#e5be67', '#c99a3b', '#fbf6ec', '#8c661c'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        size: 2.2 + Math.random() * 3.8,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        color: palette[i % palette.length],
        gravity: 38,
        shape: i % 3 === 0 ? 'diamond' : 'circle',
      });
    }
  }

  spawnInkBurst(x, y, count = 18) {
    const palette = ['#241914', '#3d2b22', '#6b1d2f', '#45101c'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const speed = 45 + Math.random() * 145;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        size: 2.5 + Math.random() * 4.5,
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
        color: palette[i % palette.length],
        gravity: 75,
        shape: 'circle',
      });
    }
  }

  spawnShockwave(x, y, maxRadius = 210, color = '#c99a3b', lineWidth = 4) {
    this.rings.push({
      x,
      y,
      radius: 18,
      maxRadius,
      life: 0.52,
      maxLife: 0.52,
      color,
      lineWidth,
    });
  }

  spawnFloatingText(x, y, text, color = '#6b1d2f') {
    this.texts.push({
      x,
      y,
      vy: -42,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(0.2, dt);
      p.vy = p.vy * Math.pow(0.28, dt) + p.gravity * dt;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.rings.splice(i, 1);
        continue;
      }
      const progress = 1 - r.life / r.maxLife;
      r.radius = 18 + (r.maxRadius - 18) * (1 - Math.pow(1 - progress, 2));
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.35, dt);
    }
  }

  render(ctx) {
    ctx.save();

    for (const r of this.rings) {
      const alpha = Math.max(0, r.life / r.maxLife);
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * alpha + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of this.particles) {
      const alpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.6)));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'diamond') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-p.size * 0.7, -p.size * 0.7, p.size * 1.4, p.size * 1.4);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px "Palatino Linotype", Georgia, serif';
    for (const t of this.texts) {
      const alpha = Math.max(0, Math.min(1, t.life / (t.maxLife * 0.55)));
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#fbf6ec';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }

    ctx.restore();
  }
}
