// Koba's copy of ../../pose.js: the tail has four joints (KOBA).
// Turns a plain "acting" state into bone rotations: leg IK, spine, face, ears.
import * as THREE from 'three';
import { mix, clamp, sstep } from '../../sdf.js';
import { JAW_OPEN } from './head.js';
import { muscles } from './face.js';

export const NEUTRAL = {
  x: 0, z: 0, yaw: 0, bob: 0, roll: 0, pitch: 0, hipSway: 0, spineBend: 0, 
  neckPitch: 0.26, headYaw: 0, headPitch: -0.22, headRoll: 0,
  jaw: 0, smile: 0, browL: 0, browR: 0, lidL: 0, lidR: 0, squint: 0, frown: 0, sniff: 0, puff: 0, pant: 0, lop: 0.16, lookX: 0, lookY: 0, cross: 0, pupil: 0.58, breath: 0, face: null,
  earL: 0, earR: 0, earTipL: 0, earTipR: 0, earOutL: 0, earOutR: 0, earYawL: -0.40, earYawR: -0.40, /* KOBA: at rest his ears open to the side (mean of nine photographs, measure/koba/ears.mjs) */ shift: 0, tongue: 0, tongueSway: 0, tail: 0, tailUp: -1.0, tailCurl: -0.95, tailYaw: 0.12, /* KOBA: at ease his tail hangs down his thighs and the white end curls forward; happy it goes up over his back: tailUp 0.9, tailCurl 1.5 (kitchen) */ tagX: 0, tagZ: 0,
  feet: null, // {FL,FR,HL,HR}: [dx, dy, dz, pawPitch] offsets from the rest stance
};
export const LID_REST = [0.17, 0.17]; /* KOBA: round, wide-awake eyes (photographs from the front) */ // how far her lids sit over the eyes when she is at ease: upper, lower
const M = new THREE.Matrix4(), T = new THREE.Vector3();
const ang = (y, z) => Math.atan2(z, -y);

const soft = (d, L) => { const e = 0.07 * L; return d < L - e ? d : L - e * Math.exp((L - e - d) / e); }; // KOBA: a leg never quite straightens: the last bit gives way, so that his knees do not snap in a trot
function solveLeg(b0, b1, b2, rest, target, kneeSign, pawPitch, parent) {
  // rest: joint positions in the rest pose; target: ankle position in root space
  M.copy(parent.matrixWorld).invert(); T.copy(target).applyMatrix4(M).sub(b0.position);
  const l1 = Math.hypot(rest.b[0] - rest.a[0], rest.b[1] - rest.a[1]), l2 = Math.hypot(rest.c[0] - rest.b[0], rest.c[1] - rest.b[1]);
  const phi = Math.atan2(T.x, -T.y), r = Math.hypot(T.x, T.y), d = clamp(soft(Math.hypot(r, T.z), l1 + l2), Math.abs(l1 - l2) + 0.004, (l1 + l2) * 0.999);
  const ad = Math.atan2(T.z, r), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), B = Math.acos(clamp((l2 * l2 + d * d - l1 * l1) / (2 * l2 * d), -1, 1));
  const au = ad + kneeSign * A, al = ad - kneeSign * B;
  const u0 = ang(rest.b[0] - rest.a[0], rest.b[1] - rest.a[1]), w0 = ang(rest.c[0] - rest.b[0], rest.c[1] - rest.b[1]);
  const tu = u0 - au, tl = w0 - al;
  b0.rotation.set(tu, 0, phi, 'ZXY'); b1.rotation.set(tl - tu, 0, 0); b2.rotation.set(pawPitch - tl, 0, 0);
}

