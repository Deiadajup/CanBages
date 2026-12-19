/* Valle 3D de la portada de Can Bages (three.js).
   Valle con colinas y árboles, casa con chimenea y humo, hierba con viento
   que se aparta bajo el cursor, y perros que corren. Al hacer clic en un perro
   se sienta, mira a quien está viendo la web y ladra. */
import * as THREE from './vendor/three.module.min.js';

const hero = document.querySelector('.hero');
const canvas = hero?.querySelector('canvas.meadow');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;

function start() {
  // ¿Dibuja el navegador sin tarjeta gráfica? Se mira antes de crear la escena
  const probe = document.createElement('canvas').getContext('webgl2');
  const dbg = probe && probe.getExtension('WEBGL_debug_renderer_info');
  const forceHQ = /[?&]hq=1/.test(location.search);   // solo para generar la imagen fija del valle
  const softGPU = !forceHQ && /SwiftShader|Basic Render|llvmpipe|softpipe|Software/i.test(dbg ? probe.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '');
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  // Sin tarjeta gráfica se usa una versión ligera de la escena
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !softGPU, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  const qParam = +(new URLSearchParams(location.search).get('q') || 0);
  let quality = qParam || 1;   // resolución completa: solo baja si el ordenador no llega
  const maxDpr = Math.min(devicePixelRatio || 1, 2);
  renderer.setPixelRatio(maxDpr * quality);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const Mat = softGPU ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;   // más ligero sin tarjeta gráfica
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !softGPU && !small;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const SKY_H = new THREE.Color('#e9d8a6'), FOG = new THREE.Color('#c9c3a0');
  scene.fog = new THREE.Fog(FOG, 34, 150);
  const camera = new THREE.PerspectiveCamera(42, 1, .1, 400);

  /* ---------- Ruido para el terreno ---------- */
  const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  const fbm = (x, y) => { let a = .5, s = 0; for (let k = 0; k < 4; k++) { s += a * noise(x, y); x *= 2.02; y *= 2.02; a *= .5; } return s; };
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const HOUSE = new THREE.Vector3(7, 0, -13);
  const height = (x, z) => {
    const side = Math.pow(sstep(9, 46, Math.abs(x + Math.sin(z * .05) * 4)), 1.4) * 13;
    const back = sstep(-30, -95, z) * 18;
    const roll = (fbm(x * .045 + 3, z * .045) - .5) * 3.2;
    const floor = (fbm(x * .12, z * .12) - .5) * .6;
    const flat = sstep(5, 13, Math.hypot(x - HOUSE.x, z - HOUSE.z));
    return (side + back + roll * sstep(6, 22, Math.abs(x)) + floor) * (.25 + .75 * flat);
  };
  HOUSE.y = height(HOUSE.x, HOUSE.z);

  /* ---------- Cielo ---------- */
  const SUN_DIR = new THREE.Vector3(-.55, .16, -1).normalize();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, softGPU ? 16 : 32, softGPU ? 8 : 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uSun: { value: SUN_DIR } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uSun;
      void main(){
        float y = vD.y;
        vec3 top = vec3(.36,.5,.55), mid = vec3(.78,.8,.7), hor = vec3(.98,.86,.6);
        vec3 c = mix(hor, mid, smoothstep(.0,.18,y)); c = mix(c, top, smoothstep(.15,.7,y));
        float s = max(dot(vD, uSun), 0.);
        c += vec3(1.,.82,.5)*(pow(s, 900.)*3. + pow(s, 24.)*.45 + pow(s,4.)*.12);
        c = mix(c, vec3(.82,.78,.62), smoothstep(.0,-.15,y));
        gl_FragColor = vec4(c,1.);
      }` }));
  scene.add(sky);

  /* ---------- Luz ---------- */
  scene.add(new THREE.HemisphereLight('#f3e3bb', '#4a5a34', 1.35));
  const sun = new THREE.DirectionalLight('#ffd9a0', 2.4);
  sun.position.copy(SUN_DIR).multiplyScalar(60).add(new THREE.Vector3(0, 20, 0));
  sun.castShadow = renderer.shadowMap.enabled;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 160 });
  sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; sun.shadow.camera.updateProjectionMatrix();
  sun.target.position.set(2, 0, -6); scene.add(sun, sun.target);

  /* ---------- Terreno ---------- */
  const tg = new THREE.PlaneGeometry(240, 240, softGPU ? 64 : 180, softGPU ? 64 : 180); tg.rotateX(-Math.PI / 2);
  const pos = tg.attributes.position, col = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color('#5d7a3e'), cDeep = new THREE.Color('#33482a'), cDry = new THREE.Color('#a89a5c'), cPath = new THREE.Color('#9c8a62'), tmp = new THREE.Color();
  const pathX = z => 1.2 + Math.sin(z * .12) * 1.6 + (z < -6 ? (HOUSE.x - 1.2) * sstep(-6, -12, z) : 0);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = height(x, z); pos.setY(i, h);
    const n = fbm(x * .08, z * .08);
    tmp.copy(cGrass).lerp(cDeep, sstep(.35, .75, n) * .7).lerp(cDry, sstep(5, 16, h) * .55 + sstep(.6, .9, fbm(x * .2 + 7, z * .2)) * .25);
    const dp = Math.abs(x - pathX(z)); if (z < 18 && z > HOUSE.z - 1) tmp.lerp(cPath, (1 - sstep(.5, 1.4, dp)) * .85);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new Mat({ vertexColors: true }));
  terrain.receiveShadow = true; scene.add(terrain);

  /* ---------- Hierba ---------- */
  const BLADES = softGPU ? 18000 : small ? 26000 : 75000;
  const bladeGeo = new THREE.InstancedBufferGeometry();
  const bv = [], segs = 4; for (let i = 0; i <= segs; i++) { const y = i / segs; bv.push(-.5, y, 0, .5, y, 0); }
  const bi = []; for (let i = 0; i < segs; i++) { const a = i * 2; bi.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  bladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3)); bladeGeo.setIndex(bi);
  const off = new Float32Array(BLADES * 4), rnd = new Float32Array(BLADES * 2);
  for (let i = 0; i < BLADES; i++) {
    let x, z; do { x = (Math.random() * 2 - 1) * 26; z = 15 - Math.pow(Math.random(), .9) * 40; } while (Math.hypot(x - HOUSE.x, z - HOUSE.z) < 4.6);
    const dp = Math.abs(x - pathX(z)), onPath = dp < .7 && z < 18;
    off.set([x, height(x, z), z, onPath ? .12 : .35 + Math.random() * .55], i * 4);
    rnd.set([Math.random() * Math.PI * 2, Math.random()], i * 2);
  }
  bladeGeo.setAttribute('aOff', new THREE.InstancedBufferAttribute(off, 4));
  bladeGeo.setAttribute('aRnd', new THREE.InstancedBufferAttribute(rnd, 2));
  bladeGeo.instanceCount = softGPU ? 3500 : BLADES;   // sin tarjeta gráfica empieza con poca hierba y va subiendo si puede
  const grassU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(0, 0, 0) }, uWide: { value: softGPU ? 2 : 1 } }]);
  const grass = new THREE.Mesh(bladeGeo, new THREE.ShaderMaterial({
    uniforms: grassU, fog: true, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aOff; attribute vec2 aRnd; uniform float uTime, uWide; uniform vec3 uMouse;
      varying float vH, vR, vLight;
      #include <fog_pars_vertex>
      void main(){
        float ly = position.y, hgt = aOff.w;
        vec2 base = aOff.xz;
        float wind = sin(uTime*1.3 + base.x*.28 + base.y*.21)*.28 + sin(uTime*2.9 + aRnd.x*3.)*.07 + .1;
        vec2 toM = base - uMouse.xy; float dm = length(toM);
        vec2 push = dm > .001 ? normalize(toM) * uMouse.z * smoothstep(1.7, 0., dm) * 1.3 : vec2(0.);
        vec2 bend = vec2(.9,.4)*wind + push; float k = ly*ly;
        float w = .07*uWide*(1.-ly*.85);
        vec3 p = vec3(base.x + cos(aRnd.x)*position.x*w + bend.x*k*hgt*.6,
                      aOff.y + ly*hgt*(1.-.2*length(bend)*k),
                      base.y + sin(aRnd.x)*position.x*w + bend.y*k*hgt*.6);
        vH = ly; vR = aRnd.y; vLight = .75 + .25*sin(aRnd.x);
        vec4 mvPosition = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying float vH, vR, vLight;
      #include <fog_pars_fragment>
      void main(){
        vec3 base = vec3(.12,.2,.09), moss = vec3(.36,.5,.2), straw = vec3(.86,.76,.47), lime = vec3(.52,.62,.27);
        vec3 tip = mix(mix(moss, lime, smoothstep(.3,.7,vR)), straw, smoothstep(.78,1.,vR));
        vec3 c = mix(base, tip, pow(vH,1.3)) * vLight;
        c += vec3(1.,.85,.55)*.28*pow(vH,5.);
        c = pow(c, vec3(2.2));   // a espacio lineal, como el resto de la escena
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` }));
  grass.frustumCulled = false; scene.add(grass);

  /* ---------- Flores ---------- */
  const FL = softGPU ? 160 : 2200;
  const flowerGeo = new THREE.IcosahedronGeometry(.07, 0);
  const flowers = new THREE.InstancedMesh(flowerGeo, new Mat(), FL);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  const fcols = ['#f3ead0', '#e8c868', '#d9a5b8', '#f1f1ea', '#c9b0e0'].map(c => new THREE.Color(c));
  for (let i = 0; i < FL; i++) {
    const x = (Math.random() * 2 - 1) * 24, z = 14 - Math.random() * 36;
    v3.set(x, height(x, z) + .32 + Math.random() * .25, z); s3.setScalar(.7 + Math.random() * .8);
    flowers.setMatrixAt(i, m4.compose(v3, q, s3)); flowers.setColorAt(i, fcols[i % fcols.length]);
  }
  scene.add(flowers);

  /* ---------- Árboles ---------- */
  const pineGeo = new THREE.ConeGeometry(1, 2.6, 7); pineGeo.translate(0, 2.3, 0);
  const pine2 = new THREE.ConeGeometry(.78, 2, 7); pine2.translate(0, 3.6, 0);
  const trunkGeo = new THREE.CylinderGeometry(.14, .2, 1.4, 6); trunkGeo.translate(0, .7, 0);
  const roundGeo = new THREE.IcosahedronGeometry(1.5, 1); roundGeo.translate(0, 2.6, 0);
  const matPine = new Mat({ color: '#3a5a34', flatShading: true });
  const matRound = new Mat({ color: '#ffffff', flatShading: true });   // el color va en cada árbol
  const matTrunk = new Mat({ color: '#5a4330' });
  const spots = [];
  for (let i = 0; i < 900 && spots.length < (softGPU ? 55 : 260); i++) {
    const x = (Math.random() * 2 - 1) * 95, z = 10 - Math.random() * 120;
    if (Math.abs(x) < 11 && z > -26) continue;
    if (Math.hypot(x - HOUSE.x, z - HOUSE.z) < 9) continue;
    spots.push([x, z, .8 + Math.random() * .9, Math.random() < .6]);
  }
  // Unos árboles junto a la casa
  [[HOUSE.x + 6.5, HOUSE.z - 1.5, 1.25, false], [HOUSE.x - 6, HOUSE.z - 3, 1.1, true], [HOUSE.x + 4, HOUSE.z - 6, 1.3, true], [-7, -16, 1.2, false], [-9.5, -9, 1, true]].forEach(s => spots.push(s));
  const nP = spots.filter(s => s[3]).length, nR = spots.length - nP;
  const pA = new THREE.InstancedMesh(pineGeo, matPine, nP), pB = new THREE.InstancedMesh(pine2, matPine, nP);
  const rA = new THREE.InstancedMesh(roundGeo, matRound, nR), tr = new THREE.InstancedMesh(trunkGeo, matTrunk, spots.length);
  let ip = 0, ir = 0;
  spots.forEach(([x, z, sc, isPine], i) => {
    v3.set(x, height(x, z) - .1, z); s3.set(sc, sc * (.9 + Math.random() * .3), sc); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6);
    m4.compose(v3, q, s3); tr.setMatrixAt(i, m4);
    if (isPine) { pA.setMatrixAt(ip, m4); pB.setMatrixAt(ip++, m4); } else { rA.setMatrixAt(ir, m4); rA.setColorAt(ir++, tmp.set(['#56743a', '#6b8240', '#4a6a3a', '#7a8a45'][ir % 4]).offsetHSL((Math.random() - .5) * .03, 0, (Math.random() - .5) * .06)); }
  });
  [pA, pB, rA, tr].forEach(m => { m.castShadow = renderer.shadowMap.enabled; m.receiveShadow = true; scene.add(m); });

  /* ---------- Casa con chimenea ---------- */
  const house = new THREE.Group(); house.position.copy(HOUSE); house.rotation.y = -.45; scene.add(house);
  const wallM = new Mat({ color: '#e8dcc2' });
  const stoneM = new Mat({ color: '#a59a86', flatShading: true });
  const roofM = new Mat({ color: '#7a3f2a', flatShading: true });
  const woodM = new Mat({ color: '#5b3f2a' });
  const winM = new Mat({ color: '#ffd48a', emissive: '#ffb347', emissiveIntensity: 1.4 });
  const add = (g, m, x, y, z, ry = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; house.add(o); return o; };
  add(new THREE.BoxGeometry(6.4, .5, 4.8), stoneM, 0, .25, 0);
  add(new THREE.BoxGeometry(6, 2.8, 4.4), wallM, 0, 1.9, 0);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-3.5, 0); roofShape.lineTo(0, 2.1); roofShape.lineTo(3.5, 0); roofShape.lineTo(-3.5, 0);
  const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 5.2, bevelEnabled: false }); roofG.translate(0, 0, -2.6);
  add(roofG, roofM, 0, 3.3, 0);
  add(new THREE.BoxGeometry(.8, 2.4, .8), stoneM, 1.8, 4.6, -.9);
  add(new THREE.BoxGeometry(.95, .2, .95), stoneM, 1.8, 5.85, -.9);
  add(new THREE.BoxGeometry(1, 1.8, .1), woodM, -.8, 1.4, 2.22);
  [[1.4, 2.1, 2.22], [-2.3, 2.1, 2.22]].forEach(([x, y, z]) => { add(new THREE.BoxGeometry(.95, .85, .08), winM, x, y, z); add(new THREE.BoxGeometry(1.15, .1, .14), woodM, x, y - .5, z + .02); });
  add(new THREE.BoxGeometry(.08, .85, .95), winM, 3.02, 2.1, 0);
  // Valla de madera
  for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(.12, .9, .12), woodM, -4 + i * 1.1, .45, 4.2);
  add(new THREE.BoxGeometry(9, .1, .08), woodM, .4, .75, 4.2); add(new THREE.BoxGeometry(9, .1, .08), woodM, .4, .4, 4.2);
  if (!softGPU) { const glow = new THREE.PointLight('#ffb35a', 6, 9, 2); glow.position.set(0, 2.2, 3.2); house.add(glow); }

  /* Humo de la chimenea */
  const smokeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  house.updateMatrixWorld(true);
  const chimneyTop = new THREE.Vector3(1.8, 6.1, -.9); house.localToWorld(chimneyTop);
  const puffs = [];
  for (let i = 0; i < (softGPU ? 10 : 26); i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, color: '#d9d4c8', transparent: true, depthWrite: false, opacity: 0 }));
    sp.userData.t = i / (softGPU ? 10 : 26); scene.add(sp); puffs.push(sp);
  }

  /* ---------- Perros ---------- */
  const DOGS = [
    { name: 'golden', coat: '#c9944a', belly: '#e3bd7d', ear: '#a8722f', size: 1.05, speed: 3.4 },
    { name: 'negro', coat: '#1d1d1f', belly: '#2b2b2e', ear: '#151516', size: 1.1, speed: 3.9 },
    { name: 'collie', coat: '#232224', belly: '#f2efe8', ear: '#1a1a1b', size: .95, speed: 4.2 },
    { name: 'blanco', coat: '#efe9dc', belly: '#ffffff', ear: '#d8c9a8', size: .78, speed: 3.1 },
    { name: 'marron', coat: '#7a4a2a', belly: '#a06a40', ear: '#5c3620', size: .9, speed: 3.6 },
  ];
  const dogs = [];
  const mat = c => new Mat({ color: c, flatShading: true });
  const black = mat('#0c0c0c'), tongueM = mat('#d96a72');
  function makeDog(d) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const cm = mat(d.coat), bm = mat(d.belly), em = mat(d.ear);
    const part = (geo, m, parent, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = renderer.shadowMap.enabled; parent.add(o); return o; };
    const torso = part(new THREE.SphereGeometry(.5, 10, 8), cm, body, 0, .72, 0); torso.scale.set(.78, .7, 1.35);
    part(new THREE.SphereGeometry(.42, 8, 6), bm, body, 0, .66, .32).scale.set(.7, .62, .9);
    const neck = new THREE.Group(); neck.position.set(0, .95, .55); body.add(neck);
    const head = new THREE.Group(); head.position.set(0, .2, .12); neck.add(head);
    part(new THREE.SphereGeometry(.27, 10, 8), cm, head, 0, 0, 0).scale.set(1, .95, 1.05);
    const snout = part(new THREE.BoxGeometry(.24, .17, .3), d.name === 'collie' ? bm : cm, head, 0, -.06, .28);
    part(new THREE.SphereGeometry(.055, 6, 5), black, head, 0, -.02, .44);
    [-1, 1].forEach(s => { part(new THREE.SphereGeometry(.04, 6, 5), black, head, s * .11, .07, .23);
      const ear = part(new THREE.ConeGeometry(.1, .26, 4), em, head, s * .17, .2, -.02); ear.rotation.z = s * -.5; ear.rotation.x = d.name === 'golden' || d.name === 'marron' ? 2.6 : -.15; });
    const jaw = new THREE.Group(); jaw.position.set(0, -.13, .14); head.add(jaw);
    part(new THREE.BoxGeometry(.2, .05, .26), d.name === 'collie' ? bm : cm, jaw, 0, -.02, .12);
    part(new THREE.BoxGeometry(.1, .02, .14), tongueM, jaw, 0, .01, .14);
    const legs = [];
    [[-.19, .38], [.19, .38], [-.19, -.42], [.19, -.42]].forEach(([x, z], i) => {
      const hip = new THREE.Group(); hip.position.set(x, .6, z); body.add(hip);
      part(new THREE.CylinderGeometry(.075, .06, .58, 6), i < 2 ? cm : cm, hip, 0, -.29, 0);
      part(new THREE.SphereGeometry(.075, 6, 5), d.name === 'collie' ? bm : cm, hip, 0, -.58, .03);
      legs.push(hip);
    });
    const tail = new THREE.Group(); tail.position.set(0, .88, -.62); body.add(tail);
    const tm = part(new THREE.CylinderGeometry(.05, .03, .5, 5), d.name === 'collie' ? bm : cm, tail, 0, .22, -.08); tm.rotation.x = -.5;
    // Zona invisible para detectar el clic
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.9), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = .8; g.add(hit);
    g.scale.setScalar(d.size);
    scene.add(g);
    const p = new THREE.Vector2((Math.random() * 2 - 1) * 8, 6 - Math.random() * 14);
    const dog = { ...d, g, body, neck, head, jaw, legs, tail, hit, pos: p, yaw: Math.random() * 6, target: new THREE.Vector2(), state: 'run', t: 0, phase: Math.random() * 6, sitT: 0, idle: 0, cur: d.speed };
    hit.userData.dog = dog;
    pickTarget(dog); dogs.push(dog);
  }
  function pickTarget(dog) {
    for (let k = 0; k < 20; k++) {
      const x = (Math.random() * 2 - 1) * 9, z = 8 - Math.random() * 17;
      if (Math.hypot(x - HOUSE.x, z - HOUSE.z) > 6) { dog.target.set(x, z); return; }
    }
    dog.target.set(0, 0);
  }
  DOGS.forEach(makeDog);

    const live = document.createElement('p'); live.className = 'sr'; live.setAttribute('aria-live', 'polite'); hero.appendChild(live);

  /* ---------- Interacción ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), mouse = new THREE.Vector3();
  let mouseOn = 0, mouseTarget = 0, hover = null;
  const setNdc = e => { const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const pickDog = () => { ray.setFromCamera(ndc, camera); const h = ray.intersectObjects(dogs.map(d => d.hit), false)[0]; return h ? h.object.userData.dog : null; };
  let moved = false, lastRay = 0;
  hero.addEventListener('pointermove', e => { setNdc(e); moved = true; }, { passive: true });
  const pointerWork = now => {
    if (!moved || now - lastRay < 60) return; moved = false; lastRay = now;
    ray.setFromCamera(ndc, camera);
    const t = ray.intersectObject(terrain, false)[0];
    if (t) { mouse.set(t.point.x, t.point.z, 0); mouseTarget = 1; } else mouseTarget = 0;
    const d = pickDog();
    if (d !== hover) { hover = d; canvas.style.cursor = d ? 'pointer' : ''; window.CBCursorHover?.(!!d); }
  };
  hero.addEventListener('pointerleave', () => { mouseTarget = 0; hover = null; });
  hero.addEventListener('click', e => {
    if (e.target.closest('a,button,input,.sound')) return;
    setNdc(e); const d = pickDog(); if (d) callDog(d);
  });
  function callDog(d) {
    if (d.state === 'sit') { d.sitT = Math.min(d.sitT, .6); return; }
    d.state = 'sit'; d.sitT = 0; d.barked = 0;
    live.textContent = 'El perro se sienta, te mira y ladra: ¡guau!';
  }
  // Con teclado: la tecla G llama a un perro
  addEventListener('keydown', e => { if ((e.key === 'g' || e.key === 'G') && hero.getBoundingClientRect().bottom > 0 && !e.target.closest('input,textarea,select')) callDog(dogs[Math.floor(Math.random() * dogs.length)]); });

  /* ---------- Cámara y scroll ---------- */
  let scrollP = 0;
  const camA = { p: new THREE.Vector3(0, 3.1, 17), l: new THREE.Vector3(1.5, 2.2, -8) };
  const camB = { p: new THREE.Vector3(3.2, 2.2, 1.5), l: new THREE.Vector3(HOUSE.x, HOUSE.y + 2.4, HOUSE.z) };
  const camP = new THREE.Vector3(), camL = new THREE.Vector3(), sway = new THREE.Vector2();

  const resize = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < .8 ? 58 : 42; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize();

  /* ---------- Bucle ---------- */
  const clock = new THREE.Clock(); let visible = true, samples = [], steps = 0, last = 0;
  new IntersectionObserver(([e]) => { if (hero.classList.contains('gl-still')) return; visible = e.isIntersecting; if (visible) { last = 0; clock.getDelta(); renderer.setAnimationLoop(loop); } else renderer.setAnimationLoop(null); }).observe(canvas);
  const tmpV = new THREE.Vector3(), camXZ = new THREE.Vector2();
  const lerpAng = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };

  let frameGap = 0, sinceDraw = 1e9;   // en ordenadores muy lentos se dibuja menos veces por segundo
  function adapt(now) {
    if (forceHQ || qParam) return;
    if (last) samples.push(now - last); last = now;
    if (samples.length < 12) return;
    const ms = samples.sort((a, b) => a - b)[6]; samples = [];
    // Va sobrado: más hierba
    const slow = softGPU ? 72 : 26, fast = softGPU ? 44 : 19;   // umbrales en ms por fotograma
    if (ms < fast && !frameGap && bladeGeo.instanceCount < BLADES) {
      bladeGeo.instanceCount = Math.min(BLADES, Math.round(bladeGeo.instanceCount * 1.35));
      grassU.uWide.value = Math.max(1, Math.min(2.6, Math.sqrt(BLADES / bladeGeo.instanceCount) * (softGPU ? .65 : 1)));
      return;
    }
    if (ms > slow && steps >= 5) {
      const cost = ms - frameGap;        // lo que tarda de verdad cada fotograma
      if (cost > 380) { renderer.setAnimationLoop(null); hero.classList.remove('gl-on'); hero.classList.add('gl-still'); visible = false; return; }
      if (cost > 45) frameGap = Math.min(350, Math.max(90, cost * 1.8));   // deja respirar al resto de la página
    }
    if (ms > slow && steps < 5) {
      steps++;
      if (renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
      else if (bladeGeo.instanceCount > 3000) { bladeGeo.instanceCount = Math.max(3000, Math.round(bladeGeo.instanceCount * .7));
        grassU.uWide.value = Math.min(2.6, Math.sqrt(BLADES / bladeGeo.instanceCount) * (softGPU ? .65 : 1)); }
      else { quality = Math.max(.6, quality * .85); renderer.setPixelRatio(maxDpr * quality); resize(); }
    }
  }

  function loop(now) {
    if (frameGap) { sinceDraw += now - (loop.prev || now); loop.prev = now; if (sinceDraw < frameGap) return; sinceDraw = 0; }
    adapt(now); pointerWork(now);
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime * (reduce ? .6 : 1);
    grassU.uTime.value = t;
    mouseOn += (mouseTarget - mouseOn) * .1; grassU.uMouse.value.set(mouse.x, mouse.y, mouseOn);

    // Cámara: avanza hacia la casa con el scroll y se balancea un poco con el ratón
    const k = reduce ? 0 : scrollP * scrollP * (3 - 2 * scrollP);
    sway.lerp(new THREE.Vector2(ndc.x, ndc.y), .03);
    camP.lerpVectors(camA.p, camB.p, k).add(tmpV.set(sway.x * .6, sway.y * .25, 0));
    camL.lerpVectors(camA.l, camB.l, k);
    camera.position.copy(camP); camera.lookAt(camL);
    camXZ.set(camera.position.x, camera.position.z);

    // Humo
    puffs.forEach(sp => {
      sp.userData.t = (sp.userData.t + dt * .09) % 1; const u = sp.userData.t;
      sp.position.set(chimneyTop.x + u * 2.2 + Math.sin(u * 6 + t * .5) * .25, chimneyTop.y + u * 5.5, chimneyTop.z - u * .8);
      sp.scale.setScalar(.5 + u * 2.6); sp.material.opacity = Math.sin(u * Math.PI) * .42;
    });

    // Perros
    dogs.forEach(d => {
      const g = d.g; let speed = 0;
      if (d.state === 'run') {
        if (d.idle > 0) { d.idle -= dt; }
        else {
          const to = tmpV.set(d.target.x - d.pos.x, 0, d.target.y - d.pos.y), dist = Math.hypot(to.x, to.z);
          if (dist < .8) { pickTarget(d); if (Math.random() < .3) d.idle = 1 + Math.random() * 2; }
          d.yaw = lerpAng(d.yaw, Math.atan2(to.x, to.z), Math.min(1, dt * 3.2));
          speed = d.speed * (reduce ? .6 : 1);
          d.pos.x += Math.sin(d.yaw) * speed * dt; d.pos.y += Math.cos(d.yaw) * speed * dt;
        }
        // Evitar chocar con otros perros
        dogs.forEach(o => { if (o === d) return; const dx = d.pos.x - o.pos.x, dz = d.pos.y - o.pos.y, dd = Math.hypot(dx, dz); if (dd < 1.4 && dd > .001) { d.pos.x += dx / dd * (1.4 - dd) * .5; d.pos.y += dz / dd * (1.4 - dd) * .5; } });
        d.phase += dt * (speed ? 11 + speed : 0);
        const run = speed ? 1 : 0, s = Math.sin(d.phase);
        d.legs[0].rotation.x = s * .9 * run; d.legs[3].rotation.x = s * .9 * run;
        d.legs[1].rotation.x = -s * .9 * run; d.legs[2].rotation.x = -s * .9 * run;
        d.body.position.y = Math.abs(Math.cos(d.phase)) * .1 * run;
        d.body.rotation.x += ((speed ? -.05 : 0) - d.body.rotation.x) * .15;
        d.neck.rotation.x += ((speed ? .15 : .55 + Math.sin(t * 3) * .1) - d.neck.rotation.x) * .1;   // parado: olfatea
        d.neck.rotation.y += (0 - d.neck.rotation.y) * .1;
        d.tail.rotation.z = Math.sin(t * 14 + d.phase) * .45; d.tail.rotation.x = -.2;
        d.jaw.rotation.x += ((speed ? .25 : .1) - d.jaw.rotation.x) * .2;
        d.legs[2].position.y = d.legs[3].position.y = .6;
      } else {
        // Sentarse, girarse hacia la cámara, ladrar
        d.sitT += dt; const st = d.sitT;
        const toCam = Math.atan2(camXZ.x - d.pos.x, camXZ.y - d.pos.y);
        d.yaw = lerpAng(d.yaw, toCam, Math.min(1, dt * 6));
        const sit = Math.min(1, st / .45);
        d.body.rotation.x += (-.5 * sit - d.body.rotation.x) * .25;
        d.body.position.y += (.05 * sit - d.body.position.y) * .25;
        d.legs[2].rotation.x = d.legs[3].rotation.x = -1.25 * sit;
        d.legs[0].rotation.x = d.legs[1].rotation.x = .45 * sit;
        d.neck.rotation.x += (-.35 - d.neck.rotation.x) * .2;
        // Cabeza hacia la cámara (altura)
        d.head.getWorldPosition(tmpV); const up = Math.atan2(camera.position.y - tmpV.y, Math.hypot(camera.position.x - tmpV.x, camera.position.z - tmpV.z));
        d.neck.rotation.x += (-up * .6 - .35 - d.neck.rotation.x) * .1;
        d.tail.rotation.z = Math.sin(t * 18) * .6;
        const barks = [.6, 1.0, 1.9, 2.25];
        if (d.barked < barks.length && st > barks[d.barked]) { d.barked++; if (d.barked === 1 || d.barked === 3) { window.CBSound?.bark(d.size); d.woof = .5; } }
        const open = barks.some(b => st > b && st < b + .14);
        d.jaw.rotation.x += ((open ? .55 : .12) - d.jaw.rotation.x) * .45;
        d.head.rotation.x = open ? -.12 : d.head.rotation.x * .8;
        if (st > 3.6) { d.state = 'run'; pickTarget(d); d.legs.forEach(l => l.rotation.x = 0); }
      }
      g.position.set(d.pos.x, height(d.pos.x, d.pos.y), d.pos.y); g.rotation.y = d.yaw;
    });

    renderer.render(scene, camera);
    watchdog(now);
  }

  /* Vigilante: si la escena sale negra (fallo del controlador gráfico), se muestra la imagen del valle */
  const glc = renderer.getContext(); let lastCheck = 0, blackCount = 0;
  const px = new Uint8Array(4);
  function watchdog(now) {
    if (now - lastCheck < 3000) return; lastCheck = now;
    // un punto del cielo, arriba en el centro: nunca debería ser negro
    glc.readPixels(Math.floor(glc.drawingBufferWidth * .55), Math.floor(glc.drawingBufferHeight * .93), 1, 1, glc.RGBA, glc.UNSIGNED_BYTE, px);
    blackCount = (px[0] + px[1] + px[2] < 30) ? blackCount + 1 : 0;
    if (blackCount >= 2) fallback();
  }
  function fallback() {
    renderer.setAnimationLoop(null); visible = false;
    hero.classList.remove('gl-on'); hero.classList.add('gl-still');
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  renderer.setAnimationLoop(loop);
  let shown = false;
  const reveal = () => { if (shown) return; shown = true; hero.classList.add('gl-on'); visible = true; renderer.setAnimationLoop(loop); };
  requestAnimationFrame(() => requestAnimationFrame(reveal));
  window.CBMeadow = { setScroll: p => { scrollP = p; }, call: i => callDog(dogs[i % dogs.length]) };
}

if (canvas && window.WebGL2RenderingContext) {
  try { start(); } catch (e) { console.warn('Valle 3D no disponible:', e); hero?.classList.remove('gl-on'); }
}
