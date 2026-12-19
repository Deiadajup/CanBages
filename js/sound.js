/* Sonido de la portada de Can Bages: ambiente de prado (brisa, hierba y pájaros) y ladridos.
   Todo se genera en el navegador con Web Audio (sin archivos de audio).
   El sonido solo empieza cuando la persona lo activa. */
(() => {
  const box = document.getElementById('sound');
  if (!box) return;
  const KEY = 'cb-sound';
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} }
  };

  let ctx = null, master, music, sfx, verb, running = false, timer = 0;
  let volume = 0.6, enabled = false, heroVisible = true;

  /* ---------- Motor de audio: ambiente de prado ---------- */
  let noiseBuf = null, nextGust = 0, nextBird = 0, nextCuckoo = 0;
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 1; music.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 1.1; sfx.connect(master);
    // Reverberación de campo abierto (corta y suave)
    verb = ctx.createConvolver();
    const len = ctx.sampleRate * 1.8, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4); }
    verb.buffer = ir;
    const vg = ctx.createGain(); vg.gain.value = .35; verb.connect(vg).connect(music);
    // Ruido rosado para la brisa y la hierba
    const nl = ctx.sampleRate * 6; noiseBuf = ctx.createBuffer(1, nl, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < nl; i++) { const w = Math.random() * 2 - 1; b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0526; nd[i] = (b0 + b1 + b2 + w * .1848) * .22; }
    baseBreeze();
  }

  // Brisa de fondo, continua y muy suave
  function baseBreeze() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .3;
    const g = ctx.createGain(); g.gain.value = .16;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .05; lg.gain.value = .07; lfo.connect(lg).connect(g.gain);
    const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = .031; lg2.gain.value = 180; lfo2.connect(lg2).connect(lp.frequency);
    src.connect(lp).connect(g).connect(music); src.start(); lfo.start(); lfo2.start();
  }

  // Racha de brisa que pasa de un lado a otro, con susurro de hierba
  function gust(t) {
    const dur = 5 + Math.random() * 4, from = Math.random() < .5 ? -1 : 1, peak = .22 + Math.random() * .16;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .7;
    bp.frequency.setValueAtTime(300, t); bp.frequency.linearRampToValueAtTime(900 + Math.random() * 500, t + dur * .5); bp.frequency.linearRampToValueAtTime(350, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur);
    const pan = ctx.createStereoPanner(); pan.pan.setValueAtTime(from * .9, t); pan.pan.linearRampToValueAtTime(-from * .9, t + dur);
    // Susurro de hierba: agudos con pequeños golpes
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3200;
    const rg = ctx.createGain(); rg.gain.setValueAtTime(0, t); rg.gain.linearRampToValueAtTime(peak * .35, t + dur * .5); rg.gain.linearRampToValueAtTime(0, t + dur);
    const am = ctx.createOscillator(), amg = ctx.createGain(); am.frequency.value = 7 + Math.random() * 5; amg.gain.value = peak * .18; am.connect(amg).connect(rg.gain);
    src.connect(bp).connect(g).connect(pan);
    src.connect(hp).connect(rg).connect(pan);
    pan.connect(music);
    src.start(t, Math.random() * 4); src.stop(t + dur + .1); am.start(t); am.stop(t + dur + .1);
  }

  const birdOut = (t, pan, gain = 1) => { const p = ctx.createStereoPanner(); p.pan.value = pan; const g = ctx.createGain(); g.gain.value = gain; g.connect(p); p.connect(music); p.connect(verb); return g; };
  const tone = (out, t, f0, f1, dur, vol, type = 'sine') => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.012, dur * .25)); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  };
  // Cuatro cantos distintos
  const SONGS = [
    (t, out) => { // gorrión: piídos rápidos
      const n = 3 + Math.floor(Math.random() * 4), f = 3600 + Math.random() * 900;
      for (let i = 0; i < n; i++) { const s = t + i * (.11 + Math.random() * .04); tone(out, s, f * .85, f * (1.2 + Math.random() * .2), .07, .09); }
    },
    (t, out) => { // carbonero: «ti-tu, ti-tu»
      const hi = 3300 + Math.random() * 400, lo = hi * .78, n = 3 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) { const s = t + i * .32; tone(out, s, hi, hi * .97, .11, .1); tone(out, s + .15, lo, lo * .96, .13, .09); }
    },
    (t, out) => { // jilguero: trino con vibrato
      const o = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), g = ctx.createGain(), dur = .7 + Math.random() * .6;
      const f = 3800 + Math.random() * 800;
      o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * (.9 + Math.random() * .3), t + dur);
      m.frequency.value = 28 + Math.random() * 16; mg.gain.value = 420; m.connect(mg).connect(o.frequency);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .05); g.gain.setValueAtTime(.07, t + dur - .12); g.gain.linearRampToValueAtTime(0, t + dur);
      const am = ctx.createOscillator(), ag = ctx.createGain(); am.frequency.value = 18; ag.gain.value = .035; am.connect(ag).connect(g.gain);
      o.connect(g).connect(out); [o, m, am].forEach(x => { x.start(t); x.stop(t + dur + .05); });
    },
    (t, out) => { // mirlo: frase silbada que sube y baja
      const base = 1900 + Math.random() * 500, notes = [1, 1.25, 1.12, 1.5, 1.33].slice(0, 3 + Math.floor(Math.random() * 3));
      let s = t; notes.forEach((r, i) => { const d = .14 + Math.random() * .1; tone(out, s, base * r, base * r * (i % 2 ? .94 : 1.06), d, .085); s += d + .03; });
    },
  ];
  function bird(t) {
    const out = birdOut(t, Math.random() * 1.6 - .8, .7 + Math.random() * .6);
    SONGS[Math.floor(Math.random() * SONGS.length)](t, out);
    // a veces contesta otro pájaro del otro lado
    if (Math.random() < .35) { const o2 = birdOut(t, Math.random() * 1.6 - .8, .5); SONGS[Math.floor(Math.random() * SONGS.length)](t + .9 + Math.random(), o2); }
  }
  function cuckoo(t) { // cuco lejano
    const out = birdOut(t, Math.random() * 1.2 - .6, .55);
    for (let k = 0; k < 2; k++) { const s = t + k * 1.1; tone(out, s, 700, 690, .28, .08); tone(out, s + .32, 560, 550, .42, .07); }
  }

  function schedule() {
    const now = ctx.currentTime, ahead = now + .6;
    while (nextGust < ahead) { gust(nextGust); nextGust += 4 + Math.random() * 6; }
    while (nextBird < ahead) { bird(nextBird); nextBird += 1.2 + Math.random() * 3.2; }
    while (nextCuckoo < ahead) { cuckoo(nextCuckoo); nextCuckoo += 22 + Math.random() * 25; }
  }

  function applyGain(fast) {
    if (!ctx) return;
    const target = enabled ? volume * (heroVisible ? .9 : 0) : 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, fast ? .05 : .8);
  }

  function start() {
    if (!ctx) build();
    ctx.resume();
    if (!running) {
      running = true;
      nextGust = ctx.currentTime + .5; nextBird = ctx.currentTime + .4; nextCuckoo = ctx.currentTime + 9;
      timer = setInterval(schedule, 150); schedule();
    }
    applyGain();
  }

  /* Ladrido: dos «guau» cortos. size 0.7 (pequeño) … 1.3 (grande) */
  function bark(size = 1) {
    if (!enabled || !ctx) return;
    const t0 = ctx.currentTime + .02, pitch = 1 / size;
    [0, .27].forEach((dt, k) => {
      const t = t0 + dt, dur = .2 - k * .03;
      const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square';
      const f0 = (k ? 470 : 520) * pitch;
      o.frequency.setValueAtTime(f0 * .8, t); o.frequency.linearRampToValueAtTime(f0, t + .025); o.frequency.exponentialRampToValueAtTime(f0 * .42, t + dur);
      o2.frequency.setValueAtTime(f0 * .5, t); o2.frequency.exponentialRampToValueAtTime(f0 * .25, t + dur);
      const g2 = ctx.createGain(); g2.gain.value = .35;
      const nb = ctx.createBuffer(1, ctx.sampleRate * .25, ctx.sampleRate), nd = nb.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
      const ns = ctx.createBufferSource(); ns.buffer = nb; const ng = ctx.createGain(); ng.gain.value = .45;
      const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 950 * pitch; f1.Q.value = 1.4;
      const f2 = ctx.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 2200 * pitch; f2.gain.value = 7;
      const sh = ctx.createWaveShaper(); const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.4); } sh.curve = curve;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.55, t + .012); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(sh); o2.connect(g2).connect(sh); ns.connect(ng).connect(sh);
      sh.connect(f1).connect(f2).connect(g); g.connect(sfx); g.connect(verb);
      o.start(t); o2.start(t); ns.start(t); o.stop(t + dur + .02); o2.stop(t + dur + .02); ns.stop(t + dur + .02);
    });
  }

  /* ---------- Controles ---------- */
  const toggle = box.querySelector('.sound-toggle'), range = box.querySelector('input[type=range]');
  const ui = () => {
    toggle.setAttribute('aria-pressed', enabled);
    toggle.setAttribute('aria-label', enabled ? 'Silenciar' : 'Activar sonido');
    toggle.querySelector('.lbl').textContent = enabled ? 'Sonido activado' : 'Sonido desactivado';
    box.classList.toggle('is-on', enabled);
    range.value = Math.round(volume * 100);
    range.style.setProperty('--fill', range.value + '%');
  };
  const choose = on => {
    enabled = on; box.dataset.state = 'ctl';
    store.set({ on, volume });
    if (on) start(); else applyGain(true);
    ui();
  };
  box.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => choose(b.dataset.sound === 'on')));
  toggle.addEventListener('click', () => choose(!enabled));
  range.addEventListener('input', () => {
    volume = range.value / 100; range.style.setProperty('--fill', range.value + '%');
    if (volume > 0 && !enabled) { choose(true); return; }
    store.set({ on: enabled, volume }); applyGain(true);
  });

  // Si ya eligió antes: se muestra el control pequeño. El audio arranca con su primer toque en la página.
  const saved = store.get();
  if (saved) {
    volume = typeof saved.volume === 'number' ? saved.volume : .6;
    box.dataset.state = 'ctl'; enabled = false; ui();
    if (saved.on) {
      const resume = () => { removeEventListener('pointerdown', resume); removeEventListener('keydown', resume); choose(true); };
      addEventListener('pointerdown', resume, { once: true }); addEventListener('keydown', resume, { once: true });
      toggle.querySelector('.lbl').textContent = 'Toca para oír la música';
    }
  } else { box.dataset.state = 'ask'; ui(); }

  // La música baja al salir de la portada y vuelve al subir
  const hero = document.querySelector('.hero');
  if (hero) new IntersectionObserver(([e]) => { heroVisible = e.intersectionRatio > .15; applyGain(); }, { threshold: [0, .15, .5] }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : enabled && ctx.resume(); });

  window.CBSound = { bark, get enabled() { return enabled; } };
})();
