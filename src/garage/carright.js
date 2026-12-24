// OWNER OF THIS FILE: carright. Placeholder until the first version is in: a box of the right size.
import { Kit } from './kit.js';
export function build({ M, S }) { const k = new Kit(), c = S.carRight, paint = M.carPaint.clone(), z = (c.rear + c.front) / 2, L = c.front - c.rear; k.box(paint, c.w, c.h * 0.5, L, c.x, 0.2 + c.h * 0.25, z, { round: 0.15 }); k.box(paint, c.w * 0.72, c.h * 0.42, L * 0.5, c.x, c.h * 0.72, z, { round: 0.2 }); return { group: k.group(), shiny: [paint], mirror: [c.x, 0.9, c.front + 0.35] }; }
