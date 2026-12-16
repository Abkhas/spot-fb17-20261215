// The twin painted panels: 503x464 each, a 12 px frame whose colour shifts per set, an 8 px
// gutter, 478x437 scene interiors, and label tabs straddling the top border. Rings, the hint
// ellipse, the lens, the +pop pill and the red X are drawn over the interiors.

import { BOARD, PANEL, SCENE, PALETTE, FONT, SCORE } from '../config.js';
import { paintScene } from '../scenery.js';
import { shade, light, rgba } from '../colour.js';

export function panelOrigin(side) {
  const total = PANEL.w * 2 + PANEL.gutter;
  const startX = Math.round((BOARD.w - total) / 2);
  const top = 58;
  return { x: startX + (side === 'right' ? PANEL.w + PANEL.gutter : 0), y: top };
}

export function interiorOrigin(side) {
  const o = panelOrigin(side);
  return { x: o.x + PANEL.frame, y: o.y + PANEL.frame };
}

/** Scene coordinates from a board point, or null when the point is not in a panel interior. */
export function toScene(side, bx, by) {
  const i = interiorOrigin(side);
  const x = bx - i.x;
  const y = by - i.y;
  if (x < 0 || y < 0 || x > SCENE.w || y > SCENE.h) return null;
  return { x, y };
}

function drawTab(ctx, o, text, align) {
  ctx.font = `600 11px ${FONT.display}`;
  const w = ctx.measureText(text).width + 20;
  const x = align === 'left' ? o.x + PANEL.frame + 6 : o.x + PANEL.w - PANEL.frame - 6 - w;
  const y = o.y - 9;
  ctx.fillStyle = PALETTE.crest;
  roundRect(ctx, x, y, w, PANEL.labelH, 4);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.ink, 0.35);
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 10, y + PANEL.labelH / 2 + 0.5);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPanel(ctx, s, side, offX, offY, view) {
  const o = panelOrigin(side);
  const theme = s.scene.theme;
  const frame = theme.palette.accent;
  // drop shadow on the page
  ctx.save();
  ctx.shadowColor = PALETTE.panelShadow;
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = frame;
  roundRect(ctx, o.x, o.y, PANEL.w, PANEL.h, 7);
  ctx.fill();
  ctx.restore();
  // frame: outer accent, inner light edge
  ctx.fillStyle = frame;
  roundRect(ctx, o.x, o.y, PANEL.w, PANEL.h, 7);
  ctx.fill();
  ctx.strokeStyle = light(frame, 0.35);
  ctx.lineWidth = 2;
  roundRect(ctx, o.x + 2, o.y + 2, PANEL.w - 4, PANEL.h - 4, 6);
  ctx.stroke();
  // interior
  const i = interiorOrigin(side);
  ctx.save();
  ctx.beginPath();
  ctx.rect(i.x, i.y, SCENE.w, SCENE.h);
  ctx.clip();
  ctx.translate(i.x - offX, i.y - offY);
  paintScene(ctx, s.scene, side === 'right' ? 'right' : 'left');
  ctx.restore();
  // inner bevel line around the interior
  ctx.strokeStyle = rgba(shade(frame, 0.4), 0.8);
  ctx.lineWidth = 1;
  ctx.strokeRect(i.x - 0.5, i.y - 0.5, SCENE.w + 1, SCENE.h + 1);
  drawTab(ctx, o, side === 'left' ? 'ORIGINAL' : 'COPY', side === 'left' ? 'left' : 'right');
  return { o, i };
}

