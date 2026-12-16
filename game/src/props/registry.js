// The painter registry: one painter per prop kind, each drawing in the scene's 478x437 space
// at a ground point from the isometric projection. A scene is a list of props; the renderer
// sorts them by depth and calls these. Every painter is pure: same rng seed, same pixels.

import { iso, HALF_W, HALF_H } from '../iso.js';
import { paintPoly, paintRect, paintEllipse, paintCircle, wash, softShadow, glowOrb, bunting, pane } from '../paint.js';
import { shade, light, rgba } from '../colour.js';

const CREAM = '#f3e5c3';
const STONE = '#e8dcc0';
const STONE_DARK = '#c9b994';
const ROOF_RED = '#c0503c';
const ROOF_TEAL = '#2e7f80';
const WOOD = '#9a6b43';
const WOOD_DARK = '#6e4a2d';
const GOLD = '#e8b23f';
const LANTERN_RED = '#d94f3d';
const LANTERN_CREAM = '#f6e3a6';

// ---- ground and water --------------------------------------------------------------------

function groundTile(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? CREAM;
  paintPoly(
    ctx,
    [
      { x: c.x, y: c.y - HALF_H },
      { x: c.x + HALF_W, y: c.y },
      { x: c.x, y: c.y + HALF_H },
      { x: c.x - HALF_W, y: c.y },
    ],
    (gx + gy) % 2 === 0 ? col : shade(col, 0.06),
  );
}

function waterTile(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? '#2f8a8c';
  paintPoly(
    ctx,
    [
      { x: c.x, y: c.y - HALF_H },
      { x: c.x + HALF_W, y: c.y },
      { x: c.x, y: c.y + HALF_H },
      { x: c.x - HALF_W, y: c.y },
    ],
    (gx + gy) % 3 === 0 ? shade(col, 0.12) : col,
  );
}

// ---- water furniture ---------------------------------------------------------------------

function quay(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 8;
  const top = p.color ?? STONE;
  paintPoly(ctx, [
    { x: c.x - HALF_W, y: c.y },
    { x: c.x, y: c.y + HALF_H },
    { x: c.x, y: c.y + HALF_H - h },
    { x: c.x - HALF_W, y: c.y - h },
  ], shade(top, 0.22));
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H },
    { x: c.x + HALF_W, y: c.y },
    { x: c.x + HALF_W, y: c.y - h },
    { x: c.x, y: c.y + HALF_H - h },
  ], shade(top, 0.34));
  paintPoly(ctx, [
    { x: c.x, y: c.y - HALF_H },
    { x: c.x + HALF_W, y: c.y },
    { x: c.x + HALF_W, y: c.y - h },
    { x: c.x, y: c.y - HALF_H - h },
  ], top);
  paintPoly(ctx, [
    { x: c.x - HALF_W, y: c.y - h },
    { x: c.x, y: c.y - HALF_H - h },
    { x: c.x + HALF_W, y: c.y - h },
    { x: c.x, y: c.y + HALF_H - h },
  ], light(top, 0.18));
}

// ---- buildings ---------------------------------------------------------------------------

