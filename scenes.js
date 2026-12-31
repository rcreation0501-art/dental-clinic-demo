/* All 3D on the page, drawn in code with three.js. One WebGL renderer is shared; each <canvas data-scene> gets a copy of its frame. */
{
const T = window.THREE, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { hypot, min, max, abs, sin, cos, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t), span = (v, a, b) => ease(clamp((v - a) / (b - a)));
const C = { blush: 0xffc9bd, coral: 0xff7f69, cobalt: 0x1329ff, ink: 0x2a0d1c };

/* ---------- shapes from distance functions ---------- */
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const box = (x, y, z, a, b, c, r) => { const q = abs(x) - a + r, w = abs(y) - b + r, e = abs(z) - c + r; return hypot(max(q, 0), max(w, 0), max(e, 0)) + min(max(q, w, e), 0) - r; };
const cone = (x, y, z, a, b, ra, rb) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], h = clamp(((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz)); return hypot(x - a[0] - dx * h, y - a[1] - dy * h, z - a[2] - dz * h) - mix(ra, rb, h); };
const egg = (x, y, z, a, b, c) => { const k = hypot(x / a, y / b, z / c), g = hypot(x / a / a, y / b / b, z / c / c); return g < 1e-6 ? -min(a, b, c) : k * (k - 1) / g; };

/* Surface nets: turns a distance function into a smooth mesh. */
function solid(f, lo, hi, s, tint) {
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / s) + 1), [nx, ny, nz] = n, sx = 1, sy = nx, sz = nx * ny;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(v.length).fill(-1), pos = [], nor = [], col = [], idx = [];
  for (let k = 0, i = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let h = 0; h < nx; h++) v[i++] = f(lo[0] + h * s, lo[1] + j * s, lo[2] + k * s);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let h = 0; h < nx - 1; h++) {
    const o = h + j * sy + k * sz; let m = 0, x = 0, y = 0, z = 0;
    const edge = (a, b, ax, ay, az, d) => { const p = v[a], q = v[b]; if ((p < 0) === (q < 0)) return; const t = p / (p - q); m++; x += ax + (d === 0 ? t : 0); y += ay + (d === 1 ? t : 0); z += az + (d === 2 ? t : 0); };
    for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge(o + a * sy + b * sz, o + a * sy + b * sz + sx, 0, a, b, 0); edge(o + a + b * sz, o + a + b * sz + sy, a, 0, b, 1); edge(o + a + b * sy, o + a + b * sy + sz, a, b, 0, 2); }
    if (!m) continue;
    const X = lo[0] + (h + x / m) * s, Y = lo[1] + (j + y / m) * s, Z = lo[2] + (k + z / m) * s, e = s * .5;
    let a = f(X + e, Y, Z) - f(X - e, Y, Z), b = f(X, Y + e, Z) - f(X, Y - e, Z), c = f(X, Y, Z + e) - f(X, Y, Z - e); const l = hypot(a, b, c) || 1;
    id[o] = pos.length / 3; pos.push(X, Y, Z); nor.push(a / l, b / l, c / l); if (tint) col.push(...tint(X, Y, Z));
  }
  const quad = (a, b, c, d, flip) => { if (min(a, b, c, d) < 0) return; flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let h = 1; h < nx - 1; h++) {
    const o = h + j * sy + k * sz, i = v[o] < 0;
    if (i !== v[o + sx] < 0) quad(id[o - sy - sz], id[o - sz], id[o - sy], id[o], !i);
    if (i !== v[o + sy] < 0) quad(id[o - sx - sz], id[o - sx], id[o - sz], id[o], !i);
    if (i !== v[o + sz] < 0) quad(id[o - sx - sy], id[o - sy], id[o - sx], id[o], !i);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  if (tint) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}

/* ---------- materials and small builders ---------- */
const mat = (color, o = {}) => new T.MeshPhysicalMaterial({ color, roughness: .45, ...o });
const glossy = (o = {}) => mat(0xffffff, { vertexColors: true, roughness: .2, clearcoat: 1, clearcoatRoughness: .06, ...o });
const metal = (c = 0xd9dde4) => mat(c, { metalness: 1, roughness: .2 });
const add = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const slab = (a, b, c, r = .06) => { const s = new T.Shape(), x = a / 2 - r, y = b / 2 - r, bv = min(r, c / 2.2) * .5; s.absarc(x, y, r - bv, 0, PI / 2); s.absarc(-x, y, r - bv, PI / 2, PI); s.absarc(-x, -y, r - bv, PI, PI * 1.5); s.absarc(x, -y, r - bv, PI * 1.5, PI * 2); const g = new T.ExtrudeGeometry(s, { depth: c - bv * 2, bevelSize: bv, bevelThickness: bv, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -c / 2 + bv); return g; };
const tube = (pts, r, n = 60) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), n, r, 12);
const lathe = (pts) => new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 56);
const memo = (f) => { let v; return () => v || (v = f()); };

