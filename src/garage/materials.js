// Every surface in the garage. OWNER OF THIS FILE: look (materials and light). Others use what is here by name; for something missing, ask look, or make a one-off in your own file.
// Only MeshStandardMaterial, MeshPhysicalMaterial (no transmission) and MeshBasicMaterial (lamps); textures are drawn in code, at most 1024 pixels wide; nothing random (use rng from ../sdf.js).
import * as THREE from 'three';
import { grain, concrete } from '../house.js';
import { grounded } from '../ambient.js';
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
let made = null;
export function materials() { return (made ||= {
  wall: grain(std('#cfc6b8', { roughness: 0.92 }), 3, 0.05), // greige paint with a coarse brushed texture
  ceiling: grain(std('#d8d2c6', { roughness: 0.95 }), 5, 0.06), // white, stamped with a stomp brush: star-shaped strokes
  trim: std('#e4e1da', { roughness: 0.55 }), // door frame, house door, outlets
  floor: grounded(concrete(std('#918b81', { roughness: 0.86 }))), // must stay grounded(): the dogs' shadows are laid over it
  curb: concrete(std('#a39c90', { roughness: 0.92 })),
  lumber: grain(std('#c99a63', { roughness: 0.75 }), 5, 0.35, [8, 1, 1]), // fresh pine, grain along x
  galv: std('#9aa0a4', { roughness: 0.38, metalness: 0.75 }), // perforated angle, tracks
  steel: std('#4c5054', { roughness: 0.45, metalness: 0.6 }), // struts and hinges on the doors
  doorInside: grain(std('#cbc5b8', { roughness: 0.6 }), 9, 0.05),
  blackSteel: std('#17181a', { roughness: 0.42, metalness: 0.3 }), // wire shelves
  black: std('#141416', { roughness: 0.55 }), rubber: std('#101011', { roughness: 0.8 }),
  tint: std('#ffffff', { roughness: 0.62, vertexColors: true }), // any matt plastic: give every shape its colour
  gloss: std('#ffffff', { roughness: 0.28, vertexColors: true }), // any glossy plastic or paint
  cloth: std('#ffffff', { roughness: 1, vertexColors: true, side: THREE.DoubleSide }),
  cardboard: grain(std('#b98d5c', { roughness: 0.9 }), 12, 0.12),
  clear: std('#dfe3e4', { roughness: 0.35, transparent: true, opacity: 0.5, side: THREE.DoubleSide }), // milky storage box
  carPaint: new THREE.MeshPhysicalMaterial({ color: '#050506', roughness: 0.32, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
  carGlass: new THREE.MeshPhysicalMaterial({ color: '#0a0b0c', roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 }),
  chrome: std('#c9ccd0', { roughness: 0.12, metalness: 1 }),
  lamp: Object.assign(new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 4.6, 2.2) }), { userData: { noShadow: true } }), // the lens of an opener lamp
}); }
