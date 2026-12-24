// Walls, ceiling, soffits, floor, curb, house door, outlets. OWNER OF THIS FILE: room. (Block-out by lead; to be replaced.)
import { Kit } from './kit.js';
export function build({ M, S }) {
  const k = new Kit(), W = S.wallR - S.wallL, D = -S.wallB, cx = (S.wallL + S.wallR) / 2, T = 0.08;
  k.box(M.floor, W, 0.1, D, cx, -0.05, S.wallB / 2);
  k.box(M.wall, W + 2 * T, S.ceiling, T, cx, S.ceiling / 2, S.wallB - T / 2); k.box(M.wall, T, S.ceiling, D, S.wallL - T / 2, S.ceiling / 2, S.wallB / 2); k.box(M.wall, T, S.ceiling, D, S.wallR + T / 2, S.ceiling / 2, S.wallB / 2);
  k.box(M.ceiling, W, T, D, cx, S.ceiling + T / 2, S.wallB / 2); for (const [x0, x1, z0, z1, y] of S.soffit) k.box(M.wall, x1 - x0, S.ceiling - y, z1 - z0, (x0 + x1) / 2, (S.ceiling + y) / 2, (z0 + z1) / 2);
  const H = S.opening.h; for (const [a, b] of [[S.wallL, S.left.x0], [S.left.x1, S.right.x0], [S.right.x1, S.wallR]]) k.box(M.wall, b - a, S.ceiling, 0.12, (a + b) / 2, S.ceiling / 2, -0.06); k.box(M.wall, W, S.ceiling - H, 0.12, cx, (S.ceiling + H) / 2, -0.06);
  for (const [x, s] of [[S.wallL, 1], [S.wallR, -1]]) k.box(M.curb, S.curb.d, S.curb.h, D, x + (s * S.curb.d) / 2, S.curb.h / 2, S.wallB / 2);
  const q = S.houseDoor; k.box(M.trim, 0.04, q.h, q.z1 - q.z0, S.wallL + 0.02, q.sill + q.h / 2, (q.z0 + q.z1) / 2);
  return { group: k.group() };
}