/* ---------- teeth ---------- */
const crownF = (x, y, z) => {
  const w = 1 + .1 * clamp((y - .1) * 1.4), X = x / w, Z = z / w; let d = box(X, y - .47, Z, .62, .5, .56, .36);
  for (const a of [-1, 1]) for (const b of [-1, 1]) d = smin(d, hypot(X - a * .29, (y - .83) * .95, Z - b * .25) - .255, .16);
  d = smax(d, -(cone(X, y, Z, [-.5, 1.17, 0], [.5, 1.17, 0], .13, .13)), .12); d = smax(d, -(cone(X, y, Z, [0, 1.19, -.46], [0, 1.19, .46], .12, .12)), .12);
  return smax(d, -(cone(X, y, Z, [0, .25, .78], [0, .85, .84], .12, .16)), .22);
};
const rootsF = (x, y, z) => min(cone(x, y, z, [-.28, .1, .12], [-.4, -1.35, .1], .33, .1), cone(x, y, z, [.28, .1, .12], [.36, -1.4, .06], .33, .1), cone(x, y, z, [0, .1, -.2], [.02, -1.2, -.34], .32, .1));
const molarF = (x, y, z) => smin(crownF(x, y, z), rootsF(x, y, z), .2);
const enamel = (x, y) => { const t = span(y, -.12, .12); return [mix(.93, .985, t), mix(.76, .975, t), mix(.52, .955, t)]; };
const molar = memo(() => solid(molarF, [-1, -1.65, -.95], [1, 1.35, .95], .04, enamel));
const crown = memo(() => solid((x, y, z) => smax(smax(crownF(x, y, z), .02 - y, .08), -cone(x, y, z, [0, -.3, 0], [0, .42, 0], .3, .2), .04), [-.9, -.15, -.85], [.9, 1.35, .85], .036, enamel));
const front = memo(() => solid((x, y, z) => { const t = clamp((y + .5) / 1), w = mix(.31, .385, t), d = mix(.25, .11, t), r = .17, q = abs(x) - w + r, u = abs(y) - .52 + r, f = hypot(max(q, 0), max(u, 0)) + min(max(q, u), 0) - r; return smin(smax(f, abs(z - .03 * sin(t * 3) + x * x * .35) - d, .16), cone(x, y, z, [0, -.35, 0], [0, -.7, -.03], .22, .16), .15); }, [-.5, -1.05, -.4], [.5, .65, .4], .035, () => [.985, .97, .945]));
const screw = memo(() => { const N = 220, M = 40, p = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const y = i / N, a = j / M * PI * 2, u = y * 11 - j / M, saw = abs(((u % 1) + 1) % 1 - .5) * 2, r = (y < .03 ? y / .03 : 1) * mix(.13, .24, y ** .6) + (y > .9 ? .035 : .075 * (saw ** 1.5) * clamp(y * 8)); p.push(cos(a) * r, y * 1.35, sin(a) * r); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; });
const post = memo(() => lathe([[0, .52], [.13, .52], [.16, .48], [.19, .12], [.27, .06], [.27, 0], [.2, -.04], [0, -.04]].reverse()));
function brush() {
  const g = new T.Group(), blue = mat(C.cobalt, { roughness: .25, clearcoat: 1 }), white = mat(0xffffff, { roughness: .6 }), pink = mat(C.coral, { roughness: .6 });
  add(g, tube([[-2.5, -.06, 0], [-1.6, .03, 0], [-.7, -.05, 0], [.1, 0, 0], [.6, .02, 0]], .1), blue).scale.set(1, 1, 1.35); add(g, new T.SphereGeometry(.1, 20, 14), blue, -2.5, -.06, 0).scale.z = 1.35;
  add(g, slab(.95, .13, .34, .06), blue, .98, .03, 0);
  const t = new T.CylinderGeometry(.036, .042, .3, 8); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) add(g, t, i % 4 === 1 ? pink : white, .6 + i * .095, .24, -.12 + j * .08); return g;
}

/* ---------- scenes ---------- */
let env; const stages = [], ui = window.clinic3d;
function base(o = {}) {
  const scene = new T.Scene(), root = new T.Group(); scene.environment = env; scene.add(root);
  const sun = new T.DirectionalLight(0xfff1e8, o.sun ?? 1.6); sun.position.set(...(o.from || [-4, 6, 6])); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = .03; const q = o.size || 3.5; Object.assign(sun.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: .5, far: 24 }); scene.add(sun);
  return { scene, root, cam: new T.PerspectiveCamera(o.fov || 28, 1, .1, 60) };
}
/* keeps a wx by wy area in view on any screen shape */
const fit = (cam, wx, wy) => { const t = Math.tan(cam.fov * PI / 360); return max(wy / 2 / t, wx / 2 / t / cam.aspect); };

