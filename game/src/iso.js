// Isometric projection for one painted panel. The scene is laid on a diamond ground plane
// (grid cells measured in world units) and drawn back to front by depth, so a scene is a list
// of painters ordered by their (gx + gy) position, each painted with this projection.

export const ISO = {
  tileW: 30,
  tileH: 15,
  ox: 239,
  oy: 178,
};

export const HALF_W = ISO.tileW / 2;
export const HALF_H = ISO.tileH / 2;

/** Screen point of a ground cell's centre at height z (z lifts the point straight up). */
export function iso(gx, gy, z = 0) {
  return {
    x: ISO.ox + (gx - gy) * HALF_W,
    y: ISO.oy + (gx + gy) * HALF_H - z,
  };
}

/** Depth order: things further back (smaller gx + gy) paint first. */
export function depth(gx, gy) {
  return gx + gy;
}

/** The four corners of a diamond ground cell, for ground and water tiles. */
export function diamond(gx, gy, w = 1, h = 1) {
  const c = iso(gx, gy);
  return [
    { x: c.x, y: c.y - HALF_H },
    { x: c.x + HALF_W * w, y: c.y },
    { x: c.x, y: c.y + HALF_H },
    { x: c.x - HALF_W * w, y: c.y },
  ];
}

/** A dot on the floor inside a scene rectangle, given as a fraction of the scene's width/height. */
export function at(fx, fy) {
  return { x: fx, y: fy };
}
