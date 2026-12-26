// Nara's copy of ../../pose.js: she can also sit, lie, sprawl, bow and curl up (NARA).
// Turns a plain "acting" state into bone rotations: leg IK, spine, face, ears.
import * as THREE from 'three';
import { mix, clamp, sstep } from '../../sdf.js';
import { JAW_OPEN } from './head.js';
import { muscles } from './face.js';
import { TOE } from './body.js'; // NARA

export const NEUTRAL = {
  x: 0, z: 0, yaw: 0, bob: 0, roll: 0, pitch: 0, hipSway: 0, spineBend: 0, 
  neckPitch: 0.26, headYaw: 0, headPitch: -0.22, headRoll: 0,
  jaw: 0, smile: 0, browL: 0, browR: 0, lidL: 0, lidR: 0, squint: 0, frown: 0, sniff: 0, puff: 0, pant: 0, lop: 0.16, lookX: 0, lookY: 0, cross: 0, pupil: 0.58, breath: 0, face: null,
  earL: 0, earR: 0, earTipL: 0, earTipR: 0, earOutL: 0, earOutR: 0, earYawL: 0, earYawR: 0, shift: 0, tongue: 0, tongueSway: 0, tail: 0, tagX: 0, tagZ: 0,
  feet: null, // {FL,FR,HL,HR}: [dx, dy, dz, pawPitch] offsets from the rest stance
  sit: 0, lie: 0, splat: 0, bow: 0, curl: 0, adjust: null, /* NARA: how far she has gone into each posture, 0 to 1 (POSTURE below); adjust: small corrections with the same fields. Head, neck, face and feet keep their meaning in all of them */
};
/* NARA: postures. Lengths in units of the model, angles in radians. The point between her shoulder blades (HUB) is where the ribcage turns; the front legs hang from it and stay planted, the rest of the trunk follows behind it.
   y z: where that point goes; up: how far hips, loin, middle and ribcage point upward in front; turn, tilt: the same to her left and over to her left side; neck, head: added to neckPitch and headPitch;
   flat: how far the trunk spreads to the sides where it lies on the floor;
   level: 1 = the head keeps looking ahead whatever the ribcage does; glide: how far the shoulders turn with the ribcage; slip: how far the shoulders slide along it [out, up, forward]; F, H: front and hind feet [out, up, forward, turned out, pitch, laid down behind the toes, rolled out]; elbow, knee: which way they point [out, up, forward]; FR, HR, elbowR, kneeR: only if her right is not the mirror of her left */
