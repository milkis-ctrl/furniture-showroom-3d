import { writeFileSync, mkdirSync } from 'node:fs';

const verts = [], norms = [], faces = [];

// [нормаль, u, v] для каждой грани куба
const FACES = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
  [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];

const rotX = (p, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
};

function box(mat, cx, cy, cz, sx, sy, sz, tiltDeg = 0) {
  const a = (tiltDeg * Math.PI) / 180;
  const h = [sx / 2, sy / 2, sz / 2];
  for (const [n, u, v] of FACES) {
    const corners = [];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      let p = [0, 1, 2].map((i) => n[i] * h[i] + su * u[i] * h[i] + sv * v[i] * h[i]);
      p = rotX(p, a);
      corners.push([p[0] + cx, p[1] + cy, p[2] + cz]);
    }
    verts.push(...corners);
    norms.push(rotX(n, a));
    const b = verts.length - 3;
    const ni = norms.length;
    faces.push([mat, [0, 1, 2, 3].map((k) => [b + k, ni])]);
  }
}

// ножки и металлические «башмаки»
for (const x of [-0.28, 0.28]) {
  for (const z of [-0.26, 0.26]) {
    box('wood', x, 0.23, z, 0.05, 0.42, 0.05);
    box('metal', x, 0.01, z, 0.058, 0.02, 0.058);
  }
}
// сиденье
box('wood', 0, 0.45, 0, 0.64, 0.05, 0.6);
box('upholstery', 0, 0.52, 0.02, 0.58, 0.1, 0.56);
// спинка
for (const x of [-0.28, 0.28]) box('wood', x, 0.74, -0.31, 0.05, 0.58, 0.04, -12);
box('upholstery', 0, 0.76, -0.27, 0.52, 0.36, 0.08, -12);
box('wood', 0, 1.0, -0.37, 0.6, 0.05, 0.05, -12);
// подлокотники
for (const x of [-0.33, 0.33]) {
  box('wood', x, 0.7, 0, 0.05, 0.04, 0.52);
  box('wood', x, 0.58, 0.22, 0.04, 0.24, 0.04);
}

let obj = '# demo chair\nmtllib chair.mtl\no chair\n';
for (const v of verts) obj += `v ${v[0].toFixed(4)} ${v[1].toFixed(4)} ${v[2].toFixed(4)}\n`;
for (const n of norms) obj += `vn ${n[0].toFixed(4)} ${n[1].toFixed(4)} ${n[2].toFixed(4)}\n`;
let cur = null;
for (const [mat, idx] of faces) {
  if (mat !== cur) { obj += `usemtl ${mat}\n`; cur = mat; }
  obj += 'f ' + idx.map(([vi, ni]) => `${vi}//${ni}`).join(' ') + '\n';
}

const mtl = `newmtl wood
Kd 0.64 0.47 0.30
Ka 0.20 0.20 0.20
Ks 0.10 0.10 0.10
Ns 18

newmtl upholstery
Kd 0.25 0.35 0.31
Ka 0.20 0.20 0.20
Ks 0.04 0.04 0.04
Ns 6

newmtl metal
Kd 0.55 0.56 0.58
Ka 0.20 0.20 0.20
Ks 0.85 0.85 0.85
Ns 120
`;

mkdirSync('public/models', { recursive: true });
writeFileSync('public/models/chair.obj', obj);
writeFileSync('public/models/chair.mtl', mtl);
console.log('Готово: public/models/chair.obj и chair.mtl');