function house(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = (p.w ?? 1.6) * HALF_W;
  const hh = p.h ?? 34;
  const wall = p.color ?? CREAM;
  const roof = p.roof ?? ROOF_RED;
  softShadow(ctx, c.x, c.y + 2, w * 0.9, HALF_H * 1.4, '#274a4a');
  // left wall
  paintPoly(ctx, [
    { x: c.x - w, y: c.y },
    { x: c.x, y: c.y + HALF_H },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x - w, y: c.y - hh },
  ], shade(wall, 0.24));
  // right wall
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H },
    { x: c.x + w, y: c.y },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
  ], shade(wall, 0.38));
  // front gable
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y - HALF_H - hh },
  ], wall);
  // roof, two slopes
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x, y: c.y - HALF_H - hh - 14 },
    { x: c.x - w, y: c.y - hh - 14 },
  ], shade(roof, 0.3));
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x + w, y: c.y - hh },
    { x: c.x + w, y: c.y - hh - 14 },
    { x: c.x, y: c.y - HALF_H - hh - 14 },
  ], roof);
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh - 14 },
    { x: c.x, y: c.y - HALF_H - hh - 14 },
    { x: c.x + w, y: c.y - hh - 14 },
    { x: c.x, y: c.y + HALF_H - hh - 14 },
  ], light(roof, 0.16));
  // door and windows on the right face
  pane(ctx, c.x + w * 0.35, c.y + HALF_H * 0.35 - hh * 0.55, w * 0.3, hh * 0.42, WOOD_DARK, p.warm);
  const winY = c.y + HALF_H - hh * 0.62;
  pane(ctx, c.x + 2, winY, w * 0.38, hh * 0.22, WOOD_DARK, p.warm);
  pane(ctx, c.x - w * 0.7, c.y + HALF_H * 0.5 - hh * 0.62, w * 0.34, hh * 0.22, WOOD_DARK, p.warm);
}

function tower(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = (p.w ?? 1) * HALF_W;
  const hh = p.h ?? 62;
  const col = p.color ?? STONE;
  softShadow(ctx, c.x, c.y + 2, w, HALF_H * 1.3, '#274a4a');
  paintPoly(ctx, [
    { x: c.x - w, y: c.y },
    { x: c.x, y: c.y + HALF_H },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x - w, y: c.y - hh },
  ], shade(col, 0.2));
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H },
    { x: c.x + w, y: c.y },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
  ], shade(col, 0.34));
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y - HALF_H - hh },
  ], col);
  // conical cap
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x, y: c.y - hh - 26 },
  ], shade(p.roof ?? ROOF_TEAL, 0.3));
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y - hh - 26 },
  ], p.roof ?? ROOF_TEAL);
  paintCircle(ctx, c.x, c.y - hh - 28, 2.2, GOLD);
  pane(ctx, c.x + w * 0.35, c.y + HALF_H * 0.4 - hh * 0.8, w * 0.3, hh * 0.2, WOOD_DARK, true);
}

function bridge(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = (p.w ?? 2.2) * HALF_W;
  const lift = p.lift ?? 26;
  const col = p.color ?? STONE;
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - lift * 0.2 },
    { x: c.x, y: c.y + HALF_H - lift * 0.2 },
    { x: c.x + w, y: c.y - lift * 0.2 },
    { x: c.x, y: c.y - HALF_H - lift * 0.2 },
  ], shade(col, 0.3));
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - lift * 0.2 - 10 },
    { x: c.x, y: c.y + HALF_H - lift * 0.2 - 10 },
    { x: c.x + w, y: c.y - lift * 0.2 - 10 },
    { x: c.x, y: c.y - HALF_H - lift * 0.2 - 10 },
  ], light(col, 0.22));
  // arch shadow
  paintEllipse(ctx, c.x - w * 0.45, c.y + HALF_H * 0.3, w * 0.28, HALF_H * 0.5, shade(col, 0.5));
  // rail posts + bunting
  for (let i = -2; i <= 2; i++) {
    const px = c.x + i * w * 0.4;
    const py = c.y + Math.abs(i) * -HALF_H * 0.35 - lift * 0.2 - 18;
    paintRect(ctx, px - 0.9, py - 4, 1.8, 8, WOOD_DARK);
  }
  bunting(ctx, c.x - w * 0.85, c.y - lift * 0.2 - 22, c.x + w * 0.85, c.y - lift * 0.2 - 22, p.flags ?? [LANTERN_RED, GOLD, ROOF_TEAL, CREAM], 6);
}

