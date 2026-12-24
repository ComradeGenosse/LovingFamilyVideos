// The whole garage, ready for the film. OWNER: lead.
import * as THREE from 'three';
import { S, FILM } from './spec.js'; import { materials } from './materials.js'; import { surroundings } from './reflect.js';
import * as room from './room.js'; import * as doors from './doors.js'; import * as left from './left.js'; import * as right from './right.js'; import * as carleft from './carleft.js'; import * as carright from './carright.js';
export function buildGarage() {
  const M = materials(), P = {}, group = new THREE.Group(); for (const [n, m] of Object.entries({ room, doors, left, right, carleft, carright })) { P[n] = m.build({ THREE, M, S }); P[n].group.name = n; group.add(P[n].group); } group.scale.setScalar(FILM);
  // to be called once when everything stands and is lit: paint and glass see the garage and the street around them
  const mirrors = (R, scene, hide = []) => { for (const b of Object.values(P)) if (b.mirror) { const t = surroundings(R, scene, b.mirror.map((v) => v * FILM), [b.group, ...hide]); for (const m of b.shiny) { m.envMap = t; m.needsUpdate = true; } } };
  return { group, door: (o, shake, which) => P.doors.door?.(o, shake, which) /* which: 'left', 'right' or both */, mirrors, parts: P };
}
