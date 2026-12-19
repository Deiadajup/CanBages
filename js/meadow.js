/* Prado de hierba en WebGL2 para la portada de Can Bages.
   Hierba instanciada que se mueve con el viento, se aparta bajo el cursor
   y avanza hacia la cámara con el scroll. Sin librerías. */
(() => {
  const canvas = document.querySelector('canvas.meadow');
  if (!canvas) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return;

  const small = Math.min(innerWidth, innerHeight) < 700 || matchMedia('(pointer: coarse)').matches;
  // Detecta si el navegador dibuja sin tarjeta gráfica (modo por software)
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : '';
  const soft = /SwiftShader|Basic Render|llvmpipe|softpipe|Software/i.test(renderer);
  const BLADES = small ? 16000 : 52000;
  let drawCount = soft ? 5000 : BLADES, quality = soft ? .5 : 1;
  const FIELD = 46;            // profundidad del campo (se repite)
  const FIRE = small ? 90 : 220;

  /* ---------- utilidades ---------- */
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = (vs, fs) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const U = (p, names) => Object.fromEntries(names.map(n => [n, gl.getUniformLocation(p, n)]));
  const persp = (fov, a, n, f) => { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f);
    return new Float32Array([t / a, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]); };
  const norm = v => { const l = Math.hypot(...v); return v.map(x => x / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lookAt = (e, c) => { const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]), x, y, f: z.map(v => -v) }; };

  /* ---------- cielo con colinas ---------- */
  const skyP = prog(`#version 300 es
    layout(location=0) in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`,
  `#version 300 es
    precision highp float; in vec2 uv; out vec4 o;
    uniform float uTime, uTravel, uAspect, uHorizon;
    float h(float x){ return fract(sin(x*127.1)*43758.5453); }
    float n(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
    float fbm(float x){ float v=0., a=.5; for(int k=0;k<5;k++){ v+=a*n(x); x*=2.03; a*=.5; } return v; }
    void main(){
      vec3 top=vec3(.035,.075,.06), mid=vec3(.12,.2,.16), glow=vec3(.86,.77,.55);
      float y=uv.y;
      vec3 c=mix(mid, top, smoothstep(uHorizon, 1., y));
      float g=exp(-pow((y-uHorizon)*6.5,2.));
      vec2 sun=vec2(.68,uHorizon+.07); float d=length((uv-sun)*vec2(uAspect,1.));
      c+=glow*(g*.55 + .9*exp(-d*9.) + .35*exp(-d*3.2));
      float x=uv.x*uAspect;
      float far = uHorizon + .035 + .05*fbm(x*1.6 + uTravel*.04 + 3.);
      float near= uHorizon + .005 + .035*fbm(x*3.1 + uTravel*.09 + 11.);
      vec3 hillF=mix(c, vec3(.09,.15,.12), .75), hillN=vec3(.05,.09,.07);
      c=mix(c, hillF, smoothstep(far+.003, far-.003, y));
      c=mix(c, hillN, smoothstep(near+.003, near-.003, y));
      o=vec4(c,1.);
    }`);
  const skyU = U(skyP, ['uTime', 'uTravel', 'uAspect', 'uHorizon']);
  const skyVao = gl.createVertexArray(); gl.bindVertexArray(skyVao);
  const sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

  /* ---------- hierba ---------- */
  const grassP = prog(`#version 300 es
    layout(location=0) in vec2 aPos;
    layout(location=1) in vec4 aInst;   // x(-1..1), z(0..FIELD), altura, ángulo
    layout(location=2) in float aRand;
    uniform mat4 uProj, uView; uniform float uTime, uTravel, uField, uWide; uniform vec3 uMouse;
    out float vH, vRand, vFog;
    void main(){
      float z = mod(aInst.y - uTravel, uField) + .35;
      float x = aInst.x * (1.2 + z*.95);
      float hgt = aInst.z * (1. + z*.012);
      float ly = aPos.y, w = .055*(1. + z*.03)*uWide;
      float wind = sin(uTime*1.25 + x*.32 + z*.21)*.32 + sin(uTime*2.6 + aRand*6.28)*.09 + .12;
      vec2 dir = vec2(1., .25);
      vec2 toM = vec2(x, z) - uMouse.xy; float dm = length(toM);
      float push = uMouse.z * smoothstep(1.6, 0., dm);
      vec2 bend = dir*wind + (dm>0.001 ? normalize(toM) : vec2(0.))*push*1.4;
      float k = ly*ly;
      vec3 p = vec3(x + cos(aInst.w)*aPos.x*w*(1.-ly) + bend.x*k*hgt*.55,
                    ly*hgt*(1. - .25*length(bend)*k),
                    z + sin(aInst.w)*aPos.x*w*(1.-ly) + bend.y*k*hgt*.55);
      vH = ly; vRand = aRand; vFog = smoothstep(uField*.35, uField, z);
      gl_Position = uProj*uView*vec4(p,1.);
    }`,
  `#version 300 es
    precision highp float; in float vH, vRand, vFog; out vec4 o;
    void main(){
      vec3 base=vec3(.03,.06,.04), moss=vec3(.31,.42,.24), straw=vec3(.86,.77,.55);
      vec3 tip = mix(moss, straw, smoothstep(.55,1.,vRand));
      vec3 c = mix(base, tip, pow(vH,1.6));
      c += straw*.35*pow(vH,6.)*(.4+vRand);
      vec3 fogC = vec3(.42,.42,.3);
      c = mix(c, fogC, vFog*.85);
      o = vec4(c,1.);
    }`);
  const gU = U(grassP, ['uProj', 'uView', 'uTime', 'uTravel', 'uField', 'uMouse', 'uWide']);
  const gVao = gl.createVertexArray(); gl.bindVertexArray(gVao);
  // Hoja: tira de triángulos estrecha que acaba en punta
  const seg = 5, blade = [];
  for (let i = 0; i <= seg; i++) { const y = i / seg; blade.push(-.5, y, .5, y); }
  const bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(blade), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const inst = new Float32Array(BLADES * 4), rnd = new Float32Array(BLADES);
  for (let i = 0; i < BLADES; i++) {
    inst[i * 4] = Math.random() * 2 - 1;
    inst[i * 4 + 1] = Math.pow(Math.random(), .85) * FIELD;
    inst[i * 4 + 2] = .45 + Math.random() * .75;
    inst[i * 4 + 3] = Math.random() * Math.PI * 2;
    rnd[i] = Math.random();
  }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  const rb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, rb); gl.bufferData(gl.ARRAY_BUFFER, rnd, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);

  /* ---------- luciérnagas / polen ---------- */
  const fireP = prog(`#version 300 es
    layout(location=0) in vec4 a; uniform mat4 uProj, uView; uniform float uTime, uTravel, uField, uDpr;
    out float vA;
    void main(){
      float z = mod(a.y - uTravel*.9, uField*.6) + 1.;
      vec3 p = vec3(a.x*(1.+z*.8) + sin(uTime*.6+a.w*9.)*.3, .25 + a.z*1.6 + sin(uTime*.9+a.w*13.)*.15, z);
      vec4 c = uProj*uView*vec4(p,1.);
      gl_Position = c; gl_PointSize = uDpr*(10. + a.w*14.)/c.w;
      vA = (.45+.55*sin(uTime*(1.2+a.w)+a.w*20.)) * (1. - smoothstep(uField*.35, uField*.6, z));
    }`,
  `#version 300 es
    precision highp float; in float vA; out vec4 o;
    void main(){ float d=length(gl_PointCoord-.5); float g=smoothstep(.5,0.,d); o=vec4(vec3(1.,.9,.6)*g*vA, g*vA); }`);
  const fU = U(fireP, ['uProj', 'uView', 'uTime', 'uTravel', 'uField', 'uDpr']);
  const fVao = gl.createVertexArray(); gl.bindVertexArray(fVao);
  const fd = new Float32Array(FIRE * 4);
  for (let i = 0; i < FIRE; i++) { fd[i * 4] = Math.random() * 2 - 1; fd[i * 4 + 1] = Math.random() * FIELD * .6; fd[i * 4 + 2] = Math.random(); fd[i * 4 + 3] = Math.random(); }
  const fb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, fb); gl.bufferData(gl.ARRAY_BUFFER, fd, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  /* ---------- estado ---------- */
  const state = { scroll: 0, travel: 0, mx: 0, my: 0, mOn: 0, mTarget: 0, camH: 1.55 };
  let dpr = 1, W = 1, H = 1, visible = true, raf = 0, t0 = performance.now(), cam;
  const fov = 55 * Math.PI / 180;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75) * quality;
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  canvas.closest('.hero')?.classList.add('gl-on');
  new ResizeObserver(resize).observe(canvas); resize();

  const ground = (nx, ny) => {   // punto del suelo bajo el cursor
    if (!cam) return null;
    const th = Math.tan(fov / 2), a = W / H;
    const d = norm([cam.f[0] + nx * th * a * cam.x[0] + ny * th * cam.y[0], cam.f[1] + nx * th * a * cam.x[1] + ny * th * cam.y[1], cam.f[2] + nx * th * a * cam.x[2] + ny * th * cam.y[2]]);
    if (d[1] >= -0.01) return null;
    const t = -state.camH / d[1];
    return [d[0] * t, d[2] * t];
  };
  const onMove = (x, y) => {
    const r = canvas.getBoundingClientRect();
    const g = ground(((x - r.left) / r.width) * 2 - 1, -(((y - r.top) / r.height) * 2 - 1));
    if (g) { state.mx = g[0]; state.my = g[1]; state.mTarget = 1; } else state.mTarget = 0;
  };
  canvas.parentElement.addEventListener('pointermove', e => onMove(e.clientX, e.clientY), { passive: true });
  canvas.parentElement.addEventListener('pointerleave', () => state.mTarget = 0);

  new IntersectionObserver(([e]) => { if (!canvas.closest('.hero')?.classList.contains('gl-on')) return; visible = e.isIntersecting; last = 0; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);

  /* Calidad adaptativa: si va lento, menos hojas y menos resolución; si aún va lento, foto */
  let samples = [], last = 0, steps = 0;
  const adapt = now => {
    if (last) samples.push(now - last);
    last = now;
    if (samples.length < 30) return true;
    const ms = samples.sort((a, b) => a - b)[15]; samples = [];
    if (ms < 24) return true;
    if (steps < 4) {
      steps++; drawCount = Math.max(3000, Math.round(drawCount * .5)); quality = Math.max(.45, quality * .75); resize();
      return true;
    }
    if (ms > 40) {   // ni así llega: mostramos la foto
      canvas.closest('.hero')?.classList.replace('gl-on', 'gl-fail'); visible = false; return false;
    }
    return true;
  };

  function frame(now) {
    raf = 0; if (!visible) return;
    if (!adapt(now)) return;
    const t = (now - t0) / 1000 * (reduce ? .5 : 1);
    state.mOn += (state.mTarget - state.mOn) * .08;
    const travel = reduce ? 0 : t * .55 + state.scroll * 26;
    const camH = 1.55 - state.scroll * .8; state.camH = camH;
    cam = lookAt([0, camH, 0], [0, camH * .55 + .15, 12]);
    const proj = persp(fov, W / H, .05, 80);
    const horizon = .5 + (Math.atan2(camH - (camH * .55 + .15), 12) / fov);

    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.useProgram(skyP); gl.bindVertexArray(skyVao);
    gl.uniform1f(skyU.uTime, t); gl.uniform1f(skyU.uTravel, travel); gl.uniform1f(skyU.uAspect, W / H); gl.uniform1f(skyU.uHorizon, horizon);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(grassP); gl.bindVertexArray(gVao);
    gl.uniformMatrix4fv(gU.uProj, false, proj); gl.uniformMatrix4fv(gU.uView, false, cam.m);
    gl.uniform1f(gU.uTime, t); gl.uniform1f(gU.uTravel, travel); gl.uniform1f(gU.uField, FIELD);
    gl.uniform3f(gU.uMouse, state.mx, state.my, state.mOn);
    gl.uniform1f(gU.uWide, Math.min(3.2, Math.max(1, Math.sqrt(BLADES / drawCount) * .85)));
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, drawCount);

    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE); gl.depthMask(false);
    gl.useProgram(fireP); gl.bindVertexArray(fVao);
    gl.uniformMatrix4fv(fU.uProj, false, proj); gl.uniformMatrix4fv(fU.uView, false, cam.m);
    gl.uniform1f(fU.uTime, t); gl.uniform1f(fU.uTravel, travel); gl.uniform1f(fU.uField, FIELD); gl.uniform1f(fU.uDpr, dpr * 3);
    gl.drawArrays(gl.POINTS, 0, Math.round(FIRE * Math.min(1, drawCount / BLADES * 2)));
    gl.depthMask(true);

    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  window.CBMeadow = { setScroll: p => { state.scroll = p; } };
})();