function barge(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const len = (p.len ?? 1.8) * HALF_W;
  const col = p.color ?? '#b23a30';
  const hull = [
    { x: c.x - len, y: c.y },
    { x: c.x, y: c.y + HALF_H * 0.9 },
    { x: c.x + len, y: c.y },
    { x: c.x, y: c.y - HALF_H * 0.9 },
  ];
  softShadow(ctx, c.x, c.y + 3, len, HALF_H * 0.8, '#123f44');
  paintPoly(ctx, hull, shade(col, 0.2));
  paintPoly(ctx, [
    { x: c.x - len * 0.9, y: c.y - 1 },
    { x: c.x, y: c.y + HALF_H * 0.7 },
    { x: c.x + len * 0.9, y: c.y - 1 },
    { x: c.x, y: c.y - HALF_H * 0.9 - 6 },
  ], shade(col, 0.38));
  paintPoly(ctx, [
    { x: c.x - len * 0.75, y: c.y - 3 },
    { x: c.x, y: c.y - HALF_H * 0.85 - 6 },
    { x: c.x + len * 0.75, y: c.y - 3 },
    { x: c.x, y: c.y + HALF_H * 0.6 },
  ], col);
  paintRect(ctx, c.x - len * 0.5, c.y - 8, len, 3.4, GOLD);
  if (p.canopy) {
    paintPoly(ctx, [
      { x: c.x - len * 0.4, y: c.y - 10 },
      { x: c.x, y: c.y - 10 + HALF_H * 0.3 },
      { x: c.x + len * 0.4, y: c.y - 10 },
      { x: c.x, y: c.y - 10 - HALF_H * 0.3 },
    ], CREAM);
    paintRect(ctx, c.x - 0.8, c.y - 18, 1.6, 8, WOOD_DARK);
  }
  if (p.lantern) {
    glowOrb(ctx, c.x, c.y - 16, 14, LANTERN_CREAM);
    paintCircle(ctx, c.x, c.y - 16, 3.2, LANTERN_RED);
  }
}

function lanternPole(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 30;
  paintRect(ctx, c.x - 0.9, c.y - h, 1.8, h, WOOD_DARK);
  paintRect(ctx, c.x - 4, c.y - h, 8, 1.6, WOOD);
  const col = p.color ?? LANTERN_RED;
  glowOrb(ctx, c.x, c.y - h + 5, 12, col);
  paintEllipse(ctx, c.x, c.y - h + 5, 3.2, 4.2, col, GOLD, 0.8);
  paintRect(ctx, c.x - 1, c.y - h + 9, 2, 3, GOLD);
}

function stall(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = (p.w ?? 1.2) * HALF_W;
  const col = p.color ?? '#d8604a';
  paintRect(ctx, c.x - w * 0.5, c.y - 12, w, 12, WOOD);
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - 12 },
    { x: c.x - w * 0.1, y: c.y - 12 + HALF_H * 0.6 },
    { x: c.x + w * 0.9, y: c.y - 12 },
    { x: c.x, y: c.y - 12 - HALF_H * 0.6 },
  ], col);
  for (let i = 0; i < 3; i++) {
    paintCircle(ctx, c.x - w * 0.4 + i * w * 0.4, c.y - 16, 2.4, i % 2 ? GOLD : '#f4efe0');
  }
  paintRect(ctx, c.x - 0.8, c.y - 22, 1.6, 10, WOOD_DARK);
}

function tree(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 26;
  const col = p.color ?? '#3f8a63';
  paintRect(ctx, c.x - 1.4, c.y - h * 0.4, 2.8, h * 0.4, WOOD_DARK);
  paintCircle(ctx, c.x, c.y - h * 0.55, h * 0.3, shade(col, 0.18));
  paintCircle(ctx, c.x - h * 0.16, c.y - h * 0.7, h * 0.24, col);
  paintCircle(ctx, c.x + h * 0.14, c.y - h * 0.5, h * 0.2, light(col, 0.15));
  paintCircle(ctx, c.x + h * 0.1, c.y - h * 0.78, h * 0.16, light(col, 0.28));
}

