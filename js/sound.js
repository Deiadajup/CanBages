/* Sonido de la portada de Can Bages: música tranquila de pradera y ladridos.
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

  let ctx = null, master, music, sfx, verb, delay, running = false, timer = 0, nextBar = 0, bar = 0, nextPluck = 0, nextBird = 0;
  let volume = 0.6, enabled = false, heroVisible = true;

  /* ---------- Motor de audio ---------- */
  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = 1; music.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = 1.1; sfx.connect(master);
    // Reverberación generada
    verb = ctx.createConvolver();
    const len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    verb.buffer = ir;
    const vg = ctx.createGain(); vg.gain.value = .55; verb.connect(vg).connect(music);
    // Eco suave
    delay = ctx.createDelay(1); delay.delayTime.value = .42;
    const fb = ctx.createGain(); fb.gain.value = .32; const df = ctx.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 2600;
    delay.connect(df).connect(fb).connect(delay); df.connect(verb); df.connect(music);
    wind();
  }

  const N = m => 440 * Math.pow(2, (m - 69) / 12);     // nota MIDI a Hz
  // Re mayor: D(add9) · Bm7 · Gmaj7 · Asus4
  const CHORDS = [[50, 57, 62, 64, 66], [47, 54, 59, 62, 66], [43, 50, 59, 62, 66], [45, 52, 59, 62, 64]];
  const PENTA = [74, 76, 78, 81, 83, 86, 88, 90];
  const BAR = 8;

  function pad(notes, t) {
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500, t + 4); f.frequency.linearRampToValueAtTime(800, t + BAR + 2);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.075, t + 2.8); g.gain.setValueAtTime(.075, t + BAR - 1); g.gain.linearRampToValueAtTime(0, t + BAR + 2.5);
    f.connect(g); g.connect(music); g.connect(verb);
    notes.forEach((m, i) => {
      [-5, 5].forEach(dt => {
        const o = ctx.createOscillator(); o.type = i === 0 ? 'sine' : 'triangle';
        o.frequency.value = N(m + (i === 0 ? 0 : 12)); o.detune.value = dt;
        o.connect(f); o.start(t); o.stop(t + BAR + 2.6);
      });
    });
    const b = ctx.createOscillator(), bg = ctx.createGain(); b.type = 'sine'; b.frequency.value = N(notes[0] - 12);
    bg.gain.setValueAtTime(0, t); bg.gain.linearRampToValueAtTime(.09, t + 1.5); bg.gain.linearRampToValueAtTime(0, t + BAR + 1);
    b.connect(bg).connect(music); b.start(t); b.stop(t + BAR + 1.2);
  }

  function pluck(t) {
    const m = PENTA[Math.floor(Math.random() * PENTA.length)];
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = N(m); o2.frequency.value = N(m) * 2;
    const g2 = ctx.createGain(); g2.gain.value = .18;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.085, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + 2.2);
    p.pan.value = Math.random() * 1.2 - .6;
    o.connect(g); o2.connect(g2).connect(g); g.connect(p); p.connect(music); p.connect(delay); p.connect(verb);
    o.start(t); o2.start(t); o.stop(t + 2.3); o2.stop(t + 2.3);
  }

  function bird(t) {
    const n = 2 + Math.floor(Math.random() * 4), base = 2600 + Math.random() * 1400, p = ctx.createStereoPanner();
    p.pan.value = Math.random() * 1.6 - .8; p.connect(music); p.connect(verb);
    for (let i = 0; i < n; i++) {
      const s = t + i * (.09 + Math.random() * .05), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * .3), s + .06);
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.022, s + .01); g.gain.exponentialRampToValueAtTime(.0005, s + .08);
      o.connect(g).connect(p); o.start(s); o.stop(s + .1);
    }
  }

  function wind() {
    const len = ctx.sampleRate * 4, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < len; i++) { b = .985 * b + .015 * (Math.random() * 2 - 1); d[i] = b * 3.5; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .6;
    const g = ctx.createGain(); g.gain.value = .05;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .07; lg.gain.value = .03; lfo.connect(lg).connect(g.gain);
    src.connect(f).connect(g).connect(music); src.start(); lfo.start();
  }

  function schedule() {
    const now = ctx.currentTime, ahead = now + .6;
    while (nextBar < ahead) { pad(CHORDS[bar % CHORDS.length], nextBar); bar++; nextBar += BAR; }
    while (nextPluck < ahead) { if (Math.random() < .62) pluck(nextPluck); nextPluck += [.5, .75, 1, 1.5][Math.floor(Math.random() * 4)]; }
    while (nextBird < ahead) { bird(nextBird); nextBird += 4 + Math.random() * 7; }
  }

  function applyGain(fast) {
    if (!ctx) return;
    const target = enabled ? volume * (heroVisible ? .7 : 0) : 0;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(target, ctx.currentTime, fast ? .05 : .8);
  }

  function start() {
    if (!ctx) build();
    ctx.resume();
    if (!running) {
      running = true;
      nextBar = nextPluck = ctx.currentTime + .1; nextBird = ctx.currentTime + 3;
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