const make = {
  hero() {
    const s = base({ from: [-5, 6, 7] }), big = new T.Group(); s.root.add(big); add(big, molar(), glossy());
    const b = brush(); b.scale.setScalar(.62); s.root.add(b);
    const im = new T.Group(); add(im, screw(), metal()); add(im, post(), metal(0xf0c9a0), 0, 1.4); im.scale.setScalar(.72); s.root.add(im);
    const cap = add(s.root, crown(), glossy()); cap.scale.setScalar(.42);
    const drops = [[-1.75, .85, .5, .16], [1.55, -1.3, .7, .2], [-1.2, -1.5, .9, .11], [2.05, .35, -.4, .12], [-.55, 1.75, -.6, .13], [1.1, 1.75, .3, .08]].map((d, i) => add(s.root, new T.SphereGeometry(d[3], 32, 24), i % 2 ? mat(C.cobalt, { roughness: .12, clearcoat: 1 }) : mat(0xffffff, { roughness: .03, transparent: true, opacity: .5, clearcoat: 1 }), d[0], d[1], d[2]));
    const home = drops.map((d) => d.position.clone());
    return { ...s, spin: big, tick(t) {
      const wide = s.cam.aspect > 1.15; s.cam.position.z = wide ? fit(s.cam, 0, 4.7) : fit(s.cam, 4.7, 4.3); s.root.position.x = wide ? 2.35 * s.cam.aspect * .47 : 0;
      const sc = calm ? 0 : clamp(scrollY / 700); big.rotation.set(.22 + sc * .5, -.45 + sin(t * .45) * .35 + sc * 1.3, -.12 + sin(t * .6) * .04); big.position.y = .1 + sin(t * .9) * .06;
      b.position.set(-.1, -1.62 + sin(t * .8) * .06, 1.05); b.rotation.set(.5, .25, .2 + sin(t * .7) * .04);
      im.position.set(1.62, .55 + sin(t * .75 + 1) * .09, .4); im.rotation.set(.3, t * .5, -.45); cap.position.set(-1.62, -.55 + sin(t * .85 + 2) * .08, .35); cap.rotation.set(.5, t * .35, .35);
      drops.forEach((d, i) => { d.position.y = home[i].y + sin(t * (.7 + i * .1) + i) * .1; });
    } };
  },

  care() {
    const s = base({ from: [-4, 7, 6] }), sets = {};
    { /* cleaning */
      const g = sets.clean = new T.Group(), geo = molar().clone(), P = geo.attributes.position, K = geo.attributes.color, b = brush(), foam = [], white = mat(0xffffff, { roughness: .1, clearcoat: 1 });
      add(g, geo, glossy({ roughness: .3 })); b.scale.setScalar(.8); g.add(b); for (let i = 0; i < 26; i++) { const a = i * 2.4; foam.push(add(g, new T.SphereGeometry(.05 + (i * 37 % 10) * .009, 14, 10), white, cos(a) * .5, 1.02 + (i * 53 % 10) * .02, .2 + sin(a) * .42)); }
      const noise = (x, y, z) => sin(x * 7 + sin(y * 5) * 1.5) * sin(y * 8 + z * 4) * .5 + sin(z * 9 + x * 5) * .3; let was = -1;
      g.userData.set = (v, t) => { if (abs(v - was) > .004) { was = v; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), c = enamel(x, y, z), d = clamp(noise(x, y, z) + 1.15 - abs(y - .3) * 1.1) * span(x * .5 + .5 + .25 - v * 1.6, 0, .22) * .85; K.setXYZ(i, mix(c[0], .62, d), mix(c[1], .42, d), mix(c[2], .16, d)); } K.needsUpdate = true; } const w = sin(t * 9) * (v > .02 && v < .98 && !calm ? .06 : 0); b.position.set(mix(-.75, .75, v) - .7 + w, 1.5 + (v > .97 ? (v - .97) * 8 : 0), .12); b.rotation.set(PI - .25, 0, .05); foam.forEach((f, i) => { const k = span(v, .05, .25) * (1 - span(v, .8, 1)); f.scale.setScalar(max(.001, k * (.7 + .3 * sin(t * 3 + i)))); f.position.x = mix(-.45, .45, v) + cos(i * 2.4) * .42; }); };
      g.userData.view = [.12, -.28, 3.9, 3.85, .1];
    }
    { /* braces */
      const g = sets.braces = new T.Group(), steel = metal(), rub = mat(C.coral, { roughness: .4 }), teeth = [], off = [.2, -.32, .34, -.18, .3, -.36, .24, -.3], tw = [.35, -.5, .45, -.25, .4, -.55, .5, -.3], up = [-.1, .16, -.14, .1, -.12, .18, -.08, .12];
      const at = (i) => { const a = (i - 3.5) * .3; return [sin(a) * 2.25, cos(a) * 1.9 - 1.75, a]; };
      add(g, solid((x, y, z) => { const a = clamp(Math.atan2(x / 2.25, (z + 1.75) / 1.9), -1.2, 1.2), X = sin(a) * 2.25, Z = cos(a) * 1.9 - 1.75; return box(hypot(x - X, z - Z), y + .64 - .07 * abs(sin((a / .3 + .0) * PI)), 0, .3, .36, .3, .22); }, [-2.6, -1.25, -1.6], [2.6, -.15, .7], .06), mat(0xf07c78, { roughness: .28, clearcoat: .8 }));
      for (let i = 0; i < 8; i++) { const o = new T.Group(), m = add(o, front(), glossy()), k = [1.02, 1, .86, .95, .95, .86, 1, 1.02][i]; m.scale.set(k * .96, i === 2 || i === 5 ? 1.0 : .95, 1); const br = new T.Group(); add(br, slab(.26, .24, .1, .05), steel); add(br, new T.TorusGeometry(.12, .026, 10, 28), rub, 0, 0, .06); br.position.set(0, .08, .26); o.add(br); g.add(o); teeth.push(o); }
      const wire = add(g, new T.BufferGeometry(), steel); let was = -1;
      g.userData.set = (v) => { if (abs(v - was) < .002) return; was = v; const e = 1 - ease(v), pts = []; teeth.forEach((o, i) => { const [x, z, a] = at(i); o.position.set(x + off[i] * .2 * e, up[i] * e, z + off[i] * .5 * e); o.rotation.set(0, a + tw[i] * .8 * e, off[i] * .6 * e); o.updateMatrix(); pts.push(new T.Vector3(0, .08, .335).applyMatrix4(o.matrix)); }); wire.geometry.dispose(); wire.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, .022, 8); };
      g.userData.view = [.16, 0, 5.1, 2.6, .12];
    }
    { /* implant */
      const g = sets.implant = new T.Group(), gum = mat(0xf58c88, { roughness: .3, clearcoat: .7, transparent: true, opacity: .55, depthWrite: false }), bone = mat(0xf4dcb8, { roughness: .8, transparent: true, opacity: .42, depthWrite: false });
      for (const x of [-1.35, 1.35]) add(g, molar(), glossy(), x, .05, 0); const h = new T.Group(); g.add(h);
      add(g, solid((x, y, z) => box(x, y + .28 - .05 * cos(x * 4.6), z, 2.2, .26, .8, .2), [-2.35, -.7, -1], [2.35, .2, 1], .07), gum).renderOrder = 2; add(g, solid((x, y, z) => box(x, y + 1.18, z, 2.2, .66, .78, .24), [-2.35, -2, -1], [2.35, -.4, 1], .08), bone).renderOrder = 1;
      const sc = add(g, screw(), metal(0xc6ccd6)), po = add(g, post(), metal(0xe8c090)), cr = add(g, crown(), glossy());
      g.userData.set = (v) => { const a = span(v, 0, .42), b = span(v, .4, .68), c = span(v, .66, 1); sc.position.y = mix(1.0, -1.42, a); sc.rotation.y = -a * 22; po.position.y = mix(1.7, -.08, b); cr.position.y = mix(2.3, -.08, c); po.visible = v > .4; cr.visible = v > .62; po.scale.setScalar(max(.01, span(v, .4, .46))); cr.scale.setScalar(max(.01, span(v, .62, .7)) * .98); };
      g.userData.view = [.1, -.32, 5.0, 4.7, .1];
    }
    { /* root canal */
      const g = sets.root = new T.Group(), shell = mat(0xfff4ea, { roughness: .12, clearcoat: 1, transparent: true, opacity: .34, depthWrite: false, side: T.DoubleSide }), pulp = mat(0xd8203a, { roughness: .35, clearcoat: .6 }), red = new T.Color(0xd8203a), fill = new T.Color(0xff9f6b);
      add(g, solid((x, y, z) => smin(egg(x, y - .42, z, .34, .24, .26), min(cone(x, y, z, [-.2, .35, .1], [-.38, -1.2, .1], .1, .035), cone(x, y, z, [.2, .35, .1], [.34, -1.24, .06], .1, .035), cone(x, y, z, [0, .35, -.1], [.02, -1.05, -.3], .1, .035)), .12), [-.65, -1.4, -.5], [.65, .85, .5], .03), pulp);
      add(g, molar(), shell).renderOrder = 3; const file = new T.Group(); add(file, new T.CylinderGeometry(.03, .008, 1.7, 10), metal(), 0, -.4); add(file, new T.CylinderGeometry(.11, .09, .4, 20), mat(C.coral, { clearcoat: 1 }), 0, .62); g.add(file); const cap = add(g, crown(), glossy()); 
      g.userData.set = (v, t) => { const w = span(v, .05, .25) * (1 - span(v, .5, .62)); file.position.set(-.25, mix(2.6, .55, w), .1); file.rotation.set(0, calm ? 0 : t * 4, -.11); file.visible = v < .62; pulp.color.copy(red).lerp(fill, span(v, .25, .62)); cap.position.y = mix(2.4, .05, span(v, .66, .98)); cap.scale.setScalar(max(.01, span(v, .62, .74)) * 1.05); };
      g.userData.view = [.14, -.35, 3.9, 3.9, .15];
    }
    Object.values(sets).forEach((g) => s.root.add(g)); let dir = 1;
    return { ...s, spin: s.root, tick(t, dt) {
      if (ui.play) { ui.v = clamp(ui.v + dir * dt * (dir > 0 ? .17 : .6)); if (ui.v >= 1 && (this.hold = (this.hold || 0) + dt) > 1.6) { dir = -1; this.hold = 0; } else if (ui.v <= 0) dir = 1; ui.show?.(); }
      for (const k in sets) sets[k].visible = k === ui.tab; const g = sets[ui.tab]; g.userData.set(ui.v, t); const [rx, ry, wx, wy, cy] = g.userData.view;
      s.root.rotation.set(rx, ry + (calm ? 0 : sin(t * .4) * .16), 0); s.cam.position.set(0, cy, fit(s.cam, wx, wy) + .6); s.cam.lookAt(0, cy, 0);
    } };
  },

  room() {
    const s = base({ sun: 2.3, from: [-6, 7, 5], size: 6, fov: 34 }), r = s.root, white = mat(0xffffff, { roughness: .35 }), blue = mat(C.cobalt, { roughness: .38, clearcoat: .5 }), steel = metal(), wall = mat(0xffbfb1, { roughness: .9 }), wood = mat(0xd99a6c, { roughness: .6 });
    add(r, new T.BoxGeometry(9, .1, 7), mat(0xf6efec, { roughness: .28, clearcoat: .5 }), 0, -.05, 0); add(r, new T.BoxGeometry(9, 4, .12), wall, 0, 2, -3.05); add(r, new T.BoxGeometry(.12, 4, 6), mat(0xffd5cb, { roughness: .9 }), 4.45, 2, -.1);
    add(r, new T.CylinderGeometry(1.35, 1.35, .05, 72), mat(C.coral, { roughness: .8 }), -.5, 2.05, -2.98).rotation.x = PI / 2;
    /* chair */
    const ch = new T.Group(); ch.position.set(-.35, 0, .35); ch.rotation.y = -.5; r.add(ch);
    add(ch, solid((x, y, z) => { const w = .4; const seat = box(x - .1, y - .82, z, .52, .1, w, .09), b = [x + .42, y - .85], ca = .86, sa = .51, back = box(b[0] * ca - b[1] * sa + .52, b[0] * sa + b[1] * ca, z, .62, .1, w - .03, .09), l = [x - .58, y - .8], leg = box(l[0] * .94 - l[1] * .34 - .48, l[0] * .34 + l[1] * .94, z, .55, .09, w - .07, .085); let d = smin(smin(seat, back, .14), leg, .12); return d; }, [-1.7, .3, -.55], [1.8, 1.75, .55], .042), blue);
    add(ch, slab(.36, .24, .4, .1), blue, -1.52, 1.62, 0).rotation.z = -.55; for (const z of [-.5, .5]) { add(ch, slab(.62, .08, .12, .04), white, -.12, 1.12, z); add(ch, new T.CylinderGeometry(.03, .03, .3, 14), steel, .02, .95, z); }
    add(ch, lathe([[0, 0], [.62, 0], [.62, .05], [.5, .1], [.2, .16], [.17, .7], [0, .7]]), white);
    /* lamp */
    add(ch, tube([[.75, .06, -1], [.75, 1.6, -1], [.7, 2.55, -.95], [.1, 2.85, -.6], [-.6, 2.72, -.2]], .045), white); add(ch, new T.CylinderGeometry(.26, .3, .08, 32), white, .75, .04, -1);
    const lamp = new T.Group(); lamp.position.set(-.75, 2.6, -.1); lamp.rotation.set(.12, 0, -.35); ch.add(lamp); add(lamp, slab(.72, .34, .1, .15), white).rotation.x = PI / 2; const glow = new T.MeshBasicMaterial({ color: new T.Color(3, 2.8, 2.5) }); for (const x of [-.2, 0, .2]) { const d = add(lamp, new T.CylinderGeometry(.075, .075, .02, 24), glow, x, -.06, 0); d.castShadow = false; }
    const spot = new T.SpotLight(0xffe9d2, 14, 5, .5, .7); spot.position.set(-.75, 2.55, -.1); spot.target.position.set(-1.1, 1.1, 0); ch.add(spot, spot.target);
    /* instrument tray */
    add(ch, tube([[.75, 1.1, -.98], [.6, 1.18, -.7], [.35, 1.2, -.62]], .03, 24), white); add(ch, slab(.7, .42, .05, .08), white, .2, 1.23, -.72).rotation.x = -PI / 2; for (let i = 0; i < 4; i++) { const p = add(ch, new T.CylinderGeometry(.016, .022, .32, 10), i % 2 ? steel : blue, -.02 + i * .14, 1.28, -.72); p.rotation.x = 1.4; }
    /* screen with a drawn X-ray */
    const c = document.createElement('canvas'); c.width = 512; c.height = 300; const k = c.getContext('2d'); k.fillStyle = '#0b1433'; k.fillRect(0, 0, 512, 300); for (const up of [1, -1]) for (let i = 0; i < 10; i++) { const x = 46 + i * 46.5, y = 150 + up * (16 + 14 * sin(i / 9 * PI)); k.fillStyle = `rgba(210,226,255,${i === 6 && up > 0 ? 1 : .75})`; k.beginPath(); k.roundRect(x - 18, up > 0 ? y : y - 44, 36, 44, 11); k.fill(); k.fillStyle = 'rgba(160,185,240,.45)'; k.beginPath(); k.moveTo(x - 14, y + up * 42); k.lineTo(x - 5, y + up * 100); k.lineTo(x + 5, y + up * 100); k.lineTo(x + 14, y + up * 42); k.fill(); } k.strokeStyle = '#ff7f69'; k.lineWidth = 5; k.beginPath(); k.arc(325, 200, 42, 0, 7); k.stroke();
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const mon = new T.Group(); mon.position.set(1.75, 2.05, -2.55); mon.rotation.y = -.28; r.add(mon); add(mon, slab(1.7, 1.04, .08, .06), mat(0x1a1420, { roughness: .3 })); const sc = add(mon, new T.PlaneGeometry(1.58, .92), new T.MeshBasicMaterial({ map: tx }), 0, 0, .05); sc.castShadow = false; add(mon, new T.CylinderGeometry(.04, .04, .5, 12), steel, 0, 0, -.25).rotation.x = PI / 2;
    /* cabinets, sink, jars */
    for (let i = 0; i < 4; i++) { add(r, slab(.98, .84, .7, .05), white, .55 + i * 1.0, .46, -2.6); add(r, slab(.4, .03, .04, .014), steel, .55 + i * 1.0, .74, -2.23); } add(r, slab(4.15, .08, .8, .03), wood, 2.05, .93, -2.58);
    add(r, lathe([[0, .02], [.2, .02], [.27, .12], [.3, .13], [.3, .15], [.26, .15], [.18, .05], [0, .05]]), white, 3.3, .97, -2.55); add(r, tube([[3.3, .97, -2.85], [3.3, 1.4, -2.85], [3.3, 1.45, -2.7], [3.3, 1.32, -2.62]], .028, 30), steel);
    for (let i = 0; i < 3; i++) { add(r, new T.CylinderGeometry(.09, .09, .22, 24), mat([C.coral, 0xffffff, C.cobalt][i], { roughness: .15, clearcoat: 1 }), .3 + i * .24, 1.08, -2.6); add(r, new T.CylinderGeometry(.095, .095, .03, 24), steel, .3 + i * .24, 1.2, -2.6); }
    const model = add(r, molar(), glossy(), 2.55, 1.25, -2.5); model.scale.setScalar(.2);
    /* stool and plant */
    const st = new T.Group(); st.position.set(-1.9, 0, 1.35); r.add(st); add(st, lathe([[0, .56], [.27, .56], [.31, .6], [.31, .65], [.25, .69], [0, .69]]), mat(C.coral, { roughness: .4, clearcoat: .5 })); add(st, new T.CylinderGeometry(.035, .035, .5, 14), steel, 0, .32); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2, l = add(st, slab(.34, .04, .06, .015), steel, cos(a) * .17, .08, sin(a) * .17); l.rotation.y = -a; add(st, new T.SphereGeometry(.045, 14, 10), blue, cos(a) * .33, .045, sin(a) * .33); }
    const pl = new T.Group(); pl.position.set(-3.45, 0, -2.3); r.add(pl); add(pl, lathe([[0, 0], [.24, 0], [.33, .55], [.3, .55], [.28, .48], [0, .48]]), white); const leaf = new T.SphereGeometry(1, 24, 32), green = mat(0x2f7d4f, { roughness: .45, side: T.DoubleSide }); { const p = leaf.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) * .55 + .55; p.setXYZ(i, p.getX(i) * .17, y, p.getZ(i) * .018 + .2 * y * y - abs(p.getX(i)) * -.05); } leaf.computeVertexNormals(); }
    for (let i = 0; i < 13; i++) { const l = add(pl, leaf, green, 0, .46, 0); l.rotation.set(.28 + (i % 3) * .22, i * 2.4, 0, 'YXZ'); l.scale.setScalar(.8 + (i % 4) * .14); }
    const views = { all: [-.2, 1.25, -.5, 8.6, 4.7, -.28, .24], chair: [-.6, 1.25, .3, 4.0, 3.0, -.55, .26], screen: [1.5, 1.75, -2.2, 3.4, 2.6, -.05, .1], wash: [2.6, 1.15, -2.2, 3.0, 2.0, -.2, .2] }; let now = views.all.slice();
    return { ...s, orbit: true, tick(t, dt) { const to = views[ui.spot] || views.all, f = calm ? 1 : 1 - Math.exp(-dt * 2.6); now = now.map((v, i) => mix(v, to[i], f)); const d = min(fit(s.cam, s.cam.aspect < 1.2 ? now[3] * .68 : now[3], now[4]), 15), a = clamp(now[5] + (calm ? 0 : sin(t * .28) * .14) + this.yaw, -.95, .35), e = clamp(now[6] + this.pitch * .6, .04, .8); s.cam.position.set(now[0] + sin(a) * cos(e) * d, now[1] + sin(e) * d, now[2] + cos(a) * cos(e) * d); s.cam.lookAt(now[0], now[1], now[2]); } };
  },

  doctor() {
    const s = base({ from: [-3, 5, 6], sun: 1.5 }), r = s.root, skin = mat(0xb9774f, { roughness: .5, sheen: .4, sheenColor: new T.Color(0xff9a76) }), hair = mat(0x1c1216, { roughness: .42, clearcoat: .3 }), coat = mat(0xffffff, { roughness: .62 }), scrub = mat(C.cobalt, { roughness: .7 }), dark = mat(0x140c10, { roughness: .1, clearcoat: 1 }), steel = metal();
    const headF = (x, y, z) => { let d = smin(egg(x, y - 1.6, z, .43, .47, .44), egg(x, y - 1.36, z - .07, .33, .3, .34), .12); d = smin(d, cone(x, y, z, [0, 1.52, .43], [0, 1.44, .5], .035, .062), .06); return smin(d, min(egg(abs(x) - .44, y - 1.5, z, .065, .11, .07)), .04); };
    const head = new T.Group(); head.position.y = 0; r.add(head); add(head, solid(headF, [-.6, .98, -.55], [.6, 2.15, .65], .03), skin); add(r, new T.CylinderGeometry(.17, .21, .5, 32), skin, 0, 1.02, -.03);
    add(head, solid((x, y, z) => { let d = egg(x, y - 1.7, z + .05, .49, .47, .49); d = smax(d, -box(x - .02, y - 1.38 + x * .12, z - .5, .4, .4, .42, .2), .07); d = smax(d, 1.42 - y + max(0, z) * .1, .06); return smin(d, cone(x, y, z, [-.26, 2.0, .3], [.32, 1.94, .34], .13, .07), .12); }, [-.65, 1.3, -.65], [.65, 2.3, .65], .032), hair);
    const Z = (f, x, y) => { let z = 1; for (let i = 0; i < 60; i++) z -= max(f(x, y, z) * .8, .0005); return z; };
    const lids = []; for (const q of [-1, 1]) { const x = q * .155, z = Z(headF, x, 1.58), e = add(head, new T.SphereGeometry(.05, 24, 18), dark, x, 1.58, z); e.scale.set(.85, 1.1, .5); lids.push(e); add(head, new T.SphereGeometry(.013, 10, 8), new T.MeshBasicMaterial({ color: 0xffffff }), x + .016, 1.602, z + .026); add(head, tube([-.075, 0, .075].map((d) => [x + d, 1.735 - abs(d) * .25 + d * q * -.15, Z(headF, x + d, 1.73) + .008]), .016, 16), hair); add(head, new T.TorusGeometry(.12, .012, 12, 48), steel, x, 1.575, z + .055).rotation.y = q * .16; add(head, tube([[q * .272, 1.59, z + .02], [q * .4, 1.59, .2], [q * .46, 1.57, .0]], .01, 20), steel); }
    add(head, tube([[-.04, 1.59, .5], [0, 1.605, .51], [.04, 1.59, .5]], .011, 10), steel); add(head, tube([-.13, -.07, 0, .07, .13].map((x) => [x, 1.29 + x * x * 2.6, Z(headF, x, 1.29) + .003]), .015, 24), mat(0x7a2f2c, { roughness: .4 }));
    const body = (g) => (x, y, z) => { const w = mix(.42, .56, span(y, -.5, .6)); let d = box(x, y - .1, z, w + g, .78 + g, .27 + g, .22); return smin(d, cone(abs(x), y, z, [.12, .84, -.02], [.5, .66, 0], .13 + g, .16 + g), .14); };
    add(r, solid(smaxed(body(0)), [-.8, -1, -.5], [.8, 1.1, .5], .036), scrub); function smaxed(f) { return (x, y, z) => smax(f(x, y, z), -(hypot(x, y - .98, z - .16) - .2), .04); }
    add(r, solid((x, y, z) => smax(smax(body(.045)(x, y, z), z > 0 ? .33 * (y + .12) - abs(x) + .012 : -1, .02), -(hypot(x, y - 1.05, z) - .27), .03), [-.85, -1, -.5], [.85, 1.1, .5], .028), coat);
    add(r, slab(.24, .03, .02, .008), mat(0xdfe3ec), .33, .3, .33); add(r, new T.CylinderGeometry(.016, .016, .2, 10), blueInk(), .3, .36, .335); function blueInk() { return mat(C.coral, { clearcoat: 1 }); }
    const arm = (f, lo, hi, m, p) => add(p, solid(f, lo, hi, .036), m); arm((x, y, z) => smin(cone(x, y, z, [.62, .6, 0], [.78, -.1, .02], .17, .14), cone(x, y, z, [.78, -.1, .02], [.66, -.85, .22], .14, .12), .06), [.35, -1.05, -.25], [1.05, .85, .45], coat, r);
    arm((x, y, z) => cone(x, y, z, [-.62, .6, 0], [-.92, .06, .1], .17, .14), [-1.15, -.2, -.25], [-.35, .85, .35], coat, r); const fore = new T.Group(); fore.position.set(-.92, .06, .1); r.add(fore); arm((x, y, z) => cone(x, y, z, [0, 0, 0], [-.12, .56, .2], .145, .125), [-.3, -.2, -.2], [.2, .75, .4], coat, fore);
    const hand = arm((x, y, z) => { let d = egg(x, y - .14, z, .115, .15, .06); [[-.085, .4], [-.03, .45], [.03, .43], [.08, .37]].forEach(([a, b]) => { d = smin(d, cone(x, y, z, [a * .8, .2, 0], [a * 1.35, b, .01], .036, .028), .03); }); return smin(smin(d, cone(x, y, z, [.07, .08, 0], [.19, .24, .03], .04, .031), .04), cone(x, y, z, [0, 0, 0], [0, -.12, -.02], .075, .08), .06); }, [-.25, -.25, -.12], [.3, .55, .14], skin, fore); hand.position.set(-.145, .7, .25);
    add(r, tube([[-.2, .98, -.14], [-.27, .86, .14], [-.23, .5, .36], [-.02, .22, .4], [.17, .42, .38], [.27, .84, .16], [.2, .98, -.14]], .02, 90), dark); add(r, tube([[-.02, .22, .4], [-.03, .06, .4]], .02, 8), dark); add(r, new T.CylinderGeometry(.075, .075, .04, 32), steel, -.03, 0, .39).rotation.x = PI / 2;
    return { ...s, look: true, tick(t) { const p = this; r.rotation.y = -.12 + p.yaw * .5; head.rotation.y = p.mx * .3; head.rotation.x = 0; const w = calm ? 0 : sin(t * 3.4) * .16 * (sin(t * .7) > -.2 ? 1 : 0); fore.rotation.z = -.05 + w; const bl = !calm && t % 4 < .13 ? .12 : 1; lids.forEach((e) => { e.scale.y = 1.1 * bl; }); r.position.y = calm ? 0 : sin(t * 1.3) * .012; const d = fit(s.cam, 2.5, 2.72), y = -.36 + d * Math.tan(s.cam.fov * PI / 360); s.cam.position.set(0, y, d); s.cam.lookAt(0, y, 0); } };
  },
};

