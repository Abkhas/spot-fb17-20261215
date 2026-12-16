// What each prop kind is called, how far its paint spreads from its anchor, and which change
// kinds it can carry. The spread is what the difference planner uses to size a clickable ring.

export const PROP_META = {
  house: { name: 'canal house', reach: 30, changes: ['tint', 'height', 'lit', 'swap'] },
  tower: { name: 'bell tower', reach: 26, changes: ['tint', 'height', 'lit'] },
  bridge: { name: 'foot bridge', reach: 34, changes: ['tint', 'shift'] },
  barge: { name: 'flower barge', reach: 24, changes: ['tint', 'shift', 'mirror', 'gone', 'swap'] },
  gondola: { name: 'gondola', reach: 20, changes: ['tint', 'shift', 'mirror', 'gone'] },
  lanternPole: { name: 'lantern pole', reach: 13, changes: ['tint', 'gone', 'height', 'lit', 'shift'] },
  stall: { name: 'market stall', reach: 16, changes: ['tint', 'gone', 'shift', 'swap'] },
  tree: { name: 'orchard tree', reach: 18, changes: ['tint', 'gone', 'height', 'scale', 'swap'] },
  flowers: { name: 'flower tuft', reach: 9, changes: ['tint', 'gone', 'swap'] },
  fountain: { name: 'square fountain', reach: 20, changes: ['tint', 'scale', 'gone'] },
  lampPost: { name: 'quay lamp', reach: 11, changes: ['gone', 'height', 'lit', 'tint'] },
  mill: { name: 'watermill', reach: 30, changes: ['tint', 'height', 'scale'] },
  puppetBoat: { name: 'puppet boat', reach: 22, changes: ['tint', 'shift', 'gone', 'lit'] },
  puppetStage: { name: 'puppet stage', reach: 24, changes: ['tint', 'lit', 'gone', 'height'] },
  fireworks: { name: 'firework burst', reach: 20, changes: ['tint', 'gone', 'scale'] },
  fishCrate: { name: 'fish crate', reach: 9, changes: ['tint', 'gone', 'swap'] },
  mooringPost: { name: 'mooring post', reach: 8, changes: ['gone', 'height', 'tint'] },
  lanternFloat: { name: 'floating lantern', reach: 9, changes: ['tint', 'gone', 'lit', 'shift'] },
  duck: { name: 'mallard', reach: 7, changes: ['gone', 'tint', 'shift'] },
  barrel: { name: 'barrel', reach: 8, changes: ['gone', 'tint', 'height'] },
  signboard: { name: 'lock sign', reach: 9, changes: ['gone', 'tint', 'height'] },
  bench: { name: 'quay bench', reach: 10, changes: ['gone', 'tint', 'shift'] },
  crateStack: { name: 'crate stack', reach: 10, changes: ['gone', 'tint', 'height'] },
  flagPole: { name: 'pennant pole', reach: 12, changes: ['tint', 'gone', 'height'] },
  ropeCoil: { name: 'rope coil', reach: 7, changes: ['gone', 'tint'] },
  shrub: { name: 'potted shrub', reach: 8, changes: ['gone', 'tint', 'scale'] },
  koi: { name: 'koi', reach: 6, changes: ['gone', 'tint', 'shift'] },
  umbrella: { name: 'cafe umbrella', reach: 13, changes: ['tint', 'gone', 'height'] },
};

/** Props that glow: a lit/dim change reads as a real difference on them. */
export const GLOWING = new Set(['lanternPole', 'lampPost', 'puppetStage', 'puppetBoat', 'fireworks', 'lanternFloat']);

export function metaFor(kind) {
  return PROP_META[kind] ?? { name: kind, reach: 12, changes: ['gone', 'tint', 'shift'] };
}