export function poseBones(dog, s0) { // skeleton only; returns what the skin needs to know
  const s = { ...NEUTRAL, ...s0 }, b = dog.bones, S = dog.root.scale.x;
  const inner = b.hips; const R = inner.userData.rest;
  dog.root.position.set(s.x, 0, s.z); dog.root.rotation.y = s.yaw;
  inner.position.set(R.x + s.hipSway * 0.02 + s.shift * 0.014, R.y + s.bob - Math.abs(s.shift) * 0.0016, R.z);
  inner.rotation.set(s.pitch, s.spineBend * 0.10 + s.shift * 0.018, s.roll + s.hipSway * 0.07 - s.shift * 0.030, 'YXZ');
  b.spine.rotation.set(-s.pitch * 0.4, -s.spineBend * 0.10, -s.hipSway * 0.07 * 0.8); b.chest.rotation.set(-s.pitch * 0.4 - s.breath * 0.006, -s.spineBend * 0.10 - s.shift * 0.022, -s.roll * 0.4 + s.shift * 0.018);
  if (s.rear) { /* a wag that stays where it belongs: the rump swings round the shoulders, and chest and head keep still */ inner.rotation.y += s.rear; b.spine.rotation.y -= 0.55 * s.rear; b.chest.rotation.y -= 0.45 * s.rear; inner.position.x -= s.rear * (b.spine.position.z + 0.45 * b.chest.position.z); }
  b.neck.rotation.set(s.neckPitch - 0.26, s.headYaw * 0.35, s.headRoll * 0.25, 'YXZ'); // the sculpt already stands in the neutral pose
  b.head.rotation.set(s.headPitch + 0.22, s.headYaw * 0.65, s.headRoll * 0.75, 'YXZ');
  { const w = s.tail, W = s.tailW || [w, w, w, w] /* each joint for itself: the end of a wagging tail comes after its root */, c = s.tailCurl || 0, y = s.tailYaw || 0; b.tail.rotation.set(0.75 * (s.tailUp || 0), W[0] * 0.42 + y, 0); b.tail2.rotation.set(0.35 * (s.tailUp || 0) + 0.30 * c, W[1] * 0.30 + 0.5 * y, 0); b.tail3.rotation.set(0.45 * c, W[2] * 0.26 + 0.5 * y, 0); b.tail4.rotation.set(0.45 * c, W[3] * 0.22 + 0.4 * y, 0); } // KOBA: tail wags from side to side, tailUp lifts it, tailCurl rolls it toward his back, tailYaw lays it to one side
  /* face */
  const jaw = -JAW_OPEN * 1.04 * (1 - Math.min(1, s.jaw * 4)) - JAW_OPEN * Math.min(1, s.jaw * 4) + s.jaw * 0.40, lids = [0, 0, 0, 0]; b.jaw.rotation.x = jaw; // the rest angle brings the lips together (KOBA: 1.04 instead of 1.42, so his jaw keeps its measured depth)
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const E = dog.eyes[k], lid = clamp(s['lid' + k], -0.3, 1), sq = 0.10 + 0.90 * s.squint, i = sg > 0 ? 0 : 1;
    // lid 0 = relaxed, 1 = shut, below 0 = wide awake; the upper lid also rides on the eyeball as it looks up and down, squint pushes the lower lid up (smiling eyes)
    const relaxed = LID_REST[0] - 0.05 * s['brow' + k] - 0.30 * s.lookY; lids[i] = clamp(mix(relaxed + 0.14 * sq, 1, Math.max(0, lid)) + Math.min(0, lid) * 0.5, -0.12, 1); lids[i + 2] = clamp(mix(LID_REST[1] + 0.40 * sq + 0.10 * s.smile + 0.32 * s.lookY, 1, Math.max(0, lid)), -0.05, 1);
    dog.shut[k].value = sstep(0.45, 0.95, lids[i]); E.ball.rotation.set(-s.lookY * 0.30 - 0.02, s.lookX * 0.30 - sg * (0.15 + s.cross), 0); // both eyes look ahead; cross: turned in toward something close by
    const e1 = b['ear' + k], e2 = b['earTip' + k];
    e1.rotation.set(-s['ear' + k] * 0.8, sg * (s['ear' + k] * -0.25 - s['earYaw' + k]), -sg * s['earOut' + k]); // + = swept back
    e2.rotation.set(-s['earTip' + k], 0, -sg * s['earOut' + k] * 0.5);
  }
  dog.setTongue(s.tongue, s.tongueSway, clamp(s.jaw * 2.6), s.lick || 0, clamp((s.jaw - 0.38) / 0.10)); dog.pupil.value = s.pupil;
  { const o = Math.max(0, s.neckPitch - 0.27), h = dog.tag.userData.home || (dog.tag.userData.home = dog.tag.position.clone()); dog.tag.position.set(h.x, h.y + 0.05 * o, h.z + 0.17 * o); } // keep the tag on top of the coat when the head drops
  dog.tag.rotation.set(s.tagX, 0, s.tagZ);
  /* legs, solved in root space so planted paws stay planted */
  const keep = dog.root.matrix.clone(); dog.root.updateMatrixWorld(true);
  const inv = dog.root.matrixWorld.clone().invert(); const proxy = (bone) => ({ matrixWorld: inv.clone().multiply(bone.matrixWorld) });
  const feet = s.feet || {}, UNDER = 0.055; // KOBA: he stands with his hind feet well under him
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const f = feet['F' + k] || [0, 0, 0, 0], h0 = feet['H' + k] || [0, 0, 0, 0], h = [h0[0], h0[1], h0[2] + UNDER, h0[3]], LF = dog.legs.front, LH = dog.legs.hind;
    // when the heel lifts the ankle moves around the toes
    const toe = (c, paw, q) => { const dz = c[1] - (paw + 0.03), dy = c[0], ca = Math.cos(q), sa = Math.sin(q); return [dy * ca - dz * sa, paw + 0.03 + dy * sa + dz * ca]; };
    const [fy, fz] = toe(LF.c, LF.paw, f[3]), [hy, hz] = toe(LH.c, LH.paw, h[3]);
    { const r = b['sh' + k].userData.rest, g = b['hp' + k].userData.rest; b['sh' + k].position.set(r.x, r.y - 0.55 * Math.abs(f[2]) ** 1.5, r.z + 0.40 * f[2]); b['hp' + k].position.set(g.x, g.y, g.z + 0.14 * h[2]); } // the shoulder blade glides along the ribs with every stride
    solveLeg(b['sh' + k], b['el' + k], b['wr' + k], LF, new THREE.Vector3(sg * LF.x + f[0], fy + f[1], fz + f[2]), -1, f[3], proxy(b.chest));
    solveLeg(b['hp' + k], b['kn' + k], b['hk' + k], LH, new THREE.Vector3(sg * LH.x + h[0], hy + h[1], hz + h[2]), 1, h[3], proxy(b.hips));
  }
  const ct = dog.root.userData.contact; // contact shadows fade as a paw lifts
  for (const [k, sg] of [['L', 1], ['R', -1]]) for (const [n, l] of [['F', dog.legs.front], ['H', dog.legs.hind]]) { const f = feet[n + k] || [0, 0, 0, 0], m = ct[n + k]; m.position.set(sg * l.x + f[0], 0.004, l.paw + f[2] + (n === 'H' ? UNDER : 0)); m.material.opacity = 0.8 * Math.exp(-f[1] * 28); }
  dog.root.updateMatrixWorld(true);
  return { s, jaw, lids, S };
}
export function poseDog(dog, s0) {
  const { s, jaw, lids, S } = poseBones(dog, s0), face = muscles(s); if (s.face) for (const k in s.face) face[k] = (face[k] || 0) + s.face[k];
  { const shut = s.jaw < 0.050; /* nothing of the inside shows yet */ for (const m of dog.surface.meshes) if (/^(teeth|gum)/.test(m.name)) m.visible = !shut; dog.tongue.visible = !shut; }
  dog.surface.pose(dog.skeleton, face, jaw, lids, S); restBand(dog);
}
// The collar rides on the neck. When her throat moves (lifting the head, opening the mouth) the skin pushes the front of
// the band forward: measured on the posed skin itself, so it can neither sink in nor float.
const B0 = new THREE.Matrix4(), q0 = new THREE.Vector3(), OUT = [0, -0.6, 0.8], ALONG = [0, 0.8, 0.6]; // forward in the plane of the band; up the neck
function restBand(dog) {
  const { band: b, skeleton: k, tag } = dog, c = dog.root.userData.collar, h = dog.root.userData.collarHome, need = [], slide = []; if (!b.id.length) return;
  B0.multiplyMatrices(k.bones[b.bone].matrixWorld, k.boneInverses[b.bone]).invert();
  b.id.forEach((i, j) => { q0.fromArray(dog.surface.point(i)).applyMatrix4(B0); const r = b.r[j], u = b.u[j], d = [q0.x - r[0], q0.y - r[1], q0.z - r[2]]; slide.push(d[1] * ALONG[1] + d[2] * ALONG[2]); need.push((d[0] * u.x + d[1] * u.y + d[2] * u.z - b.room[j] + 0.0036) / Math.max(0.5, OUT[1] * u.y + OUT[2] * u.z)); });
  need.sort((x, y) => x - y); slide.sort((x, y) => x - y); const o = clamp(need[Math.floor(need.length * 0.90)], 0, 0.024), a = clamp(slide[slide.length >> 1], -0.012, 0.016), dy = OUT[1] * o + ALONG[1] * a, dz = OUT[2] * o + ALONG[2] * a;
  c.position.set(h.x, h.y + dy, h.z + dz); c.updateMatrixWorld(true); tag.position.y += dy; tag.position.z += dz; tag.updateMatrixWorld(true); dog.bandOut = o; dog.bandUp = a;
}