function flowers(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? '#e06a86';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const dx = Math.cos(a) * 5;
    const dy = Math.sin(a) * 2.6;
    paintCircle(ctx, c.x + dx, c.y + dy - 2, 2.2, i % 2 ? col : GOLD);
  }
  paintCircle(ctx, c.x, c.y - 3, 1.6, '#4c7a3a');
}

function fountain(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  paintEllipse(ctx, c.x, c.y, HALF_W * 0.9, HALF_H * 0.9, shade(STONE, 0.18), STONE_DARK, 1);
  paintEllipse(ctx, c.x, c.y - 2, HALF_W * 0.6, HALF_H * 0.6, '#4f9ea6');
  paintEllipse(ctx, c.x, c.y - 3, HALF_W * 0.3, HALF_H * 0.3, light('#4f9ea6', 0.3));
  paintRect(ctx, c.x - 1, c.y - 16, 2, 14, STONE_DARK);
  paintCircle(ctx, c.x, c.y - 17, 2, '#bfe6e2');
}

function lampPost(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 34;
  paintRect(ctx, c.x - 0.8, c.y - h, 1.6, h, '#33484c');
  paintRect(ctx, c.x - 3, c.y - h, 6, 1.2, '#33484c');
  const col = p.color ?? '#ffd98a';
  glowOrb(ctx, c.x, c.y - h + 4, 10, col);
  paintCircle(ctx, c.x, c.y - h + 4, 2.2, col);
}

function mill(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = HALF_W * 1.2;
  const hh = 40;
  paintPoly(ctx, [
    { x: c.x - w, y: c.y },
    { x: c.x, y: c.y + HALF_H },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x - w, y: c.y - hh },
  ], shade(STONE, 0.22));
  paintPoly(ctx, [
    { x: c.x, y: c.y + HALF_H },
    { x: c.x + w, y: c.y },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
  ], shade(STONE, 0.36));
  paintPoly(ctx, [
    { x: c.x - w, y: c.y - hh },
    { x: c.x, y: c.y + HALF_H - hh },
    { x: c.x + w, y: c.y - hh },
    { x: c.x, y: c.y - HALF_H - hh },
  ], ROOF_RED);
  paintCircle(ctx, c.x, c.y + HALF_H - hh * 0.6, 9, WOOD_DARK, WOOD, 1.4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    paintPoly(ctx, [
      { x: c.x, y: c.y + HALF_H - hh * 0.6 },
      { x: c.x + Math.cos(a) * 18, y: c.y + HALF_H - hh * 0.6 + Math.sin(a) * 18 },
      { x: c.x + Math.cos(a + 0.5) * 18, y: c.y + HALF_H - hh * 0.6 + Math.sin(a + 0.5) * 18 },
    ], i % 2 ? '#e9dcc0' : '#d8c8a4');
  }
  paintCircle(ctx, c.x, c.y + HALF_H - hh * 0.6, 2, GOLD);
}

function puppetBoat(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const len = HALF_W * 1.6;
  paintPoly(ctx, [
    { x: c.x - len, y: c.y },
    { x: c.x, y: c.y + HALF_H * 0.8 },
    { x: c.x + len, y: c.y },
    { x: c.x, y: c.y - HALF_H * 0.8 },
  ], shade('#7a3f5c', 0.2));
  paintPoly(ctx, [
    { x: c.x - len * 0.7, y: c.y - 2 },
    { x: c.x, y: c.y - HALF_H * 0.8 - 4 },
    { x: c.x + len * 0.7, y: c.y - 2 },
    { x: c.x, y: c.y + HALF_H * 0.6 },
  ], '#8e4a6a');
  // little stage with a puppet
  paintRect(ctx, c.x - 12, c.y - 20, 24, 12, '#f2e0bc');
  paintPoly(ctx, [
    { x: c.x - 14, y: c.y - 20 },
    { x: c.x + 14, y: c.y - 20 },
    { x: c.x + 10, y: c.y - 26 },
    { x: c.x - 10, y: c.y - 26 },
  ], ROOF_TEAL);
  paintCircle(ctx, c.x + (p.puppet ?? 0), c.y - 16, 2.5, '#f0c78f');
  paintRect(ctx, c.x + (p.puppet ?? 0) - 1.5, c.y - 14, 3, 5, LANTERN_RED);
  glowOrb(ctx, c.x, c.y - 14, 16, '#ffd98a');
}

