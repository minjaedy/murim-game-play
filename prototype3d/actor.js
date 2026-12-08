import * as THREE from './vendor/three.module.js';

// A self-contained articulated character for the 3D combat prototype.
// Metres, Y up, forward +Z. The game owns root.position/root.rotation.
// The garment panels are rigid pieces; no whole-body image deformation is used.
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const DOWN = V(0, -1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => (t = clamp(t, 0, 1), t * t * (3 - 2 * t));
const finite = (v, fallback = 0) => Number.isFinite(v) ? v : fallback;

function ringGeometry(rings, sides = 24) {
  // Arms and boots are specified down the joint's -Y axis. Normalise the ring
  // order so those surfaces have the same outward winding as the rising torso.
  rings = [...rings].sort((a, b) => a[0] - b[0]);
  const positions = [], uvs = [], indices = [];
  for (let j = 0; j < rings.length; j++) {
    const [y, rx, rz, z = 0] = rings[j];
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2;
      positions.push(Math.sin(a) * rx, y, Math.cos(a) * rz + z);
      uvs.push(i / sides, j / (rings.length - 1));
      if (j && i) {
        const b = j * (sides + 1) + i;
        indices.push(b, b - 1, b - sides - 2, b, b - sides - 2, b - sides - 1);
      }
    }
  }
  for (const j of [0, rings.length - 1]) {
    const base = positions.length / 3;
    positions.push(0, rings[j][0], rings[j][3] || 0);
    uvs.push(.5, .5);
    for (let i = 0; i < sides; i++) {
      const a = j * (sides + 1) + i;
      if (j === 0) indices.push(base, a + 1, a);
      else indices.push(base, a, a + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function panelGeometry(width, length, flare = 1.2, depth = .014, curve = .018) {
  // A lightly folded, thick, tapered fabric panel. Its top edge is the hinge.
  const p = [], ix = [], uv = [];
  const rows = 8, cols = 8;
  for (let face = 0; face < 2; face++) {
    for (let row = 0; row <= rows; row++) {
      const t = row / rows, w = width * (1 + (flare - 1) * t);
      for (let col = 0; col <= cols; col++) {
        const u = col / cols, x = (u - .5) * w;
        p.push(x, -length * t, Math.cos((u - .5) * Math.PI * 2) * curve * (.35 + t * .65) + (face ? -depth : 0));
        uv.push(u, 1 - t);
        if (row && col) {
          const n = face * (rows + 1) * (cols + 1) + row * (cols + 1) + col;
          if (!face) ix.push(n, n - cols - 2, n - 1, n, n - cols - 1, n - cols - 2);
          else ix.push(n, n - 1, n - cols - 2, n, n - cols - 2, n - cols - 1);
        }
      }
    }
  }
  const count = (rows + 1) * (cols + 1);
  const stitch = (a, b) => ix.push(a, b, b + count, a, b + count, a + count);
  for (let c = 0; c < cols; c++) {
    stitch(c + 1, c);
    stitch(rows * (cols + 1) + c, rows * (cols + 1) + c + 1);
  }
  for (let r = 0; r < rows; r++) {
    stitch(r * (cols + 1), (r + 1) * (cols + 1));
    stitch((r + 1) * (cols + 1) + cols, r * (cols + 1) + cols);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  return g;
}

function outlineGeometry(points, depth = .008, bevel = .002) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth, steps: 1, bevelEnabled: bevel > 0,
    bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 6,
  });
}

function hairLock(points, width, thickness, segments = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => V(...p)));
  const p = [], uv = [], ix = [], sides = 6;
  for (let j = 0; j <= segments; j++) {
    const t = j / segments, c = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    const side = V(0, 0, 1).cross(tangent).normalize();
    if (side.lengthSq() < .01) side.set(1, 0, 0);
    const normal = tangent.clone().cross(side).normalize();
    const taper = Math.pow(Math.max(.002, Math.sin(Math.PI * (.12 + .88 * t))), .7);
    for (let k = 0; k <= sides; k++) {
      const a = k / sides * Math.PI * 2;
      const q = c.clone().addScaledVector(side, Math.cos(a) * width * taper).addScaledVector(normal, Math.sin(a) * thickness * taper);
      p.push(q.x, q.y, q.z); uv.push(k / sides, t);
      if (j && k) {
        const n = j * (sides + 1) + k;
        ix.push(n, n - 1, n - sides - 2, n, n - sides - 2, n - sides - 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix); g.computeVertexNormals();
  return g;
}

function sampleFrames(frames, t) {
  if (t <= frames[0].t) return { ...frames[0] };
  let b = frames.findIndex(f => f.t >= t);
  if (b < 0) return { ...frames[frames.length - 1] };
  const a = frames[b - 1], next = frames[b];
  const u = smooth((t - a.t) / (next.t - a.t));
  const out = {};
  for (const key of Object.keys(a)) {
    if (Array.isArray(a[key])) out[key] = a[key].map((v, i) => v + (next[key][i] - v) * u);
    else out[key] = a[key] + (next[key] - a[key]) * u;
  }
  return out;
}

const REST = {
  body: [0, 0, 0, -.08], // pelvis drop, chest pitch, chest yaw, chest roll
  rh: [-.29, 1.10, .29], lh: [.29, 1.12, .08],
  blade: [-.24, .47, .85],
  rf: [-.125, .075, -.11], lf: [.13, .075, .15],
};
const frame = (t, values = {}) => ({ t, ...REST, ...values });
const MOTIONS = {
  slash: [
    frame(0),
    frame(.22, { body: [-.035, -.04, -.40, -.06], rh: [-.37, 1.56, -.035], lh: [.34, 1.23, .13], blade: [-.18, .94, -.29] }),
    frame(.37, { body: [-.045, .05, -.22, -.06], rh: [-.24, 1.60, .14], lh: [.35, 1.24, .02], blade: [-.32, .86, -.35] }),
    frame(.53, { body: [-.08, .14, .46, .03], rh: [.20, 1.12, .37], lh: [.32, 1.30, -.17], blade: [.76, -.49, .43], lf: [.15, .075, .26] }),
    frame(.64, { body: [-.06, .10, .56, .05], rh: [.22, 1.01, .27], lh: [.31, 1.26, -.12], blade: [.88, -.33, .35], lf: [.15, .075, .24] }),
    frame(.83, { body: [-.015, .025, .18, -.04], rh: [-.10, 1.07, .36], lh: [.28, 1.16, .04], blade: [.30, .12, .94] }),
    frame(1),
  ],
  thrust: [
    frame(0),
    frame(.23, { body: [-.045, -.025, -.30, -.06], rh: [-.33, 1.29, -.04], lh: [.34, 1.29, .17], blade: [.08, .035, 1], rf: [-.14, .075, -.16] }),
    frame(.34, { body: [-.055, .02, -.22, -.04], rh: [-.30, 1.28, -.02], lh: [.34, 1.31, .12], blade: [.10, .025, 1], rf: [-.14, .075, -.18] }),
    frame(.46, { body: [-.09, .14, .25, .04], rh: [-.09, 1.31, .57], lh: [.28, 1.22, -.19], blade: [.025, .02, 1], lf: [.14, .075, .31], rf: [-.13, .075, -.22] }),
    frame(.60, { body: [-.065, .09, .20, .01], rh: [-.10, 1.31, .50], lh: [.31, 1.24, -.12], blade: [.045, .01, 1], lf: [.14, .075, .25] }),
    frame(.82, { body: [-.02, 0, -.13, -.04], rh: [-.25, 1.22, .21], lh: [.31, 1.21, .09], blade: [-.10, .18, .97] }),
    frame(1),
  ],
  guard: [
    frame(0),
    frame(.20, { body: [-.07, .03, -.12, -.03], rh: [-.16, 1.37, .37], lh: [.21, 1.28, .24], blade: [.69, .70, .20], rf: [-.16, .075, -.14], lf: [.17, .075, .18] }),
    frame(.65, { body: [-.075, .025, -.12, -.03], rh: [-.16, 1.37, .37], lh: [.21, 1.28, .24], blade: [.69, .70, .20], rf: [-.16, .075, -.14], lf: [.17, .075, .18] }),
    frame(1),
  ],
  dodge: [
    frame(0),
    frame(.25, { body: [-.16, .19, -.25, -.25], rh: [-.30, 1.17, .29], lh: [.26, 1.33, .25], blade: [-.48, .20, .86], rf: [-.26, .075, -.16], lf: [.22, .075, .13] }),
    frame(.52, { body: [-.20, .24, -.32, -.30], rh: [-.32, 1.13, .28], lh: [.23, 1.26, .22], blade: [-.53, .16, .83], rf: [-.30, .075, -.15], lf: [.24, .075, .16] }),
    frame(.78, { body: [-.07, .08, -.13, -.09], rh: [-.29, 1.10, .29], lh: [.28, 1.18, .13], blade: [-.33, .31, .88] }),
    frame(1),
  ],
  hit: [
    frame(0),
    frame(.25, { body: [-.08, -.18, .20, .10], rh: [-.34, 1.12, .18], lh: [.34, 1.22, .01], blade: [-.44, .27, .85] }),
    frame(.60, { body: [-.06, -.09, .12, .05], rh: [-.34, 1.10, .21], lh: [.33, 1.18, .03], blade: [-.37, .34, .86] }),
    frame(1),
  ],
  dead: [
    frame(0),
    frame(.45, { body: [-.055,-.12,.05,.04], rh: [-.40,1.03,.08], lh: [.35,1.12,.06], blade: [-.39,-.87,.07] }),
    frame(1, { body: [-.04,-.10,0,0], rh: [-.40,.99,.025], lh: [.34,1.05,-.025], blade: [-.40,-.91,-.035] }),
  ],
};

export function createFighter({ enemy = false } = {}) {
  const root = new THREE.Group();
  root.name = enemy ? 'grey-swordsman' : 'heavenly-demon';
  const rig = new THREE.Group();
  rig.name = 'articulated-rig';
  rig.scale.setScalar(1.1); // 1.85 m to the crown, with the boot sole on Y=0.
  root.add(rig);
  const geometries = new Set(), materials = new Set();
  const material = (color, roughness = .65, metalness = 0, more = {}) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
    materials.add(m); return m;
  };
  const cloth = material(enemy ? 0x3c434c : 0x8c182c, .79);
  const brightCloth = material(enemy ? 0x64707c : 0xb92b3c, .72);
  const shadowCloth = material(enemy ? 0x171c26 : 0x0c101c, .82);
  const leather = material(0x10131b, .4, .12);
  const seam = material(enemy ? 0x84959b : 0x56101f, .65);
  const gold = material(enemy ? 0x88959c : 0xb18d62, .3, .72);
  const steel = material(0x101c29, .23, .85);
  const cuttingEdge = material(enemy ? 0xa3bdc8 : 0xc0d0d7, .18, .88);
  const bladeMark = material(enemy ? 0x688799 : 0x8f313c, .32, .60);
  const skin = material(enemy ? 0xaaa8a0 : 0xe0baa2, .68);
  const skinShade = material(enemy ? 0x7a7c7b : 0xa77a69, .72);
  const hairMat = material(enemy ? 0x181d25 : 0x0b101d, .36, .12);
  const hairLight = material(enemy ? 0x26323b : 0x202734, .42, .1);
  const ink = material(0x080b12, .56);
  const ivory = material(enemy ? 0xbeb8aa : 0xd8d3c6, .69);
  const eyeWhite = material(0xe4dbd3, .35);
  const iris = material(enemy ? 0x8a99a8 : 0x7d1c27, .28, 0, { emissive: enemy ? 0x26343b : 0x450008, emissiveIntensity: .16 });

  const mesh = (parent, geometry, mat, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) => {
    geometries.add(geometry);
    const o = new THREE.Mesh(geometry, mat);
    o.position.set(...position); o.rotation.set(...rotation); o.scale.set(...scale);
    o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  };
  const box = (parent, size, mat, pos, rot) => mesh(parent, new THREE.BoxGeometry(...size, 1, 1, 1), mat, pos, rot);
  const orb = (parent, size, mat, pos, rot) => mesh(parent, new THREE.SphereGeometry(1, 20, 12), mat, pos, rot, size);
  const tube = (parent, pts, radius, mat, segments = 20) => mesh(parent,
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), segments, radius, 6, false), mat);
  const group = (parent, name, pos = [0, 0, 0]) => {
    const g = new THREE.Group(); g.name = name; g.position.set(...pos); parent.add(g); return g;
  };

  // Merge fixed parts of the same material in their local group. Moving joints
  // remain separate; this keeps the character comfortably below 100 draw calls.
  function batch(parent) {
    const byMaterial = new Map();
    for (const child of [...parent.children]) if (child.isMesh && !Array.isArray(child.material)) {
      if (!byMaterial.has(child.material)) byMaterial.set(child.material, []);
      byMaterial.get(child.material).push(child);
    }
    for (const [mat, children] of byMaterial) {
      if (children.length < 2) continue;
      const pos = [], norm = [], uv = [];
      for (const child of children) {
        child.updateMatrix();
        const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
        g.applyMatrix4(child.matrix);
        pos.push(...g.getAttribute('position').array);
        norm.push(...g.getAttribute('normal').array);
        const a = g.getAttribute('uv');
        if (a) uv.push(...a.array); else for (let i = 0; i < g.getAttribute('position').count; i++) uv.push(0, 0);
        g.dispose(); parent.remove(child);
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      merged.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      mesh(parent, merged, mat);
    }
  }

  const torso = group(rig, 'torso', [0, .97, 0]);
  mesh(torso, ringGeometry([
    [-.07, .155, .102], [.06, .153, .101], [.20, .181, .122],
    [.33, .221, .118], [.40, .202, .10], [.445, .105, .072],
  ]), cloth);
  // Under-tunic, cross collar and restrained metal fasteners.
  mesh(torso, outlineGeometry([[-.098, .438], [0, .315], [.10, .438], [.058, .465], [-.055, .465]], .006, .001), ivory, [0, 0, .085]);
  mesh(torso, outlineGeometry([[-.115, .452], [-.067, .46], [.113, .16], [.068, .135]], .008, .002), shadowCloth, [0, 0, .115]);
  mesh(torso, outlineGeometry([[.11, .45], [.062, .46], [-.13, .12], [-.084, .10]], .009, .002), shadowCloth, [0, 0, .123]);
  tube(torso, [[.081, .443, .136], [.015, .325, .143], [-.102, .123, .137]], .003, gold, 14);
  // A fitted belt, not a bulky armour corset.
  mesh(torso, ringGeometry([[-.045, .162, .111], [.025, .165, .115], [.073, .159, .112]], 28), leather);
  for (const y of [-.030, .057]) mesh(torso, ringGeometry([[y, .165, .114], [y + .006, .166, .115]], 28), seam);
  mesh(torso, new THREE.TorusGeometry(.029, .006, 6, 16), gold, [0, .017, .123]);
  mesh(torso, outlineGeometry([[-.014, -.012], [0, -.023], [.014, -.012], [.012, .011], [0, .021], [-.012, .011]], .006, .002), shadowCloth, [0, .017, .129]);
  tube(torso, [[.072, .023, .132], [.098, -.055, .141], [.091, -.145, .138]], .006, brightCloth, 12);
  const tassel = group(torso, 'belt-tassel', [.091, -.143, .14]);
  mesh(tassel, ringGeometry([[0, .009, .009], [-.064, .015, .011], [-.075, .008, .007]], 8), brightCloth);
  mesh(tassel, new THREE.TorusGeometry(.011, .003, 5, 12), gold, [0, .006, 0]);

  // Black dragon embroidery follows the chest as a rigid decorative layer.
  const dragon = [[.142,.342,.12],[.162,.32,.129],[.143,.287,.137],[.088,.275,.145],[.066,.247,.145],[.095,.211,.143],[.128,.187,.137],[.122,.147,.133],[.075,.126,.137]];
  tube(torso, dragon, .006, shadowCloth, 28);
  tube(torso, [[.14,.342,.126],[.113,.36,.124],[.082,.343,.129],[.102,.328,.134],[.132,.332,.129]], .005, shadowCloth, 12);
  tube(torso, [[.107,.355,.128],[.10,.383,.115],[.087,.373,.117]], .003, gold, 8);
  tube(torso, [[.14,.286,.142],[.163,.273,.139],[.179,.282,.134]], .003, shadowCloth, 8);
  batch(torso);

  const pelvis = group(rig, 'pelvis', [0, .97, 0]);
  mesh(pelvis, ringGeometry([[-.13, .16, .10], [-.03, .16, .105], [.02, .15, .10]]), shadowCloth);
  const panels = [];
  function coatPanel(name, x, z, width, length, yaw, mat = cloth) {
    const g = group(pelvis, name, [x, -.015, z]);
    g.rotation.y = yaw;
    mesh(g, panelGeometry(width, length, 1.32, .014), mat);
    // Narrow dark edging remains stitched to each panel.
    for (const side of [-1, 1]) {
      tube(g, [[side*width*.49, 0, .01], [side*width*.57, -length*.5, .005], [side*width*.65, -length, -.014]], .007, shadowCloth, 12);
    }
    tube(g, [[-width*.63,-length,.002],[0,-length-.006,.018],[width*.63,-length,.002]], .006, shadowCloth, 12);
    batch(g); panels.push({ g, yaw, front: z > 0, side: Math.sign(x) }); return g;
  }
  const frontLeft = coatPanel('left-front-robe', .105, .105, .18, .59, -.07, brightCloth);
  const frontRight = coatPanel('right-front-robe', -.105, .105, .18, .64, .07, cloth);
  coatPanel('left-side-robe', .16, -.02, .17, .62, 1.12, cloth);
  coatPanel('right-side-robe', -.16, -.02, .17, .62, -1.12, cloth);
  coatPanel('back-robe', 0, -.11, .27, .67, Math.PI, shadowCloth);
  // Small sweeping embroidery on the final robe, not a screen-space sticker.
  tube(frontRight, [[-.045,-.15,.012],[.045,-.24,.012],[.045,-.32,.012],[-.045,-.40,.01],[-.035,-.49,.006],[.06,-.55,0]], .004, gold, 26);
  tube(frontRight, [[-.034,-.40,.012],[.018,-.39,.017],[.055,-.42,.01]], .003, shadowCloth, 12);
  batch(frontRight);

  const neck = group(torso, 'neck', [0, .445, 0]);
  mesh(neck, ringGeometry([[0,.053,.048],[.077,.047,.045]], 18), skin);
  const head = group(neck, 'head', [0, .135, .003]);
  // Adult jaw and cheek planes; the skull itself is sculpted with elliptical rings.
  mesh(head, ringGeometry([
    [-.105,.030,.036,.025],[-.085,.057,.059,.016],[-.052,.074,.072,.009],
    [-.005,.082,.077,.004],[.050,.081,.075,0],[.095,.065,.061,-.002],[.119,.025,.028,-.006],
  ], 28), skin);
  for (const s of [-1, 1]) {
    orb(head, [.014,.032,.019], skin, [s*.082,-.011,-.003]);
    orb(head, [.006,.019,.010], skinShade, [s*.089,-.011,.011]);
    const eye = [[-.030,0],[-.015,.012],[.013,.010],[.029,.003],[.014,-.006],[-.014,-.008]];
    const ey = group(head, `eye-${s}`, [s*.039,.006,.074]);
    ey.rotation.y = s * .15; ey.rotation.z = s * -.055;
    mesh(ey, outlineGeometry(eye.map(([x,y])=>[x*1.06,y*1.18]), .001, 0), ink);
    mesh(ey, outlineGeometry(eye, .001, 0), eyeWhite, [0,0,.0018]);
    orb(ey, [.008,.009,.0024], iris, [-s*.003,.0005,.004]);
    orb(ey, [.0034,.007,.0015], ink, [-s*.003,.0005,.006]);
    orb(ey, [.0022,.0024,.001], eyeWhite, [-s*.006,.004,.007]);
    mesh(head, outlineGeometry([[-.029,0],[.016,.004],[.027,-.001],[.010,-.004],[-.026,-.006]], .003, .0005), ink, [s*.038,.031,.074], [0,s*.13,s*-.14]);
    batch(ey);
  }
  // Nose bridge and a subtle, closed mouth are part of the volume.
  mesh(head, outlineGeometry([[-.009,.025],[.006,.025],[.012,-.023],[.003,-.031],[-.009,-.024]], .014, .003), skin, [0,-.015,.069], [.08,0,0]);
  tube(head, [[-.019,-.062,.064],[0,-.065,.069],[.018,-.061,.064]], .0017, skinShade, 10);
  orb(head, [.016,.004,.004], skin, [0,-.071,.063]);
  if (enemy) {
    mesh(head, outlineGeometry([[-.079,.037],[-.067,-.068],[-.032,-.098],[.032,-.098],[.067,-.068],[.079,.037],[.035,.054],[0,.025],[-.035,.054]], .008, .004), ivory, [0,0,.079]);
    // Mask eye slots remain narrow and dark, with tiny luminous pupils.
    for (const s of [-1, 1]) {
      mesh(head, outlineGeometry([[-.027,0],[.025,.008],[.020,-.006],[-.019,-.013]], .003, .001), ink, [s*.038,.006,.094], [0,0,s*-.12]);
      orb(head, [.006,.004,.002], iris, [s*.038,.003,.1]);
    }
    tube(head, [[0,-.025,.098],[-.01,-.045,.099],[0,-.07,.099],[.01,-.045,.099],[0,-.025,.098]], .002, skinShade, 10);
  }
  batch(head);

  const hair = group(head, 'black-hair');
  // Crown and asymmetrical bangs are sculpted, not a sphere sitting above the face.
  mesh(hair, ringGeometry([[.02,.088,.08,-.007],[.070,.085,.078,-.009],[.112,.06,.059,-.011],[.133,.012,.015,-.016]], 24), hairMat);
  const locks = [
    [[-.062,.098,.025],[-.074,.04,.064],[-.080,-.045,.053],[-.066,-.099,.05]],
    [[-.020,.125,.027],[-.048,.086,.07],[-.063,.022,.077],[-.057,-.02,.076]],
    [[.017,.123,.028],[.036,.084,.081],[.017,.039,.084],[.007,.015,.084]],
    [[.055,.105,.025],[.064,.047,.074],[.068,-.024,.057],[.075,-.084,.036]],
    [[.077,.055,.006],[.088,-.044,.005],[.097,-.13,-.025],[.11,-.21,-.01]],
    [[-.077,.055,.006],[-.09,-.035,.005],[-.108,-.13,-.025],[-.107,-.24,-.02]],
  ];
  locks.forEach((pts,i) => mesh(hair, hairLock(pts, i === 1 || i === 2 ? .027 : .018, .011), i === 2 ? hairLight : hairMat));
  for (const s of [-1,1]) mesh(hair, hairLock([[s*.05,.10,-.035],[s*.085,.02,-.07],[s*.08,-.12,-.10],[s*.055,-.26,-.095]], .028,.015), hairMat);
  batch(hair);
  const tail = group(head, 'long-hair-tail', [0,.06,-.071]);
  for (let i=0;i<5;i++) {
    const x=(i-2)*.019;
    mesh(tail, hairLock([[x,0,-.005],[x*1.5,-.12,-.05],[x*1.15,-.32,-.058],[x*1.8+.025,-.50+(i%2)*.032,-.025]], .019,.012, 18), i===2 ? hairLight : hairMat);
  }
  batch(tail);
  mesh(head, new THREE.TorusGeometry(.032,.007,5,16), brightCloth, [0,.052,-.082], [Math.PI/2,0,0]);

  function makeArm(side) {
    const upper = group(rig, side < 0 ? 'right-upper-arm' : 'left-upper-arm');
    const lower = group(rig, side < 0 ? 'right-forearm' : 'left-forearm');
    const hand = group(rig, side < 0 ? 'right-hand' : 'left-hand');
    const l1 = .285, l2 = .255;
    mesh(upper, ringGeometry([[0,.065,.064],[-.08,.079,.073],[-.19,.062,.060],[-l1,.051,.050]],18), shadowCloth);
    mesh(upper, ringGeometry([[.012,.056,.062],[-.052,.078,.079],[-.112,.073,.068]],18), cloth);
    mesh(upper, ringGeometry([[-.108,.074,.069],[-.117,.072,.067]],18), gold);
    mesh(lower, ringGeometry([[.008,.053,.052],[-.11,.052,.047],[-l2,.030,.032]],18), shadowCloth);
    mesh(lower, ringGeometry([[-.085,.055,.05],[-.12,.053,.049],[-.24,.034,.037]],18), leather);
    for (let i=0;i<3;i++) mesh(lower, ringGeometry([[-.12-i*.037,.049-i*.005,.047-i*.004],[-.129-i*.037,.049-i*.005,.047-i*.004]],18), seam);
    // A closed gripping hand. Its centre, not the wrist's distant end, is the hilt anchor.
    orb(hand, [.035,.044,.028], skin, [0,-.006,0]);
    for (let i=0;i<3;i++) orb(hand, [.033,.010,.024], skin, [0,-.025+i*.020,.018]);
    orb(hand, [.015,.031,.018], skin, [side*.028,.007,.015], [0,0,side*-.4]);
    batch(upper); batch(lower); batch(hand);
    return { upper, lower, hand, l1, l2, side, shoulder:V(), elbow:V(), wrist:V() };
  }
  const right = makeArm(-1), left = makeArm(1);
  const sword = group(right.hand, 'heavenly-demon-katana');
  sword.userData = { bladeAxis: '+Y', gripOrigin: [0,0,0], attached: true };
  // Continuous slim blade: constant breadth with a gentle curvature and a long tip.
  // A diamond cross-section catches the light without becoming a swollen scimitar.
  function katanaBlade(edge = false) {
    const p=[], uv=[], ix=[], n=28;
    for(let j=0;j<=n;j++) {
      const t=j/n, y=.13+t*.91, curve=.052*t*t;
      const w=(t<.87 ? .0145-.002*t : .0125*(1-t)/.13);
      const depth=.0037*(1-.45*t);
      const vertices = edge ? [[curve+w,y,-depth*.26],[curve+w,y,depth*.26],[curve+w-.0034,y,depth*.48],[curve+w-.0034,y,-depth*.48]] : [[curve-w,y,0],[curve,y,depth],[curve+w,y,0],[curve,y,-depth]];
      vertices.forEach((a,k)=>{p.push(...a);uv.push(k/3,t);});
      if(j) for(let k=0;k<4;k++) { const a=j*4+k,b=j*4+(k+1)%4;ix.push(a,b,a-4,b,b-4,a-4); }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
  }
  mesh(sword,katanaBlade(),steel);
  mesh(sword,katanaBlade(true),cuttingEdge);
  mesh(sword,ringGeometry([[-.116,.014,.017],[.108,.014,.017]],12),shadowCloth);
  // Braided handle wrap and understated oval tsuba.
  for(let i=0;i<7;i++) {
    box(sword,[.028,.011,.036],seam,[0,-.093+i*.028,0],[0,0,.47]);
    box(sword,[.028,.009,.037],leather,[0,-.093+i*.028,0],[0,0,-.47]);
  }
  mesh(sword,ringGeometry([[.105,.047,.032],[.119,.047,.032]],20),gold);
  mesh(sword,ringGeometry([[.116,.021,.018],[.141,.020,.018]],12),gold);
  mesh(sword,ringGeometry([[-.125,.018,.020],[-.113,.018,.020]],12),gold);
  // Fine inlaid dragon on the flat of the dark blade.
  tube(sword,[[0,.22,.0043],[.009,.27,.0041],[-.002,.33,.004],[.007,.39,.0039],[.012,.45,.0038],[.006,.51,.0038],[.015,.57,.0036]],.00125,bladeMark,22);
  tube(sword,[[.015,.57,.0038],[.008,.59,.0038],[.017,.603,.0038],[.024,.589,.0038],[.015,.579,.0038]],.0013,bladeMark,10);
  batch(sword);

  // A narrow scabbard hangs from the opposite hip. It never doubles as a second sword.
  const scabbard = group(pelvis,'scabbard',[.18,-.035,-.055]);
  scabbard.rotation.set(.20,0,.22);
  mesh(scabbard, ringGeometry([[0,.024,.019],[-.65,.021,.016],[-.83,.015,.013]],12), leather);
  mesh(scabbard,ringGeometry([[-.035,.025,.021],[-.015,.025,.021]],12),gold);
  mesh(scabbard,ringGeometry([[-.83,.017,.015],[-.80,.018,.016]],12),gold);
  batch(scabbard);

  function makeLeg(side) {
    const upper = group(rig, side < 0 ? 'right-thigh' : 'left-thigh');
    const lower = group(rig, side < 0 ? 'right-shin' : 'left-shin');
    const foot = group(rig, side < 0 ? 'right-boot' : 'left-boot');
    const l1=.44, l2=.43;
    mesh(upper,ringGeometry([[.025,.079,.082],[-.11,.085,.084],[-.30,.067,.068],[-l1,.059,.059]],18),shadowCloth);
    mesh(lower,ringGeometry([[.02,.060,.060],[-.12,.058,.058],[-.31,.042,.044],[-l2,.037,.04]],18),leather);
    for(let i=0;i<4;i++) mesh(lower,ringGeometry([[-.13-i*.055,.056-i*.004,.058-i*.004],[-.141-i*.055,.055-i*.004,.057-i*.004]],18),seam);
    // Heel and extended toe keep the feet readable even from a side camera.
    orb(foot,[.065,.049,.128],leather,[0,-.024,.048]);
    box(foot,[.116,.023,.205],leather,[0,-.0635,.025]);
    box(foot,[.09,.027,.065],shadowCloth,[0,-.0615,-.065]);
    tube(foot,[[-.047,-.01,.116],[0,.003,.145],[.047,-.01,.116]],.004,seam,12);
    batch(upper);batch(lower);batch(foot);
    return {upper,lower,foot,l1,l2,side,hip:V(),knee:V(),ankle:V()};
  }
  const rightLeg=makeLeg(-1),leftLeg=makeLeg(1);
  batch(pelvis);

  const tempDir=V(), tempPole=V(), target=V(), localShoulder=V();
  const basis=new THREE.Matrix4();
  function solveJoint(start,end,pole,l1,l2,joint,solvedEnd) {
    tempDir.copy(end).sub(start);
    const requested=Math.max(.0001,tempDir.length());
    tempDir.multiplyScalar(1/requested);
    const d=clamp(requested,Math.abs(l1-l2)+.003,l1+l2-.002);
    solvedEnd.copy(start).addScaledVector(tempDir,d);
    const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
    tempPole.copy(pole).sub(start).addScaledVector(tempDir,-tempPole.dot(tempDir));
    if(tempPole.lengthSq()<.00001) tempPole.set(0,0,1).addScaledVector(tempDir,-tempDir.z);
    if(tempPole.lengthSq()<.00001) tempPole.set(1,0,0);
    tempPole.normalize();
    joint.copy(start).addScaledVector(tempDir,a).addScaledVector(tempPole,h);
  }
  function alignSegment(segment,start,end) {
    segment.position.copy(start);
    segment.quaternion.setFromUnitVectors(DOWN,tempDir.copy(end).sub(start).normalize());
  }
  function poseArm(arm,point,bladeDirection,offhand=false) {
    localShoulder.set(arm.side*.215,.385,0).applyQuaternion(torso.quaternion).add(torso.position);
    arm.shoulder.copy(localShoulder);
    target.fromArray(point);
    // Elbows use a stable anatomical pole; there is no interpolated bend-sign flip.
    const pole=V(arm.side*.53,1.08,-.13).addScaledVector(V(0,1,0),torso.position.y-.97);
    solveJoint(arm.shoulder,target,pole,arm.l1,arm.l2,arm.elbow,arm.wrist);
    alignSegment(arm.upper,arm.shoulder,arm.elbow);
    alignSegment(arm.lower,arm.elbow,arm.wrist);
    arm.hand.position.copy(arm.wrist);
    if(!offhand) {
      const y=V(...bladeDirection).normalize();
      const forearm=arm.wrist.clone().sub(arm.elbow).normalize();
      let x=V().crossVectors(y,forearm);
      if(x.lengthSq()<.001)x=V(1,0,0).addScaledVector(y,-y.x);
      x.normalize();const z=V().crossVectors(x,y).normalize();
      basis.makeBasis(x,y,z);arm.hand.quaternion.setFromRotationMatrix(basis);
    } else {
      arm.hand.quaternion.copy(arm.lower.quaternion);
      arm.hand.rotateZ(arm.side*.4);arm.hand.rotateX(.32);
    }
  }
  function poseLeg(leg,point) {
    leg.hip.set(leg.side*.104,-.045,0).applyQuaternion(pelvis.quaternion).add(pelvis.position);
    target.fromArray(point);
    solveJoint(leg.hip,target,V(leg.side*.13,.44,.7),leg.l1,leg.l2,leg.knee,leg.ankle);
    alignSegment(leg.upper,leg.hip,leg.knee);alignSegment(leg.lower,leg.knee,leg.ankle);
    leg.foot.position.copy(leg.ankle);
    leg.foot.rotation.set(0,leg.side*.08,0);
  }

  let lastAction='idle';
  function update({time=0,action='idle',actionTime=0,duration=1,move=0,hit=0}={}) {
    time=finite(time);actionTime=Math.max(0,finite(actionTime));duration=Math.max(.001,finite(duration,1));move=finite(move);hit=clamp(finite(hit),0,1);
    const p=clamp(actionTime/duration,0,1);
    let pose=sampleFrames(MOTIONS[action]||[frame(0),frame(1)],p);
    const running=action==='run'||Math.abs(move)>.02;
    const breath=Math.sin(time*2.2)*.003;
    if(running&&!(action in MOTIONS)&&action!=='dead') {
      const cycle=time*9.2,step=Math.sin(cycle),other=Math.sin(cycle+Math.PI);
      pose={...pose,body:[-.045+Math.abs(Math.sin(cycle))*.016,.12,step*.09,-.04],
        rf:[-.12,.075+Math.max(0,step)*.09,step*.22],lf:[.12,.075+Math.max(0,other)*.09,other*.22],
        rh:[-.30,1.10+step*.045,.12-step*.08],lh:[.29,1.11-step*.12,.05+step*.19],blade:[-.22,.40,-.89]};
    }
    torso.position.set(0,.97+pose.body[0]+breath,0);
    torso.rotation.set(pose.body[1]-hit*.12,pose.body[2],pose.body[3]);
    pelvis.position.set(0,.97+pose.body[0],0);
    pelvis.rotation.set(pose.body[1]*.18,pose.body[2]*.42,pose.body[3]*.20);
    const handDrop=pose.body[0]*.40;
    poseArm(right,[pose.rh[0],pose.rh[1]+handDrop,pose.rh[2]],pose.blade);
    poseArm(left,[pose.lh[0],pose.lh[1]+handDrop,pose.lh[2]],null,true);
    poseLeg(rightLeg,pose.rf);poseLeg(leftLeg,pose.lf);
    head.rotation.set(-pose.body[1]*.48, -pose.body[2]*.37, -pose.body[3]*.38);
    tail.rotation.set(.05+Math.sin(time*2.4)*.025+pose.body[1]*.26,Math.sin(time*1.8)*.035,-pose.body[2]*.10);
    for(const panel of panels) {
      const stride=running?Math.sin(time*9.2+panel.side*1.2)*.07:0;
      const flare=(action==='slash'?Math.sin(p*Math.PI)*.13:0)+(action==='dodge'?.10*Math.sin(p*Math.PI):0);
      // Open each front split over its own knee. This is a panel hinge, never a
      // deformation of the torso/embroidery, and prevents trousers piercing it.
      const knee = (panel.side < 0 ? rightLeg.knee : leftLeg.knee).clone().sub(pelvis.position).applyQuaternion(pelvis.quaternion.clone().invert());
      const legClearance = panel.front ? -Math.max(.09, Math.atan2(Math.max(0,knee.z+.085-panel.g.position.z),Math.max(.18,panel.g.position.y-knee.y))+.045) : -.07;
      panel.g.rotation.set(legClearance+stride+(panel.front?0:.9)*Math.abs(pose.body[0])+Math.sin(time*2.1+panel.side)*.009,
        panel.yaw+pose.body[2]*-.20,
        panel.side*(.015+flare)+stride*.3);
    }
    tassel.rotation.set(Math.sin(time*3)*.04,0,-pose.body[2]*.25);
    iris.emissiveIntensity=action==='slash'||action==='thrust'?.20+Math.sin(p*Math.PI)*.38:.13;
    rig.position.set(0,0,0);rig.rotation.set(0,0,0);
    if(action==='dead') {
      const fall=smooth(p);
      rig.rotation.x=-Math.PI*.48*fall;
      // The back of the hair and coat, not only the skeleton, must clear stone.
      rig.position.y=.24*fall+.06*Math.sin(Math.PI*fall);
    }
    lastAction=action;
    root.updateMatrixWorld(true);
  }
  update({time:0});
  return {
    root,update,hand:right.hand,sword,head,
    metrics() {
      let finiteTransforms=true,meshes=0;
      root.traverse(o=>{
        if(o.isMesh)meshes++;
        if(![...o.position,...o.quaternion,...o.scale,...o.matrixWorld.elements].every(Number.isFinite))finiteTransforms=false;
      });
      return {
        swordAttachedToHand:sword.parent===right.hand,finiteTransforms,
        meshCount:meshes,action:lastAction,
        rightUpperArmLength:right.shoulder.distanceTo(right.elbow),rightForearmLength:right.elbow.distanceTo(right.wrist),
        leftUpperArmLength:left.shoulder.distanceTo(left.elbow),leftForearmLength:left.elbow.distanceTo(left.wrist),
        rightThighLength:rightLeg.hip.distanceTo(rightLeg.knee),rightShinLength:rightLeg.knee.distanceTo(rightLeg.ankle),
        leftThighLength:leftLeg.hip.distanceTo(leftLeg.knee),leftShinLength:leftLeg.knee.distanceTo(leftLeg.ankle),
        rightFootY:rightLeg.foot.position.y,leftFootY:leftLeg.foot.position.y,
      };
    },
    dispose(){geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());root.removeFromParent();},
  };
}
