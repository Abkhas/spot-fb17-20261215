// Canvas drawing helpers shared by every painter: primitives with soft light and painted
// shadows, no external images. All coordinates are in the scene's own 478x437 space.

import { rgba, shade, light } from './colour.js';

export function paintPoly(ctx, points, fill, { stroke = null, width = 1 } = {}) {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function paintRect(ctx, x, y, w, h, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
}

export function paintEllipse(ctx, cx, cy, rx, ry, fill, stroke = null, width = 1) {
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
}

export function paintCircle(ctx, cx, cy, r, fill, stroke = null, width = 1) {
  paintEllipse(ctx, cx, cy, r, r, fill, stroke, width);
}

/** A soft light-to-dark vertical wash over a shape's bounding box, clipped to `clip`. */
export function wash(ctx, x, y, w, h, top, bottom) {
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/** A shape's own painted shadow, pooled under it: the object colour darkened and translucent. */
export function softShadow(ctx, cx, cy, rx, ry, color) {
  const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, Math.max(rx, ry));
  g.addColorStop(0, rgba(color, 0.28));
  g.addColorStop(1, rgba(color, 0));
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(1, ry / Math.max(rx, ry));
  ctx.translate(-cx, -cy);
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(rx, ry), 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
}

/** A warm lantern glow: radial, the lantern colour, fading to nothing. */
export function glowOrb(ctx, cx, cy, r, color) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(color, 0.55));
  g.addColorStop(0.5, rgba(color, 0.18));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

/** A string of bunting between two points: alternating pennants, each with its own shade. */
export function bunting(ctx, ax, ay, bx, by, colors, sag = 8) {
  const mx = (ax + bx) / 2;
  const my = (ay + by) / 2 + sag;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(mx, my + sag, bx, by);
  ctx.strokeStyle = '#5b4630';
  ctx.lineWidth = 0.9;
  ctx.stroke();
  const n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 11));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const one = (1 - t) * (1 - t);
    const two = 2 * t * (1 - t);
    const three = t * t;
    const px = one * ax + two * mx + three * bx;
    const py = one * ay + two * (my + sag) + three * by;
    const c = colors[i % colors.length];
    paintPoly(
      ctx,
      [
        { x: px - 3.2, y: py },
        { x: px + 3.2, y: py },
        { x: px, y: py + 6.5 },
      ],
      c,
    );
  }
}

/** A painted window or opening: dark pane with a highlight corner and a warm inner glow. */
export function pane(ctx, x, y, w, h, frame, warm = false) {
  paintRect(ctx, x, y, w, h, frame);
  const inner = warm ? '#ffdf9a' : '#2f5459';
  paintRect(ctx, x + 1.2, y + 1.2, w - 2.4, h - 2.4, inner);
  paintPoly(
    ctx,
    [
      { x: x + 1.2, y: h - 1.2 + y },
      { x: x + w - 1.2, y: h - 1.2 + y },
      { x: x + w - 1.2, y: y + h - 4 },
      { x: x + 1.2, y: y + h - 4 },
    ],
    rgba('#ffffff', 0.16),
  );
  paintRect(ctx, x + w / 2 - 0.6, y + 1.2, 1.2, h - 2.4, frame);
}

/** Re-exported so painters can shade their own faces without another import. */
export { shade, light };
