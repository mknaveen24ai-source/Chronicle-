/**
 * Procedural manuscript texture & motif generator.
 * Pre-renders fine parchment paper grain, aged edges, and illuminated border
 * filigree onto offscreen canvases so 60fps gameplay remains crisp.
 */

export function createParchmentCache(width, height, variant = 1) {
  if (typeof document === 'undefined') {
    return null;
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Base parchment gradient (warm ivory center -> deeper vellum margins)
  const baseGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.48,
    width * 0.08,
    width * 0.5,
    height * 0.5,
    width * 0.65
  );

  if (variant === 2) {
    baseGrad.addColorStop(0, '#f3e7cf');
    baseGrad.addColorStop(0.58, '#e3cea9');
    baseGrad.addColorStop(1, '#c8ab7e');
  } else {
    baseGrad.addColorStop(0, '#fbf6ec');
    baseGrad.addColorStop(0.62, '#efe1c6');
    baseGrad.addColorStop(1, '#d8c098');
  }
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle deterministic paper fibers & vellum mottling
  let seed = variant === 2 ? 9187 : 4219;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 480; i++) {
    const x = nextRand() * width;
    const y = nextRand() * height;
    const len = 8 + nextRand() * 24;
    const ang = nextRand() * Math.PI * 2;
    ctx.strokeStyle =
      nextRand() > 0.5
        ? 'rgba(138, 102, 54, 0.045)'
        : 'rgba(255, 251, 242, 0.07)';
    ctx.lineWidth = 0.8 + nextRand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  for (let i = 0; i < 55; i++) {
    const x = nextRand() * width;
    const y = nextRand() * height;
    const r = 18 + nextRand() * 58;
    const blot = ctx.createRadialGradient(x, y, 2, x, y, r);
    blot.addColorStop(0, 'rgba(155, 118, 68, 0.045)');
    blot.addColorStop(1, 'rgba(155, 118, 68, 0)');
    ctx.fillStyle = blot;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint scribe ruling lines across the folio
  ctx.strokeStyle = 'rgba(132, 97, 56, 0.09)';
  ctx.lineWidth = 1;
  for (let y = 84; y < height - 64; y += 34) {
    ctx.beginPath();
    ctx.moveTo(46, y);
    ctx.lineTo(width - 46, y);
    ctx.stroke();
  }

  // Double illuminated manuscript border frame
  drawIlluminatedBorder(ctx, width, height, variant);

  return canvas;
}

function drawIlluminatedBorder(ctx, width, height, variant) {
  const outer = 16;
  const inner = 30;
  const accent = variant === 2 ? '#6b1d2f' : '#8c661c';

  ctx.save();
  // Outer gold frame
  ctx.strokeStyle = '#c99a3b';
  ctx.lineWidth = 3;
  ctx.strokeRect(outer, outer, width - outer * 2, height - outer * 2);

  // Inner burgundy/gold hairline
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(inner, inner, width - inner * 2, height - inner * 2);

  // Ornamental foliate corner medallions
  const corners = [
    [outer + 14, outer + 14, 1, 1],
    [width - outer - 14, outer + 14, -1, 1],
    [outer + 14, height - outer - 14, 1, -1],
    [width - outer - 14, height - outer - 14, -1, -1],
  ];

  for (const [cx, cy, sx, sy] of corners) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);

    // Burgundy diamond seal
    ctx.fillStyle = '#6b1d2f';
    ctx.strokeStyle = '#e5be67';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-10, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold leaf scrolls extending along borders
    ctx.strokeStyle = '#c99a3b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.quadraticCurveTo(32, -8, 48, 4);
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-8, 32, 4, 48);
    ctx.stroke();

    // Olive leaf buds
    ctx.fillStyle = '#5c6643';
    ctx.beginPath();
    ctx.ellipse(38, 0, 5, 2.5, 0.3, 0, Math.PI * 2);
    ctx.ellipse(0, 38, 2.5, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  ctx.restore();
}
