// Koba, assembled by the same code as Prana (../../dog.js), which finds his files instead of hers: see scripts/dogs.mjs
import { buildDog as build } from 'base:dog.js';
import { NAME, COLLAR_ON } from './config.js';
export * from 'base:dog.js';
export function buildDog(o) {
  const keep = globalThis.SCULPT; globalThis.SCULPT = globalThis.SCULPTS && globalThis.SCULPTS.koba; const d = build(o); globalThis.SCULPT = keep;
  d.root.name = NAME; d.reach = 0.80; d.middle = -0.12; d.tongue.scale.x = 0.86; // his muzzle is narrower
  if (!COLLAR_ON) { d.root.userData.collar.visible = false; d.tag.visible = false; } return d;
}
