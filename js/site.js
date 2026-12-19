/* Can Bages: navegación, transiciones y animaciones de scroll (GSAP + ScrollTrigger + Lenis) */
(() => {
  const d = document, $ = (s, r = d) => r.querySelector(s), $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap && window.ScrollTrigger && window.SplitText;
  const curtain = $('#curtain');
  const showAll = () => $$('[data-lines],[data-chars]').forEach(el => el.style.visibility = 'visible');

  /* ---------- Menú móvil ---------- */
  const drawer = $('#drawer'), burger = $('.burger'), closeBtn = $('#drawer .close');
  const openDrawer = open => {
    burger.setAttribute('aria-expanded', open);
    if (!G || reduce) { drawer.style.visibility = open ? 'visible' : 'hidden'; drawer.style.clipPath = 'none'; return; }
    if (open) {
      gsap.set(drawer, { visibility: 'visible' });
      gsap.fromTo(drawer, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: .7, ease: 'expo.inOut' });
      gsap.fromTo($$('#drawer li a'), { yPercent: 110 }, { yPercent: 0, duration: .8, stagger: .05, ease: 'expo.out', delay: .25 });
    } else {
      gsap.to(drawer, { clipPath: 'inset(0 0 100% 0)', duration: .6, ease: 'expo.inOut', onComplete: () => gsap.set(drawer, { visibility: 'hidden' }) });
    }
  };
  burger?.addEventListener('click', () => openDrawer(true));
  closeBtn?.addEventListener('click', () => openDrawer(false));
  d.addEventListener('keydown', e => { if (e.key === 'Escape' && burger?.getAttribute('aria-expanded') === 'true') openDrawer(false); });

  /* ---------- Formulario de reserva y mapa (funcionan aunque no haya animaciones) ---------- */
  initForm(); initMap(); initHours(); initReviews(); initFaq(); initCalc();

  if (!G) {
    if (curtain) curtain.style.visibility = 'hidden';
    showAll();
    return;
  }
  /* Con «reducir movimiento» activado en el sistema se mantienen las animaciones suaves
     y se quitan el scroll suave, los efectos fijados y el parallax. */
  const soft = reduce;

  gsap.registerPlugin(ScrollTrigger, SplitText, window.ScrambleTextPlugin);
  const mm = gsap.matchMedia();

  /* ---------- Scroll suave ---------- */
  let lenis = null;
  if (!soft) {
    lenis = new Lenis({ lerp: .085 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
      const id = a.getAttribute('href');
      if (id.length > 1 && $(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -60, duration: 1.4 }); }
    }));
  }
  const onScroll = fn => lenis ? lenis.on('scroll', fn)
    : addEventListener('scroll', () => fn({ scroll: scrollY, limit: d.documentElement.scrollHeight - innerHeight }), { passive: true });

  /* ---------- Cabecera: se esconde al bajar, vuelve al subir ---------- */
  const top = $('.top'), prog = $('.progress'); let lastY = 0;
  onScroll(({ scroll, limit }) => {
    if (prog) prog.style.transform = `scaleX(${limit ? scroll / limit : 0})`;
    top.classList.toggle('solid', scroll > innerHeight * .8);
    top.classList.toggle('hide', scroll > lastY && scroll > innerHeight * .5);
    lastY = scroll;
  });

  /* ---------- Cortina: entrada de página ---------- */
  const label = $('#curtain .label span'), count = $('#curtain .count'), bar = $('#curtain .bar');
  let first = false;
  try { first = !sessionStorage.getItem('cb-v'); sessionStorage.setItem('cb-v', '1'); } catch (e) {}
  curtain.style.animation = 'none';
  const intro = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
  if (first) {
    label.textContent = 'Can Bages';
    const o = { v: 0 };
    intro.from(label, { yPercent: 110, duration: .9, ease: 'expo.out' })
      .to(o, { v: 100, duration: 1.3, ease: 'power2.inOut', onUpdate: () => count.textContent = Math.round(o.v) }, 0)
      .to(bar, { scaleX: 1, duration: 1.3, ease: 'power2.inOut' }, 0);
  } else {
    count.textContent = '';
    intro.from(label, { yPercent: 110, duration: .6, ease: 'expo.out' });
  }
  intro.to(label, { yPercent: -110, duration: .5, ease: 'expo.in' })
    .to(curtain, soft ? { opacity: 0, duration: .6 } : { clipPath: 'inset(0 0 100% 0)', duration: 1 }, '-=.15')
    .add(() => gsap.set(curtain, { visibility: 'hidden', opacity: 1 }))
    .add(initAnimations, '-=.75');

  /* ---------- Cortina: salida hacia otra página ---------- */
  d.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank') return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname) || (url.pathname === location.pathname && url.hash)) return;
    e.preventDefault();
    if (burger?.getAttribute('aria-expanded') === 'true') burger.setAttribute('aria-expanded', 'false');
    label.textContent = a.dataset.label || a.textContent.trim();
    count.textContent = '';
    gsap.set(curtain, { visibility: 'visible' });
    gsap.timeline()
      .fromTo(curtain, soft ? { clipPath: 'inset(0% 0 0 0)', opacity: 0 } : { clipPath: 'inset(100% 0 0 0)' }, soft ? { opacity: 1, duration: .45 } : { clipPath: 'inset(0% 0 0 0)', duration: .75, ease: 'expo.inOut' })
      .fromTo(label, { yPercent: 110 }, { yPercent: 0, duration: .5, ease: 'expo.out' }, '-=.25')
      .add(() => { location.href = url.href; });
  });
  addEventListener('pageshow', e => { if (e.persisted) gsap.set(curtain, { visibility: 'hidden' }); });

  /* =================== ANIMACIONES =================== */
  function initAnimations() {
    /* Titulares: letras que suben */
    $$('[data-chars]').forEach(el => {
      const s = SplitText.create(el, { type: 'lines,words,chars', mask: 'lines' });
      el.style.visibility = 'visible';
      gsap.from(s.chars, { yPercent: 115, duration: 1.15, ease: 'expo.out', stagger: .028,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    /* Párrafos: líneas que suben */
    $$('[data-lines]').forEach(el => {
      const s = SplitText.create(el, { type: 'lines', mask: 'lines' });
      el.style.visibility = 'visible';
      gsap.from(s.lines, { yPercent: 105, duration: 1, ease: 'expo.out', stagger: .08,
        scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });

    /* Texto que se ilumina palabra a palabra con el scroll */
    $$('[data-scrub]').forEach(el => {
      const s = SplitText.create(el, { type: 'words' });
      gsap.fromTo(s.words, { opacity: .14 }, { opacity: 1, ease: 'none', stagger: .1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 42%', scrub: true } });
    });

    /* Texto que se descifra */
    $$('[data-scramble]').forEach(el => {
      const txt = el.textContent, digits = /^[\d\s]+$/.test(txt.trim());
      gsap.to(el, { duration: 1.3, scrambleText: { text: txt, chars: digits ? '0123456789' : 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', speed: .5, revealDelay: .25 },
        scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* Contadores */
    $$('[data-count]').forEach(el => {
      const to = +el.dataset.count, from = +(el.dataset.from || 0), o = { v: from };
      const fmt = v => Math.round(v).toLocaleString('es-ES');
      el.textContent = fmt(from);
      gsap.to(o, { v: to, duration: 2, ease: 'power3.out', onUpdate: () => el.textContent = fmt(o.v),
        scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* Fotos: se destapan de abajo arriba y luego flotan con el scroll */
    $$('.clip').forEach(box => {
      const img = $('img', box);
      gsap.fromTo(box, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut',
        scrollTrigger: { trigger: box, start: 'top 90%', once: true } });
      if (soft) return;
      gsap.fromTo(img, { scale: 1.35 }, { scale: 1.08, duration: 1.8, ease: 'expo.out',
        scrollTrigger: { trigger: box, start: 'top 90%', once: true } });
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none',
        scrollTrigger: { trigger: box, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* Elementos que entran escalonados */
    $$('[data-stagger]').forEach(list => {
      gsap.from(list.children, { y: 40, opacity: 0, duration: 1, ease: 'expo.out', stagger: .08,
        scrollTrigger: { trigger: list, start: 'top 85%', once: true } });
    });

    if (location.hash && $(location.hash)) setTimeout(() => lenis ? lenis.scrollTo(location.hash, { offset: -70, immediate: true }) : $(location.hash).scrollIntoView(), 50);
    if (soft) { softPanels(); explore(); cursor(); magnetic(); ScrollTrigger.refresh(); return; }
    hero(); pageHero(); night(); horizontal(); marquee(); explore(); curve(); stickList(); cards(); footer(); cursor(); magnetic();
    ScrollTrigger.refresh();
  }

  /* Portada: la foto enmarcada se abre a pantalla completa y el título se ensancha */
  function hero() {
    const h = $('.hero'); if (!h) return;
    const media = $('.hero-media', h), img = $('img', media), title = $('.hero-title', h);
    const gl = h.classList.contains('gl-on');
    const tl = gsap.timeline({ scrollTrigger: { trigger: h, start: 'top top', end: '+=140%', pin: true, scrub: 1,
      onUpdate: s => window.CBMeadow?.setScroll(s.progress) } });
    if (!gl) tl.to(media, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none' }, 0).to(img, { scale: 1, ease: 'none' }, 0);
    tl.to(title, { fontVariationSettings: () => innerWidth > 700 ? '"wdth" 125' : '"wdth" 84', scale: () => innerWidth > 700 ? 1.15 : 1, ease: 'none' }, 0)
      .to(title, { yPercent: -60, opacity: 0, ease: 'power1.in' }, .45)
      .to('.hero-tag, .scroll-cue', { opacity: 0, ease: 'none', duration: .2 }, 0)
      .to('.hero-foot', { y: -30, ease: 'none', duration: 1 }, 0);
  }

  /* Cabecera de las páginas interiores: la foto se queda atrás */
  function pageHero() {
    const p = $('.phero'); if (!p) return;
    const img = $('.pmedia img', p);
    gsap.from(img, { scale: 1.25, duration: 2.2, ease: 'expo.out' });
    gsap.to(img, { yPercent: 14, ease: 'none', scrollTrigger: { trigger: p, start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.phero-in', { yPercent: -30, opacity: .2, ease: 'none', scrollTrigger: { trigger: p, start: 'top top', end: 'bottom top', scrub: true } });
  }

  /* El turno de noche: la foto se encoge a un recuadro y aparecen las frases */
  function night() {
    const n = $('.night'); if (!n) return;
    const media = $('.night-media', n), lines = $$('.night-lines li > span', n), title = $('.night-title', n);
    const tl = gsap.timeline({ scrollTrigger: { trigger: n, start: 'top top', end: '+=220%', pin: true, scrub: 1,
      onEnter: () => gsap.to(title, { duration: 1.1, scrambleText: { text: title.dataset.text, chars: 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', speed: .5 } }) } });
    tl.fromTo(media, { clipPath: 'inset(0% 0% 0% 0% round 0px)' }, { clipPath: () => innerWidth > 700 ? 'inset(11% 33% 56% 33% round 10px)' : 'inset(15% 8% 58% 8% round 10px)', ease: 'power2.inOut', duration: 1 })
      .from(lines, { yPercent: 110, stagger: .35, duration: .5, ease: 'power3.out' }, .55)
      .to(lines[lines.length - 1], { color: 'var(--straw)', duration: .2 }, '>-0.1')
      .from('.night-copy > *', { y: 40, opacity: 0, stagger: .15, duration: .4 }, '>')
      .to({}, { duration: .4 });
  }

  /* Lo que nos hace diferentes: paneles que pasan de lado */
  function horizontal() {
    const wrap = $('.hwrap'); if (!wrap) return;
    const track = $('.htrack', wrap);
    mm.add('(min-width: 701px)', () => {
      const dist = () => track.scrollWidth - innerWidth;
      const move = gsap.to(track, { x: () => -dist(), ease: 'none',
        scrollTrigger: { trigger: wrap, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 1, invalidateOnRefresh: true,
          onUpdate: s => { const b = $('.hprogress i', wrap); if (b) b.style.transform = `scaleX(${s.progress})`; } } });
      $$('.panel', track).forEach(p => {
        gsap.fromTo($('img', p), { xPercent: 6 }, { xPercent: -6, ease: 'none',
          scrollTrigger: { trigger: p, containerAnimation: move, start: 'left right', end: 'right left', scrub: true } });
        gsap.from($$('.panel-in > *', p), { y: 50, opacity: 0, stagger: .1, duration: 1, ease: 'expo.out',
          scrollTrigger: { trigger: p, containerAnimation: move, start: 'left 70%', once: true } });
      });
    });
    mm.add('(max-width: 700px)', () => {
      $$('.panel', track).forEach(p => gsap.from(p, { y: 80, opacity: 0, duration: 1, ease: 'expo.out',
        scrollTrigger: { trigger: p, start: 'top 88%', once: true } }));
    });
  }

  /* Cinta de palabras: va sola y acelera con el scroll */
  function marquee() {
    $$('.marquee').forEach(m => {
      const inner = $('.marquee-in', m);
      inner.innerHTML += inner.innerHTML;
      const loop = gsap.to(inner, { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
      ScrollTrigger.create({ trigger: m, start: 'top bottom', end: 'bottom top', onUpdate: s => {
        const v = s.getVelocity() / 260;
        gsap.to(loop, { timeScale: (s.direction) * Math.max(1, Math.min(6, Math.abs(v))), duration: .3, overwrite: true });
        gsap.to(loop, { timeScale: s.direction, duration: 1.2, delay: .3, overwrite: false });
      } });
    });
  }

  /* Lista de secciones: una foto sigue al cursor */
  function explore() {
    const list = $('.explore'), peek = $('.peek'); if (!list || !peek) return;
    const imgs = $$('img', peek);
    const xTo = gsap.quickTo(peek, 'x', { duration: .55, ease: 'power3' }), yTo = gsap.quickTo(peek, 'y', { duration: .55, ease: 'power3' });
    list.addEventListener('mousemove', e => { xTo(e.clientX + 24); yTo(e.clientY - 110); });
    $$('a', list).forEach((a, i) => {
      a.addEventListener('mouseenter', () => { imgs.forEach((im, j) => im.classList.toggle('on', i === j)); gsap.to(peek, { opacity: 1, scale: 1, duration: .45, ease: 'expo.out' }); });
    });
    list.addEventListener('mouseleave', () => gsap.to(peek, { opacity: 0, scale: .6, duration: .4, ease: 'expo.out' }));
  }

  /* Cierre: el borde curvo se aplana al entrar */
  function curve() {
    $$('.curve').forEach(c => gsap.fromTo(c, { borderTopLeftRadius: '50% 14vw', borderTopRightRadius: '50% 14vw' },
      { borderTopLeftRadius: '50% 0vw', borderTopRightRadius: '50% 0vw', ease: 'none',
        scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 25%', scrub: true } }));
  }

  /* Lista con foto fija: cada punto destapa su foto */
  function stickList() {
    $$('[data-stick]').forEach(sec => {
      const imgs = $$('.stick-media img', sec), cap = $('.stick-media .cap', sec), steps = $$('.steps li', sec);
      mm.add('(min-width: 1041px)', () => {
        steps.forEach((li, i) => {
          if (i === 0 || !imgs[i]) return;
          gsap.fromTo(imgs[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
            scrollTrigger: { trigger: li, start: 'top 85%', end: 'top 35%', scrub: true,
              onToggle: s => { if (cap) cap.textContent = (s.isActive || s.progress === 1 ? imgs[i] : imgs[i - 1]).alt; } } });
        });
      });
    });
  }

  /* Tarjetas apiladas: la anterior se encoge cuando llega la siguiente */
  function cards() {
    mm.add('(min-width: 1041px)', () => {
      const cs = $$('.stack .card');
      cs.forEach((c, i) => {
        const next = cs[i + 1]; if (!next) return;
        gsap.to(c, { scale: .94, filter: 'brightness(.78)', ease: 'none',
          scrollTrigger: { trigger: next, start: 'top 65%', end: 'top 14%', scrub: true } });
      });
    });
  }

  /* Pie: el nombre gigante se ensancha al aparecer */
  function footer() {
    const g = $('.foot .giant'); if (!g) return;
    gsap.fromTo(g, { fontVariationSettings: '"wdth" 62', yPercent: 40 }, { fontVariationSettings: '"wdth" 92', yPercent: 0, ease: 'none',
      scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
  }


  /* Modo suave: los paneles entran con un fundido al llegar a ellos */
  function softPanels() {
    $$('.panel, .card, .night-lines li > span').forEach(p => gsap.from(p, { opacity: 0, y: 24, duration: .9, ease: 'power2.out',
      scrollTrigger: { trigger: p, start: 'top 90%', once: true } }));
  }

  /* Cursor propio: un anillo que sigue al ratón y crece sobre enlaces */
  function cursor() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const c = $('.cursor'); if (!c) return;
    d.documentElement.classList.add('has-cursor');
    const span = $('span', c);
    window.CBCursorLabel = txt => { c.classList.toggle('label', !!txt); c.classList.remove('link'); span.textContent = txt || ''; };
    const xTo = gsap.quickTo(c, 'x', { duration: .45, ease: 'power3' }), yTo = gsap.quickTo(c, 'y', { duration: .45, ease: 'power3' });
    addEventListener('pointermove', e => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
    d.addEventListener('pointerover', e => {
      const lab = e.target.closest('[data-cursor]'), link = e.target.closest('a,button,label,summary,input,select,textarea');
      c.classList.toggle('link', !!link);
      c.classList.toggle('label', !link && !!lab);
      span.textContent = !link && lab ? lab.dataset.cursor : '';
    });
    d.addEventListener('pointerleave', () => gsap.to(c, { opacity: 0, duration: .2 }));
    d.addEventListener('pointerenter', () => gsap.to(c, { opacity: 1, duration: .2 }));
  }

  /* Botones magnéticos: se acercan un poco al ratón */
  function magnetic() {
    if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    $$('.btn').forEach(b => {
      const xTo = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), yTo = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .4); });
      b.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
    });
  }


  /* Opiniones: arrastrar con el ratón y botones */
  function initReviews() {
    const tr = $('#rv'); if (!tr) return;
    const step = () => (tr.firstElementChild?.offsetWidth || 400) + 18;
    $$('[data-rv]').forEach(b => b.addEventListener('click', () => tr.scrollBy({ left: +b.dataset.rv * step(), behavior: reduce ? 'auto' : 'smooth' })));
    let down = false, sx = 0, sl = 0, moved = false;
    tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = false; sx = e.clientX; sl = tr.scrollLeft; tr.classList.add('drag'); });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - sx; if (Math.abs(dx) > 4) moved = true; tr.scrollLeft = sl - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = false; tr.classList.remove('drag');
      const i = Math.round(tr.scrollLeft / step()); tr.scrollTo({ left: i * step(), behavior: reduce ? 'auto' : 'smooth' }); });
    tr.addEventListener('click', e => { if (moved) e.preventDefault(); }, true);
    tr.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); tr.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * step(), behavior: 'smooth' }); } });
  }

  /* Preguntas: se abren y cierran con animación */
  function initFaq() {
    $$('.faq-item').forEach(it => {
      const sum = $('summary', it), ans = $('.faq-a', it);
      sum.addEventListener('click', e => {
        if (!window.gsap || reduce) return;
        e.preventDefault();
        if (it.open) {
          gsap.to(ans, { height: 0, duration: .45, ease: 'power3.inOut', onComplete: () => { it.open = false; gsap.set(ans, { clearProps: 'height' }); window.ScrollTrigger?.refresh(); } });
        } else {
          it.open = true;
          gsap.fromTo(ans, { height: 0 }, { height: 'auto', duration: .55, ease: 'power3.out', onComplete: () => window.ScrollTrigger?.refresh() });
          gsap.from($('p', ans), { y: 16, opacity: 0, duration: .5, delay: .1, ease: 'power2.out' });
        }
      });
    });
  }

  /* Calculadora de precio: barra, casillas para escribir y botones */
  function initCalc() {
    const box = $('#calcula'); if (!box) return;
    const P1 = +box.dataset.p1, P2 = +box.dataset.p2, MAXD = 365, MAXP = 10;
    const r = $('#cdias'), dn = $('#cdias-n'), dogsI = $('#cperros'), minus = $('#cmenos'), plus = $('#cmas'), rec = $('#crec');
    const tot = $('#ctotal'), des = $('#cdesglose'), nota = $('#cnota');
    let days = 7, dogs = 1, shown = 0;
    const eur = v => v.toLocaleString('es-ES');
    const clamp = (v, a, b) => Math.min(b, Math.max(a, Math.round(v) || a));
    const render = (from) => {
      if (from !== 'range') r.value = Math.min(+r.max, days);
      if (from !== 'days') dn.value = days;
      if (from !== 'dogs') dogsI.value = dogs;
      r.style.setProperty('--fill', ((Math.min(+r.max, days) - 1) / (r.max - 1) * 100) + '%');
      r.setAttribute('aria-valuetext', days + (days === 1 ? ' día' : ' días'));
      minus.disabled = dogs <= 1; plus.disabled = dogs >= MAXP;
      const perDay = P1 + P2 * (dogs - 1), total = days * perDay;
      des.textContent = `${days} ${days === 1 ? 'día' : 'días'} × ${eur(P1)} € (primer perro)` + (dogs > 1 ? ` + ${days} × ${eur(P2)} € × ${dogs - 1} ${dogs === 2 ? 'perro más' : 'perros más'}` : '') + (rec.checked ? ' + recogida a valorar' : '');
      nota.textContent = days > 90 ? 'Más de 3 meses: descuento de hasta el 50 %. El precio final será menor.'
        : days > 30 ? 'Más de 30 días: tiene descuento. El precio final será menor.' : '';
      if (window.gsap && !reduce) { const o = { v: shown }; gsap.to(o, { v: total, duration: .5, ease: 'power3.out', overwrite: true, onUpdate: () => tot.textContent = eur(Math.round(o.v)) }); }
      else tot.textContent = eur(total);
      shown = total;
    };
    r.addEventListener('input', () => { days = +r.value; render('range'); });
    // Escribir a mano: se calcula al escribir y se corrige al salir de la casilla
    dn.addEventListener('input', () => { if (dn.value !== '') { days = clamp(+dn.value, 1, MAXD); render('days'); } });
    dn.addEventListener('change', () => { days = clamp(+dn.value, 1, MAXD); render(); });
    dogsI.addEventListener('input', () => { if (dogsI.value !== '') { dogs = clamp(+dogsI.value, 1, MAXP); render('dogs'); } });
    dogsI.addEventListener('change', () => { dogs = clamp(+dogsI.value, 1, MAXP); render(); });
    [dn, dogsI].forEach(i => i.addEventListener('focus', () => i.select()));
    minus.addEventListener('click', () => { dogs = Math.max(1, dogs - 1); render(); });
    plus.addEventListener('click', () => { dogs = Math.min(MAXP, dogs + 1); render(); });
    rec.addEventListener('change', () => render());
    // Se sincroniza con las fechas y los perros del formulario
    const ent = $('#entrada'), sal = $('#salida'), dogsBox = $('#dogs');
    const syncDates = () => {
      if (!ent?.value || !sal?.value) return;
      const n = Math.round((new Date(sal.value) - new Date(ent.value)) / 864e5);
      if (n >= 1) { days = Math.min(MAXD, n); render(); }
    };
    ent?.addEventListener('change', syncDates); sal?.addEventListener('change', syncDates);
    if (dogsBox) new MutationObserver(() => { dogs = Math.min(MAXP, Math.max(1, $$('.dog', dogsBox).length)); render(); }).observe(dogsBox, { childList: true });
    $('#recogida')?.addEventListener('change', e => { rec.checked = e.target.checked; render(); });
    render();
  }

  /* Horario de hoy, según la hora de Castellar del Vallès */
  function initHours() {
    const els = $$('[data-hoy]'); if (!els.length) return;
    const update = () => {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
        .formatToParts(new Date()).map(p => [p.type, p.value]));
      const day = parts.weekday, m = +parts.month, mins = +parts.hour * 60 + +parts.minute;
      const summer = m >= 4 && m <= 10;
      const pm = summer ? [17, 19] : [16, 18];
      let text, open = false;
      const inR = (a, b) => mins >= a * 60 && mins < b * 60;
      if (day === 'domingo') text = 'Hoy domingo: cerrado al público.';
      else if (day === 'sábado') {
        text = 'Hoy sábado: salidas de 10:00 a 12:00 y entradas de 12:00 a 14:00.';
        open = inR(10, 14);
      } else {
        text = `Hoy ${day}: salidas de 10:00 a 12:00 y entradas de 12:00 a 14:00 y de ${pm[0]}:00 a ${pm[1]}:00.`;
        open = inR(10, 14) || inR(pm[0], pm[1]);
      }
      if (open) text = 'Abierto ahora. ' + text;
      els.forEach(el => { el.textContent = text + ' Festivos, cerrado.'; el.classList.toggle('open', open); });
    };
    update(); setInterval(update, 60000);
  }

  /* =================== FORMULARIO =================== */
  function initForm() {
    const form = $('#form'); if (!form) return;
    const dogs = $('#dogs'), addBtn = $('#adddog'), msg = $('#msg'), MAX = 4; let seq = 0;
    const dogHTML = id => `
      <fieldset class="dog" data-id="${id}">
        <legend>Perro</legend>
        <button class="rm" type="button">Quitar</button>
        <div class="row">
          <div class="field"><label for="n${id}">Nombre *</label><input id="n${id}" required></div>
          <div class="field"><label for="r${id}">Raza / tamaño</label><input id="r${id}" placeholder="Ej.: labrador, grande"></div>
        </div>
        <div class="row3">
          <div class="field"><label for="s${id}">Sexo</label><select id="s${id}"><option>Macho</option><option>Hembra</option></select></div>
          <div class="field"><label for="f${id}">Fecha de nacimiento</label><input id="f${id}" type="date"></div>
          <div class="field"><label for="c${id}">Castrado/a</label><select id="c${id}"><option>No</option><option>Sí</option></select></div>
        </div>
        <div class="field"><label for="m${id}">Comentario</label><textarea id="m${id}" placeholder="Carácter, medicación, dieta, si está en celo…"></textarea></div>
      </fieldset>`;
    const relabel = () => {
      const fs = $$('.dog', dogs);
      fs.forEach((f, i) => { $('legend', f).textContent = 'Perro ' + (i + 1); $('.rm', f).hidden = fs.length === 1; $('.rm', f).setAttribute('aria-label', 'Quitar el perro ' + (i + 1)); });
      addBtn.hidden = fs.length >= MAX;
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    };
    const addDog = () => { if ($$('.dog', dogs).length >= MAX) return; seq++; dogs.insertAdjacentHTML('beforeend', dogHTML(seq)); relabel(); };
    dogs.addEventListener('click', e => { const b = e.target.closest('.rm'); if (b) { b.closest('.dog').remove(); relabel(); } });
    addDog();
    addBtn.addEventListener('click', () => { addDog(); $('#n' + seq)?.focus(); });

    const ent = $('#entrada'), sal = $('#salida');
    const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
    ent.min = sal.min = today.toISOString().slice(0, 10);
    const checkDates = () => {
      if (ent.value) sal.min = ent.value;
      sal.setCustomValidity(ent.value && sal.value && sal.value < ent.value ? 'La salida no puede ser anterior a la entrada.' : '');
    };
    ent.addEventListener('input', checkDates); sal.addEventListener('input', checkDates);

    const fmt = v => v ? v.split('-').reverse().join('/') : '';
    form.addEventListener('submit', e => {
      e.preventDefault(); checkDates();
      if (!form.checkValidity()) { form.reportValidity(); msg.textContent = 'Revisa los campos marcados.'; return; }
      const v = id => ($('#' + id)?.value || '').trim();
      const L = ['Hola, quiero reservar plaza en la residencia.', '', '— PROPIETARIO —',
        `Nombre: ${v('nombre')} ${v('apellidos')}`, `DNI/NIE: ${v('dni').toUpperCase()}`, `Teléfono: ${v('tel')}`];
      if (v('email')) L.push(`Correo: ${v('email')}`);
      const dir = [v('domicilio'), v('cp'), v('localidad'), v('provincia')].filter(Boolean).join(', ');
      if (dir) L.push(`Domicilio: ${dir}`);
      $$('.dog', dogs).forEach((f, i) => {
        const id = f.dataset.id;
        L.push('', `— PERRO ${i + 1} —`, `Nombre: ${v('n' + id)}`);
        if (v('r' + id)) L.push(`Raza/tamaño: ${v('r' + id)}`);
        L.push(`Sexo: ${v('s' + id)}`);
        if (v('f' + id)) L.push(`Nacimiento: ${fmt(v('f' + id))}`);
        L.push(`Castrado/a: ${v('c' + id)}`);
        if (v('m' + id)) L.push(`Comentario: ${v('m' + id)}`);
      });
      L.push('', '— FECHAS —', `Entrada: ${fmt(v('entrada'))}`, `Salida: ${fmt(v('salida'))}`);
      if ($('#recogida').checked) L.push('Necesito recogida y entrega a domicilio.');
      const text = L.join('\n');
      if (e.submitter?.value === 'whatsapp') {
        window.open('https://wa.me/34610210824?text=' + encodeURIComponent(text), '_blank', 'noopener');
        msg.textContent = 'Se ha abierto WhatsApp con tu reserva. Pulsa enviar para mandárnosla.';
      } else {
        const subj = `Reserva: ${v('n' + $('.dog', dogs).dataset.id)}, del ${fmt(v('entrada'))} al ${fmt(v('salida'))}`;
        location.href = 'mailto:info@canbages.com?subject=' + encodeURIComponent(subj) + '&body=' + encodeURIComponent(text);
        msg.textContent = 'Se ha abierto tu correo con la reserva preparada. Pulsa enviar. Si no se abre, escríbenos a info@canbages.com.';
      }
    });
  }

  function initMap() {
    const btn = $('#mapbtn'); if (!btn) return;
    btn.addEventListener('click', () => {
      const f = d.createElement('iframe');
      f.src = 'https://www.google.com/maps?q=Residencia+Canina+Can+Bages+Castellar+del+Vall%C3%A8s&output=embed';
      f.title = 'Mapa de la ubicación de Can Bages'; f.loading = 'lazy';
      $('#map').replaceChildren(f);
    });
  }
})();