function gondola(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const len = HALF_W * 1.5;
  const col = p.color ?? '#1d6b6d';
  paintPoly(ctx, [
    { x: c.x - len, y: c.y - 2 },
    { x: c.x - len * 0.6, y: c.y + HALF_H * 0.5 },
    { x: c.x + len * 0.7, y: c.y + HALF_H * 0.35 },
    { x: c.x + len, y: c.y - 6 },
    { x: c.x + len * 0.5, y: c.y + 2 },
  ], col);
  paintPoly(ctx, [
    { x: c.x - len * 0.8, y: c.y - 2 },
    { x: c.x + len * 0.6, y: c.y - 4 },
    { x: c.x + len * 0.5, y: c.y + 1 },
    { x: c.x - len * 0.7, y: c.y + 3 },
  ], GOLD);
  paintRect(ctx, c.x - 2, c.y - 14, 1.6, 13, WOOD_DARK);
  paintCircle(ctx, c.x - 1, c.y - 15, 2.4, '#f0c78f');
  paintPoly(ctx, [
    { x: c.x - 3, y: c.y - 13 },
    { x: c.x + 1, y: c.y - 13 },
    { x: c.x - 1, y: c.y - 6 },
  ], '#c53d32');
}

function buntingPost(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 30;
  paintRect(ctx, c.x - 0.9, c.y - h, 1.8, h, WOOD_DARK);
  bunting(ctx, c.x, c.y - h, c.x + (p.span ?? 40), c.y - h + (p.drop ?? 6), p.flags ?? [LANTERN_RED, GOLD, ROOF_TEAL, CREAM], 5);
}

function puppetStage(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const w = HALF_W * 1.8;
  paintRect(ctx, c.x - w / 2, c.y - 34, w, 34, '#8e4a6a');
  paintPoly(ctx, [
    { x: c.x - w / 2 - 4, y: c.y - 34 },
    { x: c.x + w / 2 + 4, y: c.y - 34 },
    { x: c.x + w / 2 - 2, y: c.y - 44 },
    { x: c.x - w / 2 + 2, y: c.y - 44 },
  ], ROOF_TEAL);
  paintRect(ctx, c.x - w / 2 + 4, c.y - 30, w - 8, 20, '#f2e0bc');
  paintCircle(ctx, c.x - 4, c.y - 22, 3, '#f0c78f');
  paintRect(ctx, c.x - 5.5, c.y - 19, 3, 7, LANTERN_RED);
  paintCircle(ctx, c.x + 6, c.y - 21, 3, '#f0c78f');
  paintRect(ctx, c.x + 4.5, c.y - 18, 3, 6, GOLD);
  glowOrb(ctx, c.x, c.y - 22, 22, '#ffd98a');
}

function fireworks(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? LANTERN_RED;
  glowOrb(ctx, c.x, c.y - 40, 20, col);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 12 + (i % 3) * 4;
    paintCircle(ctx, c.x + Math.cos(a) * r, c.y - 40 + Math.sin(a) * r, 1.5, i % 2 ? GOLD : col);
  }
  paintCircle(ctx, c.x, c.y - 40, 1.4, '#fff3c8');
}