const HUB = [0, 0.400, 0.085];
export const POSTURE = {
  sit: { y: 0.008, z: -0.026, up: [0.87, 0.60, 0.20, 0.33], neck: -0.16, head: 0.12, glide: 0.0, F: [0.002, 0, -0.028, 0.10, 0, 0, 0], H: [0.026, 0, 0.235, 0.16, 0, 1.10, 0], elbow: [0.10, 0, -1], knee: [0.30, 0.75, 1], shade: [0, -0.24, 1.0, 0.62] }, // measured in sit_plants and sit_mexican_rug
  lie: { y: -0.164, z: 0.010, flat: 0.016, up: [0.13, 0.07, 0.07, 0.06], neck: -0.05, head: 0.04, glide: 0.2, slip: [0.006, 0.010, 0.060], F: [0.004, 0, 0.108, 0.05, -0.36, 0, 0], H: [0.042, 0, 0.170, 0.18, 0, 1.10, 0], elbow: [0.30, 0.35, -1], knee: [0.55, 0.95, 1], shade: [0, -0.14, 1.0, 1.0] },
  bow: { y: -0.136, z: -0.036, up: [-0.33, -0.33, -0.30, -0.20], neck: -0.14, head: 0.04, glide: 0.4, slip: [0.004, 0, 0.045], F: [0.008, 0, 0.128, 0.05, -0.36, 0, 0], H: [0.010, 0, 0.000, 0.05, 0, 0, 0], elbow: [0.25, 0.25, -1], knee: [0.10, 0, 1], shade: [0, -0.02, 0.8, 0.7] },
  curl: { y: -0.182, z: 0, flat: 0.02, up: [0.06, 0.12, 0.13, 0.05], turn: [1.80, 1.15, 0.50, 0], tilt: [-0.7, -0.6, -0.45, -0.25], neck: 0, head: 0, glide: 0.8, F: [-0.130, 0, 0.000, -0.5, -0.36, 0, 0], FR: [0.080, 0, -0.030, 0.5, -0.36, 0, 0], H: [-0.306, 0, 0.470, 1.4, 0, 1.1, 0], HR: [0.244, 0, 0.480, -1.4, 0, 1.1, 0], elbow: [0, 0.3, -1], knee: [0.97, 0.6, -0.2], kneeR: [-0.97, 0.6, -0.2], shade: [-0.22, -0.03, 1.15, 0.62] },
  splat: { y: -0.184, z: 0.000, flat: 0.046, up: [0.07, 0.07, 0.07, 0.05], neck: -0.02, head: 0.02, glide: 0.2, slip: [0.012, 0.010, 0.050], F: [0.024, 0, 0.050, 0.10, -0.36, 0, 0], H: [0.225, 0.004, 0.010, 1.75, 0, 1.20, 0], elbow: [0.45, 0.30, -1], knee: [1, 0.35, 0.8], shade: [0, -0.16, 1.1, 1.1] },
};
const V3 = (a = 0, b = 0, c = 0) => new THREE.Vector3(a, b, c), turnBy = (y, x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ')), NONE = new THREE.Quaternion();
const FIELDS = { y: 0, z: 0, flat: 0, up: [0, 0, 0, 0], turn: [0, 0, 0, 0], tilt: [0, 0, 0, 0], neck: 0, head: 0, off: 0, glide: 0, slip: [0, 0, 0], F: [0, 0, 0, 0, 0, 0, 0], H: [0, 0, 0, 0, 0, 0, 0], FR: [0, 0, 0, 0, 0, 0, 0], HR: [0, 0, 0, 0, 0, 0, 0], elbow: [0, 0, 0], knee: [0, 0, 0], elbowR: [0, 0, 0], kneeR: [0, 0, 0], shade: [0, 0, 0, 0] };
function posture(s) { // all postures mixed into one; nothing at all while she stands
  const P = JSON.parse(JSON.stringify(FIELDS)), full = (q) => ({ ...q, FR: q.FR || q.F, HR: q.HR || q.H, elbowR: q.elbowR || q.elbow, kneeR: q.kneeR || q.knee, off: 1 - (q.level ?? 1) }), put = (q, w) => { for (const k in FIELDS) { const v = q[k]; if (v === undefined) continue; if (typeof v === 'number') P[k] += w * v; else v.forEach((n, i) => { P[k][i] += w * n; }); } };
  const L = Object.keys(POSTURE).map((k) => [k, clamp(s[k] || 0)]).filter((q) => q[1] > 0), sum = L.reduce((t, q) => t + q[1], 0); for (const [k, w] of L) put(full(POSTURE[k]), w / Math.max(1, sum)); if (s.adjust) put(s.adjust.F || s.adjust.H || s.adjust.elbow || s.adjust.knee ? { ...s.adjust, FR: s.adjust.FR || s.adjust.F, HR: s.adjust.HR || s.adjust.H, elbowR: s.adjust.elbowR || s.adjust.elbow, kneeR: s.adjust.kneeR || s.adjust.knee } : s.adjust, 1); P.w = Math.min(1, sum); return P;
}
export const LID_REST = [0.19, 0.18]; // how far her lids sit over the eyes when she is at ease: upper, lower
const soft = (d, L) => { const e = 0.07 * L; return d < L - e ? d : L - e * Math.exp((L - e - d) / e); }; // a leg never quite straightens: the last bit gives way, so her knees do not snap in a trot (from Koba)
const axes = (n, u) => new THREE.Matrix4().makeBasis(n, u, V3().crossVectors(n, u)); // a bone's own frame: across the bend, along the bone
/* NARA: two bones from the hip (or shoulder) H to the ankle T; pole: which way the knee (sign 1) or elbow (sign -1) points. All in the space of the root. The ankle ends exactly at T: what the softened knee lacks, the lower bone gives (up to 5 percent) */
function limb(b0, b1, b2, rest, parentQ, H, T, pole, sign, footQ) {
  const l1 = Math.hypot(rest.b[0] - rest.a[0], rest.b[1] - rest.a[1]), l2 = Math.hypot(rest.c[0] - rest.b[0], rest.c[1] - rest.b[1]), t = T.clone().sub(H), D = Math.max(1e-6, t.length()); t.divideScalar(D); const d = clamp(soft(D, l1 + l2), Math.abs(l1 - l2) + 0.004, (l1 + l2) * 0.999);
  const side = pole.clone().addScaledVector(t, -pole.dot(t)).normalize(), n = V3().crossVectors(side, t).multiplyScalar(sign).normalize(), A = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), u = t.clone().multiplyScalar(Math.cos(A)).addScaledVector(side, Math.sin(A)), K = H.clone().addScaledVector(u, l1), v = H.clone().addScaledVector(t, d).sub(K).normalize();
  const own = (p, q) => axes(V3(1, 0, 0), V3(0, q[0] - p[0], q[1] - p[1]).normalize()).invert(), q0 = new THREE.Quaternion().setFromRotationMatrix(axes(n, u).multiply(own(rest.a, rest.b))), q1 = new THREE.Quaternion().setFromRotationMatrix(axes(n, v).multiply(own(rest.b, rest.c)));
  b0.quaternion.copy(parentQ).invert().multiply(q0); b1.quaternion.copy(q0).invert().multiply(q1); b2.quaternion.copy(q1).invert().multiply(footQ); const gap = T.clone().sub(K), g = gap.length(); if (g > l2 * 1.05) gap.multiplyScalar((l2 * 1.05) / g); b2.position.copy(gap.applyQuaternion(q1.clone().invert()));
}

