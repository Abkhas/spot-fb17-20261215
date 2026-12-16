// Colour helpers: hex mixing, shading and alpha. Scenes never use flat grey shadows; every
// shadow is the object's own colour pushed dark and toward the teal of the water.

const CANAL_SHADE = '#0d3b40';

function parse(hex) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

export function rgb(hex) {
  const [r, g, b] = parse(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export function rgba(hex, a) {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function mix(a, b, t) {
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const c = (x, y) => Math.round(x + (y - x) * t);
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

/** Darker by amount t (0..1), pulled slightly toward the canal shade so shadows read painted. */
export function shade(hex, t = 0.25) {
  return mix(hex, CANAL_SHADE, Math.min(1, t));
}

/** Lighter by amount t (0..1), toward warm cream light. */
export function light(hex, t = 0.25) {
  return mix(hex, '#fff6dc', Math.min(1, t));
}

/** A translucent version of a colour, for glows and reflections. */
export function glow(hex, a = 0.35) {
  return rgba(hex, a);
}