export function drawPanels(ctx, s, ui) {
  const lens = s.clock < s.lensUntil;
  const zoom = lens ? 1.5 : 1;
  const offX = lens ? (SCENE.w / 2) * (zoom - 1) : 0;
  const offY = lens ? (SCENE.h / 2) * (zoom - 1) : 0;
  for (const side of ['left', 'right']) {
    if (lens) {
      // magnified view: clip to the interior, scale about its centre
      const o = panelOrigin(side);
      const i = interiorOrigin(side);
      ctx.save();
      ctx.fillStyle = s.scene.theme.palette.accent;
      ctx.fillRect(o.x, o.y, PANEL.w, PANEL.h);
      ctx.beginPath();
      ctx.rect(i.x, i.y, SCENE.w, SCENE.h);
      ctx.clip();
      ctx.translate(i.x, i.y);
      ctx.scale(zoom, zoom);
      ctx.translate(-SCENE.w / 2 + SCENE.w / 2 / zoom - 0, -SCENE.h / 2 + SCENE.h / 2 / zoom);
      paintScene(ctx, s.scene, side === 'right' ? 'right' : 'left');
      ctx.restore();
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 3;
      ctx.strokeRect(i.x - 1, i.y - 1, SCENE.w + 2, SCENE.h + 2);
      drawTab(ctx, o, side === 'left' ? 'ORIGINAL · LENS' : 'COPY · LENS', side === 'left' ? 'left' : 'right');
      // rings still drawn in scene coordinates, transformed the same way
      drawMarks(ctx, s, side, i, (x, y) => ({ x: i.x + (x - (SCENE.w / 2 - SCENE.w / 2 / zoom)) * zoom - 0, y: i.y + (y - (SCENE.h / 2 - SCENE.h / 2 / zoom)) * zoom }));
      continue;
    }
    const { i } = drawPanel(ctx, s, side, offX, offY, ui);
    drawMarks(ctx, s, side, i, (x, y) => ({ x: i.x + x, y: i.y + y }));
  }
}

function drawMarks(ctx, s, side, i, project) {
  const rivalFound = new Set();
  // the rival's claims are the last found ones it made: mark them in its own colour
  const rivalIds = s.scene.diffs.filter((d) => s.found.includes(d.id)).slice(-s.rival);
  for (const d of rivalIds) rivalFound.add(d.id);
  for (const id of s.found) {
    const d = s.scene.diffs.find((q) => q.id === id);
    const p = s.scene.props.find((q) => q.id === d.propId);
    const c = project(p.x, p.y);
    const r = Math.max(19, Math.min(25, d.ringR));
    ctx.beginPath();
    ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
    ctx.strokeStyle = rivalFound.has(id) ? '#c53d7a' : PALETTE.gold;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(c.x, c.y, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = rivalFound.has(id) ? '#c53d7a' : PALETTE.goldDeep;
    ctx.fill();
  }
  if (s.hint && side === 'left') {
    const c = project(s.hint.x, s.hint.y);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 24, 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#3b6fd4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (s.hint && side === 'right') {
    const c = project(s.hint.x, s.hint.y);
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 24, 14, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#3b6fd4';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  if (s.wrongAt && side === 'left') {
    const c = project(s.wrongAt.x, s.wrongAt.y);
    ctx.strokeStyle = PALETTE.red;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(c.x - 7, c.y - 7);
    ctx.lineTo(c.x + 7, c.y + 7);
    ctx.moveTo(c.x + 7, c.y - 7);
    ctx.lineTo(c.x - 7, c.y + 7);
    ctx.stroke();
    ctx.fillStyle = PALETTE.red;
    ctx.font = `700 11px ${FONT.mono}`;
    ctx.fillText(`-${SCORE.missPenaltySec}s`, c.x + 10, c.y + 4);
  }
  if (s.popAt && side === 'left') {
    const c = project(s.popAt.x, s.popAt.y);
    const pillW = 72;
    const pillH = 34;
    const px = Math.max(4, Math.min(SCENE.w - pillW - 4, c.x - pillW / 2));
    const py = Math.max(4, c.y - 46);
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, px, py, pillW, pillH, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = `700 15px ${FONT.display}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.popAt.text, px + pillW / 2, py + pillH / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
}
