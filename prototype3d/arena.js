import * as THREE from './vendor/three.module.js';

// Metres, Y up. The courtyard's walkable surface is exactly Y = 0.
const TAU = Math.PI * 2;
const UP = new THREE.Vector3(0, 1, 0);
const clamp = THREE.MathUtils.clamp;

function randomSource(seed = 76491) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function stoneTexture() {
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  const random = randomSource(261);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const vein = Math.sin(x * .056 + Math.sin(y * .043) * 1.8);
    const grain = random() * 18 + Math.sin(y * .61 + x * .21) * 3;
    const value = 168 + vein * 13 + grain;
    const i = (y * size + x) * 4;
    data[i] = value * .94;
    data[i + 1] = value * .97;
    data[i + 2] = value;
    data[i + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function cloudTexture(size = 96) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const dx = x / (size - 1) * 2 - 1;
    const dy = y / (size - 1) * 2 - 1;
    const d = Math.sqrt(dx * dx + dy * dy);
    const noise = .76 + Math.sin(dx * 19 + Math.sin(dy * 13) * 2) * .1 + Math.cos(dy * 23 - dx * 11) * .09;
    const alpha = Math.pow(Math.max(0, 1 - d), 1.65) * noise;
    const i = (y * size + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(alpha * 255);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.magFilter = texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function disposeGroup(scene, group, extraTextures = []) {
  const geometries = new Set();
  const materials = new Set();
  const textures = new Set(extraTextures);
  group.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!material) continue;
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
    if (object.isLight) object.shadow?.dispose();
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
  textures.forEach(texture => texture.dispose());
  scene.remove(group);
}

function stonePaving(random) {
  const positions = [], colors = [], uvs = [];
  const rings = [0, 1.35, 2.55, 3.85, 5.2, 6.6, 8];
  const counts = [8, 14, 20, 28, 34, 42];
  const color = new THREE.Color();
  function triangle(a, b, c, tint) {
    for (const v of [a, b, c]) {
      positions.push(...v);
      colors.push(tint.r, tint.g, tint.b);
      uvs.push(v[0] * .6, v[2] * .6);
    }
  }
  for (let ring = 0; ring < counts.length; ring++) {
    const inner = rings[ring] + (ring ? .016 : 0);
    const outer = rings[ring + 1] - .016;
    const count = counts[ring];
    for (let block = 0; block < count; block++) {
      const start = block / count * TAU + (ring % 2 ? .09 : 0) + .004;
      const end = (block + 1) / count * TAU + (ring % 2 ? .09 : 0) - .004;
      const lightness = .20 + random() * .045;
      color.setRGB(lightness * .86, lightness * .94, lightness);
      for (let j = 0; j < 4; j++) {
        const a = THREE.MathUtils.lerp(start, end, j / 4);
        const b = THREE.MathUtils.lerp(start, end, (j + 1) / 4);
        const p = [Math.cos(a) * inner, 0, Math.sin(a) * inner];
        const q = [Math.cos(b) * inner, 0, Math.sin(b) * inner];
        const r = [Math.cos(b) * outer, 0, Math.sin(b) * outer];
        const s = [Math.cos(a) * outer, 0, Math.sin(a) * outer];
        triangle(p, q, r, color);
        triangle(p, r, s, color);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

function roofHeight(x, z, width, depth, rise) {
  const u = Math.abs(x / (width * .5));
  const v = Math.abs(z / (depth * .5));
  return rise * Math.pow(1 - v, 1.65) * (1 - .13 * Math.pow(u, 4))
    + .33 * Math.pow(u, 7) * Math.pow(v, 3) + .10 * Math.pow(v, 8);
}

function roofGeometry(width, depth, rise) {
  const positions = [], indices = [];
  const nx = 32, nz = 20;
  for (let z = 0; z <= nz; z++) for (let x = 0; x <= nx; x++) {
    const px = (x / nx - .5) * width;
    const pz = (z / nz - .5) * depth;
    positions.push(px, roofHeight(px, pz, width, depth, rise), pz);
  }
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const i = z * (nx + 1) + x;
    indices.push(i, i + nx + 1, i + 1, i + 1, i + nx + 1, i + nx + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function mountainGeometry(random) {
  const positions = [], colors = [];
  const add = (a, b, c, shade) => {
    for (const p of [a, b, c]) {
      positions.push(...p);
      colors.push(shade * .66, shade * .84, shade);
    }
  };
  for (let layer = 0; layer < 3; layer++) {
    const z = -30 - layer * 16;
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * (9 + layer * 3) + random() * 4;
      const width = 7 + random() * 8;
      const height = 2 + random() * 6 + layer * 1.4;
      const peak = [x - width * .12, height, z + random() * 3];
      const baseLeft = [x - width, -3, z];
      const baseRight = [x + width, -3, z];
      const front = [x + width * .25, -3, z + width * .55];
      const shoulder = [x - width * .4, height * .52, z + 1.2];
      const shade = .035 + layer * .01 + random() * .014;
      add(baseLeft, shoulder, front, shade * .6);
      add(shoulder, peak, front, shade);
      add(peak, baseRight, front, shade * 1.3);
      add(shoulder, baseLeft, peak, shade * .75);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function buildArena(scene) {
  const group = new THREE.Group();
  group.name = '천마신교 · 월하 연무장';
  scene.add(group);
  const random = randomSource();
  const oldBackground = scene.background;
  const oldFog = scene.fog;
  const background = new THREE.Color(0x090e16);
  const fog = new THREE.FogExp2(0x141c29, .024);
  scene.background = background;
  scene.fog = fog;
  const stone = stoneTexture();
  const cloud = cloudTexture();
  const materials = {
    stone: new THREE.MeshStandardMaterial({ color: 0x49515c, map: stone, roughness: .96 }),
    darkStone: new THREE.MeshStandardMaterial({ color: 0x232931, roughness: .94 }),
    paving: new THREE.MeshStandardMaterial({ vertexColors: true, map: stone, roughness: .91 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x51121a, roughness: .76, metalness: .06 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x221a1e, roughness: .84 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x171e28, roughness: .68, metalness: .18, side: THREE.DoubleSide }),
    roofTile: new THREE.MeshStandardMaterial({ color: 0x30343c, roughness: .59, metalness: .13 }),
    metal: new THREE.MeshStandardMaterial({ color: 0x715340, roughness: .48, metalness: .64 }),
    lantern: new THREE.MeshBasicMaterial({ color: 0xff8b48, toneMapped: false }),
    banner: new THREE.MeshStandardMaterial({ color: 0x651524, roughness: 1, side: THREE.DoubleSide }),
  };
  function mesh(geometry, material, position, parent = group, cast = false) {
    const result = new THREE.Mesh(geometry, material);
    if (position) result.position.set(...position);
    result.castShadow = cast;
    result.receiveShadow = !material.isMeshBasicMaterial;
    parent.add(result);
    return result;
  }
  function box(width, height, depth, material, position, parent = group, cast = false) {
    return mesh(new THREE.BoxGeometry(width, height, depth), material, position, parent, cast);
  }
  const base = mesh(new THREE.CylinderGeometry(8.06, 8.18, .28, 96), materials.darkStone, [0, -.152, 0]);
  base.name = '연무장 바닥 · y=0';
  mesh(stonePaving(random), materials.paving);
  mesh(new THREE.CylinderGeometry(8.22, 8.42, .28, 96), materials.stone, [0, -.43, 0]);
  mesh(new THREE.PlaneGeometry(250, 250), materials.darkStone, [0, -.58, 0]).rotation.x = -Math.PI / 2;
  const rim = mesh(new THREE.TorusGeometry(7.9, .035, 5, 128), materials.metal, [0, .012, 0]);
  rim.rotation.x = Math.PI / 2;
  for (const radius of [2.6, 6.62]) {
    const ring = mesh(new THREE.TorusGeometry(radius, .012, 4, 100), materials.metal, [0, .006, 0]);
    ring.rotation.x = Math.PI / 2;
  }

  // A two-eave Chinese temple gateway, with actual curved roof surfaces.
  const gate = new THREE.Group();
  gate.position.set(-4.7, 0, -7.8);
  gate.rotation.y = .54;
  gate.scale.setScalar(.76);
  group.add(gate);
  const columnGeometry = new THREE.CylinderGeometry(.19, .23, 4.65, 12);
  const baseGeometry = new THREE.CylinderGeometry(.36, .43, .38, 8);
  for (const x of [-3.2, 3.2]) for (const z of [-.6, .6]) {
    mesh(columnGeometry, materials.wood, [x, 2.15, z], gate, true);
    mesh(baseGeometry, materials.stone, [x, .13, z], gate, true);
    mesh(new THREE.CylinderGeometry(.235, .235, .09, 12), materials.metal, [x, 1.13, z], gate);
  }
  box(7.15, .38, 1.6, materials.wood, [0, 4.25, 0], gate, true);
  box(6.1, .22, 1.2, materials.darkWood, [0, 3.86, 0], gate, true);
  box(6.25, .7, .30, materials.darkWood, [0, 4.83, 0], gate);
  const roofSections = [
    { width: 8.8, depth: 3.2, rise: .94, y: 4.35 },
    { width: 6.7, depth: 2.45, rise: .92, y: 5.27 },
  ];
  for (const section of roofSections) {
    const { width, depth, rise, y } = section;
    mesh(roofGeometry(width, depth, rise), materials.roof, [0, y, 0], gate, true);
    const columns = Math.floor(width / .24);
    const rows = 10;
    const tiles = new THREE.InstancedMesh(new THREE.BoxGeometry(.085, .045, depth / rows * 1.04), materials.roofTile, columns * rows);
    const dummy = new THREE.Object3D();
    let index = 0;
    for (let col = 0; col < columns; col++) for (let row = 0; row < rows; row++) {
      const x = (col / (columns - 1) - .5) * (width - .08);
      const z = ((row + .5) / rows - .5) * depth;
      const slope = (roofHeight(x, z + .015, width, depth, rise) - roofHeight(x, z - .015, width, depth, rise)) / .03;
      dummy.position.set(x, y + roofHeight(x, z, width, depth, rise) + .034, z);
      dummy.rotation.set(-Math.atan(slope), 0, 0);
      dummy.updateMatrix();
      tiles.setMatrixAt(index++, dummy.matrix);
    }
    tiles.receiveShadow = true;
    gate.add(tiles);
    box(width * .76, .14, .19, materials.roofTile, [0, y + rise + .05, 0], gate);
  }
  // Compact bracket clusters under the roof, rather than torii-like bare beams.
  for (const x of [-3.2, -1.6, 0, 1.6, 3.2]) {
    box(.66, .14, 1.85, materials.darkWood, [x, 4.10, 0], gate);
    box(.38, .17, 1.62, materials.metal, [x, 3.98, 0], gate);
  }
  for (const x of [-5.15, 5.15]) {
    box(3.2, 1.1, .48, materials.stone, [x, .47, 0], gate);
    box(3.3, .15, .64, materials.darkStone, [x, 1.09, 0], gate);
  }

  const banners = [];
  for (const x of [-2.51, 2.51]) {
    const geometry = new THREE.PlaneGeometry(.56, 2.3, 5, 16);
    const banner = mesh(geometry, materials.banner, [x, 2.55, -.07], gate);
    banner.userData.base = geometry.attributes.position.array.slice();
    banners.push(banner);
    box(.75, .075, .075, materials.metal, [x, 3.73, -.07], gate);
  }

  // Four complete stone lanterns; only the nearest two need local lights.
  const lanterns = [];
  for (const [x, z] of [[-5.55, -3.7], [5.55, -3.7], [-6.3, 2.4], [6.3, 2.4]]) {
    const lantern = new THREE.Group();
    lantern.position.set(x, 0, z);
    group.add(lantern);
    mesh(new THREE.CylinderGeometry(.46, .62, .20, 8), materials.stone, [0, .1, 0], lantern);
    mesh(new THREE.CylinderGeometry(.17, .27, .72, 8), materials.stone, [0, .55, 0], lantern);
    box(.65, .12, .65, materials.stone, [0, .95, 0], lantern);
    box(.37, .47, .37, materials.lantern, [0, 1.24, 0], lantern);
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(.08, .58, .08, materials.darkStone, [a * .26, 1.24, b * .26], lantern);
    const cap = mesh(new THREE.ConeGeometry(.67, .37, 4), materials.darkStone, [0, 1.69, 0], lantern);
    cap.rotation.y = Math.PI / 4;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, color: 0xff542d, transparent: true, opacity: .44, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(0, 1.26, 0);
    halo.scale.set(1.7, 1.7, 1);
    lantern.add(halo);
    lanterns.push(halo);
    if (z < 0) {
      const light = new THREE.PointLight(0xff7446, 7.5, 7, 2);
      light.position.set(0, 1.45, 0);
      lantern.add(light);
    }
  }

  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), materials.stone, 30);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 30; i++) {
    const angle = i / 30 * TAU + random() * .1;
    const radius = 8.8 + random() * 2.1;
    const scale = .3 + random() * .5;
    dummy.position.set(Math.sin(angle) * radius, -.39, Math.cos(angle) * radius);
    dummy.rotation.set(random() * .5, random() * TAU, random() * .4);
    dummy.scale.set(scale * 1.5, scale, scale * .9);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
  }
  rocks.receiveShadow = true;
  group.add(rocks);
  mesh(mountainGeometry(random), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true, side: THREE.DoubleSide }));

  const moon = mesh(new THREE.SphereGeometry(1.35, 32, 24), new THREE.MeshBasicMaterial({ color: 0xb4c9dc, fog: false }), [-22, 5.2, -25]);
  const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, color: 0x93b7d6, opacity: .35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  moonHalo.position.copy(moon.position);
  moonHalo.scale.set(8.5, 8.5, 1);
  group.add(moonHalo);
  const hemisphere = new THREE.HemisphereLight(0x91adc7, 0x241b20, 1.6);
  group.add(hemisphere);
  const moonlight = new THREE.DirectionalLight(0xa2bed8, 3.2);
  moonlight.position.set(-5, 10, -3);
  moonlight.castShadow = true;
  moonlight.shadow.mapSize.set(2048, 2048);
  Object.assign(moonlight.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: .5, far: 28 });
  moonlight.shadow.bias = -.00025;
  moonlight.shadow.normalBias = .025;
  moonlight.shadow.radius = 2;
  group.add(moonlight);
  const faceLight = new THREE.DirectionalLight(0xf1d5cb, 1.25);
  faceLight.position.set(2.5, 4, 6);
  group.add(faceLight);

  const mist = [];
  for (let i = 0; i < 7; i++) {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloud, color: 0x8591a6, opacity: .13, transparent: true, depthWrite: false }));
    sprite.position.set((i - 3) * 4, .32 + random() * .35, -6 + random() * 3);
    sprite.scale.set(9, 1.1 + random() * .8, 1);
    sprite.userData.baseX = sprite.position.x;
    group.add(sprite);
    mist.push(sprite);
  }
  const ashCount = 190;
  const ashPositions = new Float32Array(ashCount * 3);
  const ashSeeds = new Float32Array(ashCount);
  for (let i = 0; i < ashCount; i++) {
    ashPositions[i * 3] = (random() - .5) * 22;
    ashPositions[i * 3 + 1] = random() * 11;
    ashPositions[i * 3 + 2] = (random() - .5) * 18;
    ashSeeds[i] = random();
  }
  const ashGeometry = new THREE.BufferGeometry();
  ashGeometry.setAttribute('position', new THREE.BufferAttribute(ashPositions, 3));
  const ash = new THREE.Points(ashGeometry, new THREE.PointsMaterial({ color: 0xbc9e9a, size: .025, transparent: true, opacity: .58, depthWrite: false, map: cloud }));
  group.add(ash);
  let disposed = false;
  return {
    update(dt, time = 0) {
      if (disposed) return;
      dt = clamp(Number.isFinite(dt) ? dt : 0, 0, .08);
      time = Number.isFinite(time) ? time : 0;
      for (let i = 0; i < ashCount; i++) {
        const k = i * 3, seed = ashSeeds[i];
        ashPositions[k] += dt * (.17 + seed * .16);
        ashPositions[k + 1] -= dt * (.12 + seed * .16);
        ashPositions[k + 2] += Math.sin(time * .3 + seed * 21) * dt * .06;
        if (ashPositions[k + 1] < -.4) ashPositions[k + 1] = 11;
        if (ashPositions[k] > 11) ashPositions[k] = -11;
      }
      ashGeometry.attributes.position.needsUpdate = true;
      banners.forEach((banner, index) => {
        const attr = banner.geometry.attributes.position;
        const base = banner.userData.base;
        for (let i = 0; i < attr.count; i++) {
          const y = base[i * 3 + 1];
          const hang = (1.15 - y) / 2.3;
          attr.array[i * 3 + 2] = Math.sin(y * 3.2 + time * 1.6 + index * 1.8) * .10 * hang * hang;
        }
        attr.needsUpdate = true;
        banner.geometry.computeVertexNormals();
      });
      mist.forEach((sprite, i) => {
        sprite.position.x = sprite.userData.baseX + Math.sin(time * .035 + i * 1.5) * 1.7;
        sprite.material.opacity = .10 + Math.sin(time * .17 + i) * .025;
      });
      lanterns.forEach((sprite, i) => { sprite.material.opacity = .42 + Math.sin(time * 4.7 + i * 2.7) * .025; });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeGroup(scene, group, [stone, cloud]);
      // These materials may be shared by primitives that were not added.
      Object.values(materials).forEach(material => material.dispose());
      if (scene.background === background) scene.background = oldBackground;
      if (scene.fog === fog) scene.fog = oldFog;
    },
  };
}

function crescentGeometry(inner, outer, depth, segments = 52) {
  const positions = [], indices = [];
  // Four vertices per cross-section create an actual tapered volume.
  for (let i = 0; i <= segments; i++) {
    const p = i / segments;
    const angle = -1.38 + p * 2.76;
    const taper = Math.pow(Math.sin(p * Math.PI), .72);
    const radius = inner + (outer - inner) * taper;
    const z = Math.sin(p * Math.PI * 2) * .07;
    for (const [r, h] of [[inner, -depth * taper], [radius, -depth * taper], [inner, depth * taper], [radius, depth * taper]]) {
      positions.push(Math.cos(angle) * r, Math.sin(angle) * r, z + h);
    }
    if (i < segments) {
      const a = i * 4, b = a + 4;
      indices.push(a, b + 1, b, a, a + 1, b + 1, a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
      indices.push(a + 1, a + 3, b + 3, a + 1, b + 3, b + 1, a, b, b + 2, a, b + 2, a + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function lanceGeometry(radius) {
  const positions = [], indices = [];
  const sections = [[0, .14], [.28, .7], [.9, 1], [2.0, .42], [3.2, 0]];
  const sides = 8;
  for (const [x, width] of sections) for (let i = 0; i < sides; i++) {
    const angle = i / sides * TAU;
    positions.push(x, Math.sin(angle) * radius * width, Math.cos(angle) * radius * width * .62);
  }
  for (let section = 0; section < sections.length - 1; section++) for (let i = 0; i < sides; i++) {
    const a = section * sides + i, b = section * sides + (i + 1) % sides;
    indices.push(a, a + sides, b, b, a + sides, b + sides);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function energyMaterial(color, opacity = 1) {
  const material = new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(color) }, alpha: { value: opacity }, age: { value: 0 } },
    vertexShader: `
      uniform float age;
      varying vec3 vLocal; varying vec3 vNormal; varying vec3 vView;
      void main(){
        vec3 p=position;
        float wave=sin(p.y*13.0+p.x*9.0-age*24.0)*sin(p.x*17.0-age*15.0);
        p+=normal*wave*.018;
        vLocal=position;
        vec4 mv=modelViewMatrix*vec4(p,1.0);
        vView=-mv.xyz;vNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 color;uniform float alpha;uniform float age;
      varying vec3 vLocal;varying vec3 vNormal;varying vec3 vView;
      void main(){
        vec3 p=vLocal*vec3(15.0,12.0,18.0);
        float stream=sin(p.x-p.y+sin(p.z*1.7+age*12.0)*1.7-age*24.0);
        float grain=sin(p.y*2.7+p.x*1.3+age*15.0)*sin(p.x*1.7-p.z-age*18.0);
        float wisps=smoothstep(-.8,.7,stream*.72+grain*.28);
        float rim=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),1.5);
        float density=.27+wisps*.54+rim*.19;
        gl_FragColor=vec4(color*(.72+wisps*.42+rim*.22),alpha*density);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide, toneMapped: false,
  });
  material.color = material.uniforms.color.value;
  Object.defineProperty(material, 'opacity', {
    configurable: true,
    get() { return this.uniforms.alpha.value; },
    set(value) { this.uniforms.alpha.value = value; },
  });
  return material;
}

function shellMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(0xe32b48) }, opacity: { value: 1 }, age: { value: 0 } },
    vertexShader: `
      varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
      void main(){
        vLocal=position;
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        vView=-mv.xyz;
        vNormal=normalize(normalMatrix*normal);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float opacity; uniform float age;
      varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
      void main(){
        float rim=pow(1.0-abs(dot(normalize(vNormal),normalize(vView))),1.55);
        float eddy=sin(vLocal.x*17.0+vLocal.y*12.0+age*7.0)*sin(vLocal.z*14.0-vLocal.y*10.0-age*5.0);
        float cloud=smoothstep(-.55,.75,eddy);
        float alpha=opacity*(rim*.55+cloud*.10);
        gl_FragColor=vec4(color*(.75+rim*1.4),alpha);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide,
  });
}

/** Finite, reusable combat effects. No geometries or textures are allocated by a cast. */
export function createEffects(scene) {
  const group = new THREE.Group();
  group.name = '천마 · 입체 검기';
  scene.add(group);
  const random = randomSource(81127);
  const shared = {
    crescent: crescentGeometry(.72, 1.2, .055),
    edge: crescentGeometry(1.16, 1.23, .018),
    wake: crescentGeometry(.48, 1.12, .10),
    lance: lanceGeometry(.20),
    lanceCore: lanceGeometry(.045),
    sphere: new THREE.SphereGeometry(1, 24, 18),
    ring: new THREE.TorusGeometry(1, .075, 8, 64),
  };
  const slots = [];
  const POOL_SIZE = 12;
  for (let i = 0; i < POOL_SIZE; i++) {
    const root = new THREE.Group();
    root.visible = false;
    group.add(root);
    const slash = new THREE.Group(), thrust = new THREE.Group(), burst = new THREE.Group();
    root.add(slash, thrust, burst);
    const bodyMaterial = energyMaterial(0xce1835, .64);
    const edgeMaterial = energyMaterial(0xffc3b1, .94);
    const hazeMaterial = energyMaterial(0x8f102b, .22);
    const darkMaterial = new THREE.MeshBasicMaterial({ color: 0x180b17, opacity: .25, transparent: true, depthWrite: false, side: THREE.FrontSide });
    const add = (parent, geometry, material, scale = 1) => {
      const object = new THREE.Mesh(geometry, material);
      object.scale.setScalar(scale);
      object.renderOrder = 2;
      parent.add(object);
      return object;
    };
    add(slash, shared.wake, darkMaterial, 1.04);
    add(slash, shared.crescent, bodyMaterial);
    add(slash, shared.edge, edgeMaterial);
    add(slash, shared.crescent, hazeMaterial, 1.16).rotation.x = .08;
    add(thrust, shared.lance, hazeMaterial, 1.25);
    add(thrust, shared.lance, bodyMaterial);
    add(thrust, shared.lanceCore, edgeMaterial);
    const shell = add(burst, shared.sphere, shellMaterial());
    const inner = add(burst, shared.sphere, hazeMaterial, .74);
    const groundRing = add(burst, shared.ring, bodyMaterial);
    groundRing.rotation.x = Math.PI / 2;
    const haloRing = add(burst, shared.ring, hazeMaterial, .66);
    haloRing.rotation.x = Math.PI / 2;
    slots.push({ root, slash, thrust, burst, shell, inner, groundRing, haloRing, bodyMaterial, edgeMaterial, hazeMaterial, darkMaterial, active: false, age: 0, duration: 1, power: 1, direction: new THREE.Vector3(1, 0, 0), origin: new THREE.Vector3(), kind: 'slash' });
  }

  const particleCount = 640;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);
  const alphas = new Float32Array(particleCount);
  const angles = new Float32Array(particleCount);
  const stretches = new Float32Array(particleCount);
  const particles = Array.from({ length: particleCount }, () => ({ life: 0, duration: 1, size: 1, alpha: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, gravity: 0, drag: 1 }));
  const particleGeometry = new THREE.BufferGeometry();
  for (const [name, array, count] of [['position', positions, 3], ['aColor', colors, 3], ['aSize', sizes, 1], ['aAlpha', alphas, 1], ['aAngle', angles, 1], ['aStretch', stretches, 1]]) {
    particleGeometry.setAttribute(name, new THREE.BufferAttribute(array, count).setUsage(THREE.DynamicDrawUsage));
  }
  const particleMaterial = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 470 } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize,aAlpha,aAngle,aStretch;
      uniform float uScale; varying vec3 vColor; varying float vAlpha,vAngle,vStretch;
      void main(){
        vColor=aColor;vAlpha=aAlpha;vAngle=aAngle;vStretch=aStretch;
        vec4 mv=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(aSize*uScale/max(.1,-mv.z),0.0,100.0);
      }`,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha,vAngle,vStretch;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float cs=cos(vAngle),sn=sin(vAngle);
        p=mat2(cs,-sn,sn,cs)*p;
        p.x*=vStretch;
        float d=dot(p,p)*4.0;
        float glow=exp(-d*5.5)*smoothstep(1.0,.35,d);
        if(glow*vAlpha<.003)discard;
        gl_FragColor=vec4(vColor,glow*vAlpha);
      }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const points = new THREE.Points(particleGeometry, particleMaterial);
  points.frustumCulled = false;
  points.renderOrder = 3;
  group.add(points);
  const pulseLight = new THREE.PointLight(0xff183b, 0, 6, 2);
  group.add(pulseLight);
  let cursor = 0, slotCursor = 0, disposed = false;
  const scratchColor = new THREE.Color();

  function emit(origin, direction, color, count, power, kind) {
    for (let i = 0; i < count; i++) {
      const id = cursor++ % particleCount;
      const p = particles[id];
      const angle = random() * TAU;
      const speed = (1 + random() * 3.8) * power;
      const radial = kind === 'burst' ? 1 : .43;
      p.x = origin.x + (random() - .5) * .18;
      p.y = Math.max(.035, origin.y + (random() - .5) * .18);
      p.z = origin.z + (random() - .5) * .18;
      p.vx = Math.cos(angle) * speed * radial + direction.x * speed * (1 - radial);
      p.vy = .5 + random() * 3.3;
      p.vz = Math.sin(angle) * speed * radial + direction.z * speed * (1 - radial);
      p.duration = p.life = .3 + random() * .65;
      p.gravity = i % 4 ? 3.8 : -.15;
      p.drag = i % 4 ? 2 : 3;
      p.size = (i % 4 ? .055 + random() * .13 : .45 + random() * .55) * power;
      p.alpha = i % 4 ? 1 : .36;
      angles[id] = random() * TAU;
      stretches[id] = i % 4 ? 3 + random() * 3 : 1;
      scratchColor.copy(color).lerp(new THREE.Color(0xffd2ad), i % 4 ? .3 + random() * .5 : 0);
      colors[id * 3] = scratchColor.r;
      colors[id * 3 + 1] = scratchColor.g;
      colors[id * 3 + 2] = scratchColor.b;
    }
    particleGeometry.attributes.aColor.needsUpdate = true;
    particleGeometry.attributes.aAngle.needsUpdate = true;
    particleGeometry.attributes.aStretch.needsUpdate = true;
  }

  function start(kind, options = {}) {
    if (disposed) return;
    const slot = slots.find(candidate => !candidate.active) || slots[slotCursor++ % POOL_SIZE];
    const power = clamp(Number.isFinite(options.power) ? options.power : 1, .35, 2.6);
    const origin = options.origin || { x: 0, y: 1, z: 0 };
    const direction = options.direction || { x: 1, y: 0, z: 0 };
    slot.origin.set(Number.isFinite(origin.x) ? origin.x : 0, Number.isFinite(origin.y) ? origin.y : 1, Number.isFinite(origin.z) ? origin.z : 0);
    slot.direction.set(Number.isFinite(direction.x) ? direction.x : 1, 0, Number.isFinite(direction.z) ? direction.z : 0);
    if (slot.direction.lengthSq() < 1e-6) slot.direction.set(1, 0, 0);
    slot.direction.normalize();
    slot.kind = kind;
    slot.power = power;
    slot.duration = kind === 'burst' ? 1.0 : kind === 'thrust' ? .50 : .43;
    slot.age = 0;
    slot.active = slot.root.visible = true;
    slot.slash.visible = kind === 'slash';
    slot.thrust.visible = kind === 'thrust';
    slot.burst.visible = kind === 'burst';
    slot.root.position.copy(slot.origin);
    slot.root.rotation.set(0, Math.atan2(-slot.direction.z, slot.direction.x), 0);
    slot.root.scale.setScalar(power);
    slot.slash.rotation.set(.3 + (random() - .5) * .55, 0, -.35);
    slot.thrust.scale.set(1, 1, 1);
    slot.burst.scale.setScalar(.1);
    const color = new THREE.Color(options.color ?? 0xe52c48);
    slot.bodyMaterial.color.copy(color);
    slot.edgeMaterial.color.copy(color).lerp(new THREE.Color(0xffecdf), .78);
    slot.hazeMaterial.color.copy(color).multiplyScalar(.7);
    slot.shell.material.uniforms.color.value.copy(color);
    emit(slot.origin, slot.direction, color, kind === 'burst' ? 64 : kind === 'thrust' ? 28 : 36, Math.sqrt(power), kind);
    pulseLight.position.copy(slot.origin);
    pulseLight.color.copy(color);
    pulseLight.intensity = Math.max(pulseLight.intensity, kind === 'burst' ? 13 : 7);
    return slot;
  }

  return {
    slash(options) { start('slash', options); },
    thrust(options) { start('thrust', options); },
    burst(options) { start('burst', options); },
    update(dt, time = 0) {
      if (disposed) return;
      dt = clamp(Number.isFinite(dt) ? dt : 0, 0, .08);
      pulseLight.intensity *= Math.exp(-dt * 13);
      if (pulseLight.intensity < .02) pulseLight.intensity = 0;
      for (const slot of slots) {
        if (!slot.active) continue;
        slot.age += dt;
        const t = slot.age / slot.duration;
        if (t >= 1) { slot.active = slot.root.visible = false; continue; }
        const envelope = Math.pow(1 - t, 1.45);
        const rise = Math.min(1, t / .10);
        slot.bodyMaterial.opacity = .63 * envelope * rise;
        slot.edgeMaterial.opacity = .95 * envelope * rise;
        slot.hazeMaterial.opacity = .25 * envelope * rise;
        slot.darkMaterial.opacity = .25 * envelope;
        slot.bodyMaterial.uniforms.age.value = slot.age;
        slot.edgeMaterial.uniforms.age.value = slot.age;
        slot.hazeMaterial.uniforms.age.value = slot.age;
        if (slot.kind === 'slash') {
          const travel = (.18 + t * 1.5) * slot.power;
          slot.root.position.copy(slot.origin).addScaledVector(slot.direction, travel);
          slot.slash.rotation.z = -.38 + t * .72;
          slot.slash.scale.setScalar(.8 + t * .65);
        } else if (slot.kind === 'thrust') {
          slot.root.position.copy(slot.origin).addScaledVector(slot.direction, t * .55 * slot.power);
          slot.thrust.scale.set(Math.min(1, .18 + t * 5), .85 + t * .25, .85 + t * .25);
        } else {
          const expansion = .22 + (1 - Math.pow(1 - t, 3)) * 2.1;
          slot.burst.scale.set(expansion, expansion * (.64 + t * .1), expansion);
          slot.shell.material.uniforms.opacity.value = envelope * rise;
          slot.shell.material.uniforms.age.value = slot.age;
          slot.inner.scale.setScalar(.52 + t * .22);
          const groundY = (.025 - slot.origin.y) / (expansion * slot.power * (.64 + t * .1));
          slot.groundRing.position.y = groundY;
          slot.haloRing.position.y = groundY + .025;
          slot.groundRing.scale.setScalar(1 + t * .28);
          slot.haloRing.scale.setScalar(.6 + t * .8);
        }
      }
      for (let i = 0; i < particleCount; i++) {
        const p = particles[i];
        if (p.life <= 0) { alphas[i] = 0; sizes[i] = 0; continue; }
        p.life = Math.max(0, p.life - dt);
        const fade = p.life / p.duration;
        const drag = Math.exp(-dt * p.drag);
        p.vx *= drag; p.vz *= drag;
        p.vy -= dt * p.gravity;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < .015) { p.y = .015; p.vy = Math.abs(p.vy) * .2; p.life *= .7; }
        positions[i * 3] = p.x;
        positions[i * 3 + 1] = p.y;
        positions[i * 3 + 2] = p.z;
        sizes[i] = p.size * (.6 + (1 - fade) * .7);
        alphas[i] = Math.pow(fade, 1.4) * p.alpha;
      }
      particleGeometry.attributes.position.needsUpdate = true;
      particleGeometry.attributes.aSize.needsUpdate = true;
      particleGeometry.attributes.aAlpha.needsUpdate = true;
      if (typeof window !== 'undefined') particleMaterial.uniforms.uScale.value = clamp(window.innerHeight * .7, 350, 1000);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      disposeGroup(scene, group);
    },
  };
}