/* ---------- running it ---------- */
function fail() { document.documentElement.classList.add('no3d'); }
function run() {
  let gl; try { gl = new T.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' }); } catch { return fail(); }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.32; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.setScissorTest(true);
  { const e = new T.Scene(), lit = (c, k, a, b, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); }; e.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: 0xa89a98, side: T.BackSide }))); lit(0xffffff, 7, 7, 5, -6, 6, 5); lit(0xfff0ea, 3.5, 3, 9, 8, 2, 4); lit(0xffb7a8, 2, 9, 5, 0, -8, 3); lit(0xffffff, 4, 8, 2, 0, 5, -8); const p = new T.PMREMGenerator(gl); env = p.fromScene(e, .03).texture; }
  let W = 0, H = 0, clock = 0, last = 0, slow = 16, q = 1; /* q drops on weak devices */
  document.querySelectorAll('canvas[data-scene]').forEach((cv) => {
    const st = { cv, two: cv.getContext('2d'), on: false, yaw: 0, pitch: 0, mx: 0, vx: 0 }; stages.push(st);
    new IntersectionObserver((l) => { st.on = l.at(-1).isIntersecting; }, { rootMargin: '120px' }).observe(cv);
    let x, y; cv.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; cv.setPointerCapture(e.pointerId); st.drag = true; });
    cv.addEventListener('pointermove', (e) => { if (!st.drag) return; const dx = e.clientX - x, dy = e.clientY - y; x = e.clientX; y = e.clientY; const k = cv.dataset.scene === 'room' ? -.004 : .009; st.vx = dx * k; st.yaw += dx * k; st.pitch = clamp(st.pitch + dy * abs(k), -.7, .7); });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => { st.drag = false; });
  });
  addEventListener('pointermove', (e) => { const m = e.clientX / innerWidth * 2 - 1; stages.forEach((s) => { s.want = m; }); }, { passive: true });
  function frame(ms) {
    requestAnimationFrame(frame); const dt = min((ms - last) / 1000, .05); last = ms; clock += dt; if (document.hidden) return;
    slow = mix(slow, dt * 1000, .04); if (slow > 30 && q > .5) { q *= .8; slow = 16; } const real = devicePixelRatio || 1, dpr = (real < 1.5 ? 2 : min(real, 2)) * q; let built = false;
    for (const s of stages) {
      if (!s.on) continue; const w = Math.round(s.cv.clientWidth * dpr), h = Math.round(s.cv.clientHeight * dpr); if (!w || !h) continue;
      if (!s.scene) { if (built) continue; built = true; slow = 0; try { Object.assign(s, make[s.cv.dataset.scene]()); s.cv.classList.add('ready'); } catch (e) { console.error(e); s.on = false; fail(); continue; } }
      if (w > W || h > H) { W = max(W, w); H = max(H, h); gl.setSize(W, H, false); } if (s.cv.width !== w || s.cv.height !== h) { s.cv.width = w; s.cv.height = h; }
      if (!s.drag) { s.yaw += s.vx; s.vx *= .94; if (s.orbit || s.look) s.yaw *= .985; s.pitch *= .97; } s.mx += ((s.want || 0) - s.mx) * .06; s.yaw = s.orbit ? clamp(s.yaw, -.6, .6) : s.yaw;
      s.cam.aspect = w / h; s.tick(calm ? 1.2 : clock, dt); if (s.spin) { s.spin.rotation.y += s.yaw + (calm ? 0 : s.mx * .12); s.spin.rotation.x += s.pitch; } s.cam.updateProjectionMatrix();
      gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.clear(); gl.render(s.scene, s.cam); s.two.clearRect(0, 0, w, h); s.two.drawImage(gl.domElement, 0, H - h, w, h, 0, 0, w, h);
    }
  }
  requestAnimationFrame(frame);
}
if (T) run(); else fail();
}