function fishCrate(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  paintPoly(ctx, [
    { x: c.x - 8, y: c.y },
    { x: c.x, y: c.y + 4 },
    { x: c.x + 8, y: c.y },
    { x: c.x, y: c.y - 4 },
  ], WOOD);
  paintRect(ctx, c.x - 8, c.y - 5, 16, 5, shade(WOOD, 0.2));
  for (let i = 0; i < 3; i++) {
    paintEllipse(ctx, c.x - 4 + i * 4, c.y - 6, 3.2, 1.6, i % 2 ? '#9fb5c8' : '#d98a7a');
  }
}

function mooringPost(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 14;
  paintRect(ctx, c.x - 2, c.y - h, 4, h, WOOD_DARK);
  paintEllipse(ctx, c.x, c.y - h, 3.2, 1.6, WOOD);
  paintEllipse(ctx, c.x, c.y, 5, 2.2, rgba('#123f44', 0.35));
  paintRect(ctx, c.x - 3, c.y - h + 4, 6, 1.6, '#d8c8a4');
}

function lanternFloat(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? LANTERN_RED;
  glowOrb(ctx, c.x, c.y - 2, 12, col);
  paintPoly(ctx, [
    { x: c.x - 4, y: c.y - 2 },
    { x: c.x + 4, y: c.y - 2 },
    { x: c.x + 3, y: c.y + 3 },
    { x: c.x - 3, y: c.y + 3 },
  ], col);
  paintRect(ctx, c.x - 2, c.y - 6, 4, 4, LANTERN_CREAM);
  paintEllipse(ctx, c.x, c.y + 3, 5, 1.6, rgba(col, 0.5));
}

function duck(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? '#5f7a4a';
  paintEllipse(ctx, c.x, c.y + 1, 6, 2, rgba('#123f44', 0.3));
  paintEllipse(ctx, c.x, c.y - 2, 5, 2.6, col);
  paintCircle(ctx, c.x + 4, c.y - 5, 2, col);
  paintPoly(ctx, [
    { x: c.x + 6, y: c.y - 5 },
    { x: c.x + 8.4, y: c.y - 4.4 },
    { x: c.x + 6, y: c.y - 3.8 },
  ], '#e8a23f');
  paintEllipse(ctx, c.x - 1, c.y - 1, 2.4, 1.2, light(col, 0.25));
}

function barrel(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 10;
  paintRect(ctx, c.x - 4, c.y - h, 8, h, shade(WOOD, 0.15));
  paintEllipse(ctx, c.x, c.y - h, 4, 1.8, WOOD);
  paintRect(ctx, c.x - 4, c.y - h * 0.7, 8, 1.4, '#5b4630');
  paintRect(ctx, c.x - 4, c.y - h * 0.3, 8, 1.4, '#5b4630');
  paintEllipse(ctx, c.x, c.y, 5, 2, rgba('#123f44', 0.3));
}

function signboard(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 16;
  paintRect(ctx, c.x - 1, c.y - h, 2, h, WOOD_DARK);
  paintRect(ctx, c.x - 7, c.y - h - 6, 14, 8, '#f2e0bc');
  paintRect(ctx, c.x - 6, c.y - h - 5, 12, 1.4, p.color ?? '#2e7f80');
  paintRect(ctx, c.x - 6, c.y - h - 2.6, 8, 1.2, '#8e7a5a');
  paintRect(ctx, c.x - 6, c.y - h - 0.8, 10, 1, '#8e7a5a');
}

function bench(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  paintRect(ctx, c.x - 9, c.y - 6, 18, 3, WOOD);
  paintRect(ctx, c.x - 9, c.y - 11, 18, 3, shade(WOOD, 0.12));
  paintRect(ctx, c.x - 8, c.y - 4, 2, 4, WOOD_DARK);
  paintRect(ctx, c.x + 6, c.y - 4, 2, 4, WOOD_DARK);
  paintEllipse(ctx, c.x, c.y + 1, 10, 2.2, rgba('#123f44', 0.25));
}