export function poseBones(dog, s0) { // skeleton only; returns what the skin needs to know
  const s = { ...NEUTRAL, ...s0 }, b = dog.bones, S = dog.root.scale.x;
  const inner = b.hips; const R = inner.userData.rest, P = posture(s);
  dog.root.position.set(s.x, 0, s.z); dog.root.rotation.y = s.yaw;
  inner.position.set(R.x + s.hipSway * 0.02 + s.shift * 0.014, R.y + s.bob - Math.abs(s.shift) * 0.0016, R.z);
  inner.rotation.set(s.pitch, s.spineBend * 0.10 + s.shift * 0.018, s.roll + s.hipSway * 0.07 - s.shift * 0.030, 'YXZ');
  b.spine.rotation.set(-s.pitch * 0.4, -s.spineBend * 0.10, -s.hipSway * 0.07 * 0.8); b.chest.rotation.set(-s.pitch * 0.4 - s.breath * 0.006, -s.spineBend * 0.10 - s.shift * 0.022, -s.roll * 0.4 + s.shift * 0.018);
  if (s.rear) { /* a wag that stays where it belongs: the rump swings round the shoulders, and chest and head keep still */ inner.rotation.y += s.rear; b.spine.rotation.y -= 0.55 * s.rear; b.chest.rotation.y -= 0.45 * s.rear; inner.position.x -= s.rear * (b.spine.position.z + 0.45 * b.chest.position.z); }
  b.loin.rotation.set(0, 0, 0); b.neck.rotation.set(s.neckPitch - 0.26 + P.neck, s.headYaw * 0.35, s.headRoll * 0.25, 'YXZ'); // the sculpt already stands in the neutral pose
  b.head.rotation.set(s.headPitch + 0.22 + P.head, s.headYaw * 0.65, s.headRoll * 0.75, 'YXZ');
  { const d = P.w * sstep(0.5, 1.4, s.neckPitch), q = b.neck.userData.rest; b.neck.position.set(q.x, q.y - 0.052 * d, q.z + 0.046 * d); P.y -= 0.018 * d; P.up[3] -= 0.12 * d; P.up[2] -= 0.05 * d; } // NARA: lying with her chin down the foot of the neck sinks between the shoulders
  /* NARA: the posture turns every part of the trunk to where it has to point, then the whole chain is hung from the point between the shoulder blades */
  const Q = [0, 1, 2, 3].map((i) => turnBy(P.turn[i], -P.up[i], P.tilt[i])), hub = V3(...HUB), pv = hub.clone(); { const L = [b.hips, b.loin, b.spine, b.chest]; for (const q of L) pv.sub(q.userData.rest); const at = V3().copy(R); [b.loin, b.spine, b.chest].forEach((q, i) => at.add(q.userData.rest.clone().applyQuaternion(Q[i]))); at.add(pv.clone().applyQuaternion(Q[3])); inner.position.add(hub.clone().add(V3(0, P.y, P.z)).sub(at)); L.forEach((q, i) => q.quaternion.premultiply(i ? Q[i - 1].clone().invert().multiply(Q[i]) : Q[0])); b.neck.quaternion.premultiply(NONE.clone().slerp(Q[3].clone().invert(), 1 - P.off)); }
  b.tail.rotation.set(0, s.tail * 0.6, 0); /* NARA: only the tuft over the place moves */
  /* face */
  const jaw = -JAW_OPEN * 1.42 * (1 - Math.min(1, s.jaw * 4)) - JAW_OPEN * Math.min(1, s.jaw * 4) + s.jaw * 0.40, lids = [0, 0, 0, 0]; b.jaw.rotation.x = jaw; // the rest angle brings the lips together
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
  dog.root.updateMatrixWorld(true); const inv = dog.root.matrixWorld.clone().invert(), place = (q) => { const p = V3(), r = new THREE.Quaternion(); inv.clone().multiply(q.matrixWorld).decompose(p, r, V3()); return [p, r]; }, [, cq] = place(b.chest), [, hq] = place(b.hips), lean = NONE.clone().slerp(Q[3], P.glide), feet = s.feet || {}, stand = 1 - P.w, ct = dog.root.userData.contact;
  for (const [k, sg] of [['L', 1], ['R', -1]]) {
    const f = feet['F' + k] || [0, 0, 0, 0], h = feet['H' + k] || [0, 0, 0, 0], LF = dog.legs.front, LH = dog.legs.hind, pf = k === 'L' ? P.F : P.FR, ph = k === 'L' ? P.H : P.HR, ef = k === 'L' ? P.elbow : P.elbowR, kh = k === 'L' ? P.knee : P.kneeR, sole = (l, q, o) => V3(sg * (l.x + q[0]) + o[0], q[1] + o[1] + 0.066 * Math.sin(Math.max(0, -o[3])) /* a paw that lands heel first stands on its heel, it does not sink in */, l.paw + 0.03 + q[2] + o[2]);
    // the shoulder blade glides along the ribs with every stride; when the ribcage turns, the shoulder stays upright under it
    { const r = V3(sg * LF.x, ...LF.a).sub(hub).add(V3(0, -0.55 * Math.abs(f[2]) ** 1.5, 0.40 * f[2])).applyQuaternion(lean).add(V3(sg * P.slip[0], P.slip[1], P.slip[2])).applyQuaternion(Q[3].clone().invert()).add(pv), g = b['hp' + k].userData.rest; b['sh' + k].position.copy(r); b['hp' + k].position.set(g.x, g.y, g.z + 0.14 * h[2]); }
    b['sh' + k].parent.updateMatrixWorld(true); b['hp' + k].parent.updateMatrixWorld(true);
    // a foot turns round its toes; when the heel lifts, the ankle moves around them. The hind foot can also lie down behind them, flat on the floor up to the hock
    const qf = turnBy(sg * pf[3], f[3] + pf[4], -sg * pf[6]), af = sole(LF, pf, f), wrist = af.clone().add(V3(0, LF.c[0], LF.c[1] - LF.paw - 0.03).applyQuaternion(qf));
    const qt = turnBy(sg * ph[3], h[3] + ph[4], -sg * ph[6]), ah = sole(LH, ph, h), qm = qt.clone().multiply(turnBy(0, -ph[5], 0)), [by, bz] = [TOE.bend[0], b['ht' + k].userData.rest.z + LH.c[1]], bend = ah.clone().add(V3(0, by, bz - LH.paw - 0.03).applyQuaternion(qt)), ankle = bend.clone().add(V3(0, LH.c[0] - by, LH.c[1] - bz).applyQuaternion(qm));
    const [sp] = place(b['sh' + k]), [hip] = place(b['hp' + k]), pe = V3(0, 0, -1).applyQuaternion(cq).multiplyScalar(stand).add(V3(sg * ef[0], ef[1], ef[2])), pk = V3(0, 0, 1).applyQuaternion(hq).multiplyScalar(stand).add(V3(sg * kh[0], kh[1], kh[2]));
    limb(b['sh' + k], b['el' + k], b['wr' + k], LF, cq, sp, wrist, pe, -1, qf); limb(b['hp' + k], b['kn' + k], b['hk' + k], LH, hq, hip, ankle, pk, 1, qm); b['ht' + k].quaternion.copy(qm).invert().multiply(qt);
    for (const [m, o, q, long] of [[ct['F' + k], af, pf, 0], [ct['H' + k], ah, ph, sstep(0, 1.1, ph[5])]]) { m.position.set(o.x - sg * Math.sin(q[3]) * 0.03 * long, 0.004, o.z - 0.03 - 0.03 * long); m.scale.set(1, 1 + 0.35 * long, 1); m.rotation.z = sg * q[3]; m.material.opacity = 0.8 * Math.exp(-Math.max(0, o.y) * 28); } // contact shadows fade as a paw lifts
  }
  { const m = ct.body, e = P.shade, k = stand; m.position.set(e[0] * P.w, 0.004, e[1] * P.w + (m.userData.z ??= m.position.z) * k); m.scale.set(k + e[2], k + e[3], 1); m.material.opacity = 0.5 + 0.25 * P.w; }
  dog.root.updateMatrixWorld(true);
  return { s, jaw, lids, S };
}
export function poseDog(dog, s0) {
  const { s, jaw, lids, S } = poseBones(dog, s0), face = muscles(s); if (s.face) for (const k in s.face) face[k] = (face[k] || 0) + s.face[k];
  { const shut = s.jaw < 0.050; /* nothing of the inside shows yet */ for (const m of dog.surface.meshes) if (/^(teeth|gum)/.test(m.name)) m.visible = !shut; dog.tongue.visible = !shut; }
  dog.surface.pose(dog.skeleton, face, jaw, lids, S); if (s.sit || s.lie || s.splat || s.curl || s.bow) settle(dog, S, posture(s).flat); restBand(dog);
}
// NARA: what touches the floor is pressed flat instead of sinking in, and gives way a little to the sides
function settle(dog, S, flat) {
  const E = globalThis.furShared.E, f = dog.surface, g = f.pieces[0], n = g.n, P = new Float32Array(E.memory.buffer, f.p.pos, n * 3), N = new Float32Array(E.memory.buffer, f.p.nor, n * 3), m = 0.007 * S, A = g.mesh.geometry.attributes, a = A.position.array, c = A.normal.array;
  if (flat) { // the soft trunk spreads: sideways, seen from the dog, most at the floor and nothing any more on the back
    const T = (f.trunkOf ??= (() => { const w = new Float32Array(n), N0 = dog.skeleton.bones.map((b) => (/^(hips|loin|spine|chest)$/.test(b.name) ? 1 : /^(sh|hp)/.test(b.name) ? 0.7 : 0)); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) w[i] += g.sw[i * 4 + k] * N0[g.si[i * 4 + k]]; return w; })()), H = 0.27 * S, rx = Math.cos(dog.root.rotation.y), rz = -Math.sin(dog.root.rotation.y), X0 = dog.root.position.x, Z0 = dog.root.position.z;
    for (let i = 0; i < n; i++) { const o = i * 3, y = P[o + 1]; if (T[i] <= 0 || y >= H) continue; const u = 1 - Math.max(0, y) / H, a0 = (P[o] - X0) * rx + (P[o + 2] - Z0) * rz, sd = a0 / Math.sqrt(a0 * a0 + (0.05 * S) ** 2), k = flat * S * T[i], d = k * u * u * (3 - 2 * u) * sd, sl = (6 * k * u * (1 - u) * sd) / H, nx = N[o] * rx + N[o + 2] * rz; P[o] += d * rx; P[o + 2] += d * rz; N[o + 1] += sl * nx; const l = Math.hypot(N[o], N[o + 1], N[o + 2]) || 1; for (let e = 0; e < 3; e++) { N[o + e] /= l; a[o + e] = P[o + e]; c[o + e] = N[o + e]; } }
  }
  for (let i = 0; i < n; i++) { const o = i * 3, y = P[o + 1]; if (y >= m) continue; const q = Math.exp((y - m) / m), h = m * q, k = 0.30 * (h - y); P[o] += N[o] * k; P[o + 2] += N[o + 2] * k; P[o + 1] = h; const x = N[o] * q, z = N[o + 2] * q, v = N[o + 1] * q - (1 - q), l = Math.hypot(x, v, z) || 1; N[o] = x / l; N[o + 1] = v / l; N[o + 2] = z / l; for (let e = 0; e < 3; e++) { a[o + e] = P[o + e]; c[o + e] = N[o + e]; } }
  A.position.needsUpdate = A.normal.needsUpdate = true;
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