function crateStack(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 7;
  for (let i = 0; i < 2; i++) {
    paintRect(ctx, c.x - 6 + i * 2, c.y - h * (i + 1), 12, h, i % 2 ? '#c9a06a' : WOOD);
    paintRect(ctx, c.x - 6 + i * 2, c.y - h * (i + 1) + 2, 12, 1.2, shade(WOOD, 0.3));
  }
  paintEllipse(ctx, c.x, c.y, 8, 2.4, rgba('#123f44', 0.25));
}

function flagPole(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 34;
  paintRect(ctx, c.x - 0.8, c.y - h, 1.6, h, '#8e7a5a');
  paintPoly(ctx, [
    { x: c.x, y: c.y - h },
    { x: c.x + 12, y: c.y - h + 4 },
    { x: c.x, y: c.y - h + 8 },
  ], p.color ?? '#d94f3d');
  paintCircle(ctx, c.x, c.y - h - 1, 1.4, GOLD);
}

function ropeCoil(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  paintEllipse(ctx, c.x, c.y, 6, 2.6, '#c9a06a');
  paintEllipse(ctx, c.x, c.y - 1.2, 4, 1.8, '#a8824e');
  paintEllipse(ctx, c.x, c.y - 1.2, 1.6, 0.7, '#8a6a3a');
}

function shrub(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? '#4f8a5e';
  paintPoly(ctx, [
    { x: c.x - 4, y: c.y },
    { x: c.x + 4, y: c.y },
    { x: c.x + 3, y: c.y - 6 },
    { x: c.x - 3, y: c.y - 6 },
  ], '#b46a4a');
  paintCircle(ctx, c.x, c.y - 9, 5, shade(col, 0.2));
  paintCircle(ctx, c.x - 2, c.y - 11, 3.4, col);
  paintCircle(ctx, c.x + 2.4, c.y - 12, 2.6, light(col, 0.2));
}

function koi(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const col = p.color ?? '#f08a3c';
  paintEllipse(ctx, c.x, c.y, 5, 2, shade(col, 0.15));
  paintPoly(ctx, [
    { x: c.x + 4, y: c.y },
    { x: c.x + 7, y: c.y - 2.4 },
    { x: c.x + 7, y: c.y + 2.4 },
  ], col);
  paintCircle(ctx, c.x - 3.4, c.y - 0.6, 1, '#f7f0dc');
}

function umbrella(ctx, p, gx, gy) {
  const c = iso(gx, gy);
  const h = p.h ?? 20;
  const col = p.color ?? '#d8604a';
  paintRect(ctx, c.x - 0.8, c.y - h, 1.6, h, '#5b4630');
  paintEllipse(ctx, c.x, c.y - h, 12, 5, col);
  paintEllipse(ctx, c.x, c.y - h - 1.5, 9, 3.4, light(col, 0.2));
  for (let i = -1; i <= 1; i++) paintRect(ctx, c.x + i * 5 - 0.3, c.y - h + 1, 0.6, 3.4, shade(col, 0.3));
}

const PAINTERS = {
  mooringPost,
  lanternFloat,
  duck,
  barrel,
  signboard,
  bench,
  crateStack,
  flagPole,
  ropeCoil,
  shrub,
  koi,
  umbrella,
  groundTile,
  waterTile,
  quay,
  house,
  tower,
  bridge,
  barge,
  lanternPole,
  stall,
  tree,
  flowers,
  fountain,
  lampPost,
  mill,
  puppetBoat,
  gondola,
  buntingPost,
  puppetStage,
  fireworks,
  fishCrate,
};

/** Draw one prop. Called by the scene renderer with a depth-sorted list. */
export function paintProp(ctx, prop) {
  const fn = PAINTERS[prop.kind];
  if (!fn) return;
  ctx.save();
  fn(ctx, prop, prop.gx, prop.gy);
  ctx.restore();
}

export const PROP_KINDS = Object.keys(PAINTERS);
