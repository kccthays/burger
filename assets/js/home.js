/* Ofício — Home: hero em vídeo controlado pelo scroll, história, destaques, horário */
(function () {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  if (reduced || !hasGsap) root.classList.add('reduced');

  const hero = document.querySelector('[data-hero]');
  const canvas = hero.querySelector('[data-canvas]');
  const ctx = canvas.getContext('2d');
  const copy = hero.querySelector('.hero__copy');
  const leg = hero.querySelector('[data-legenda]');
  const legN = leg.querySelector('[data-leg-n]');
  const legNome = leg.querySelector('[data-leg-nome]');
  const legDesc = leg.querySelector('[data-leg-desc]');
  const segs = [...leg.querySelectorAll('[data-leg-bar] li')];
  const header = document.querySelector('[data-header]');

  /* camadas na ordem do vídeo: cada uma cai em ~1s (começa em t = i segundos) */
  const LAYERS = [
    ['Pão de baixo', 'brioche tostado na manteiga'],
    ['Alface americana', 'de produtor local, colhida no dia'],
    ['Blend 180g', 'acém + costela, moído toda manhã'],
    ['Cheddar inglês', 'maturado 12 meses, derretido no vapor'],
    ['Tomate', 'maduro, em fatia grossa'],
    ['Bacon da casa', 'defumado por 6 horas'],
    ['Molho do Ofício', 'receita da casa, sem pressa'],
    ['Coroa de brioche', 'fermentação de 24h, gergelim tostado']
  ];
  const FPS = 24, FRAMES = 240, DONE_AT = 7.85, INTRO_END = 0.8, VIDEO_END = (FRAMES - 1) / FPS;

  /* ---------- quadros do vídeo (sequência de imagens: scrub suave em qualquer navegador) ---------- */
  const small = Math.min(window.innerWidth, window.innerHeight * 16 / 9) < 760;
  const dir = 'assets/frames/' + (small ? 'm' : 'd') + '/';
  const frames = new Array(FRAMES);
  let cur = 0;           // tempo atual do vídeo, em segundos
  let drawn = -1;
  function loadFrames(onFirst) {
    let next = 0, firstDone = false, ok = 0;
    const order = [FRAMES - 1, ...Array.from({ length: FRAMES - 1 }, (_, i) => i)];
    function one() {
      if (next >= order.length) return;
      const i = order[next++], img = new Image();
      img.decoding = 'async';
      img.onload = img.onerror = () => {
        if (img.naturalWidth) frames[i] = img;
        ok++;
        if (!firstDone && ok >= 24) { firstDone = true; onFirst(); }
        if (Math.abs(i - Math.round(cur * FPS)) < 3) { drawn = -1; render(); }
        one();
      };
      img.src = dir + String(i + 1).padStart(3, '0') + '.webp';
    }
    for (let k = 0; k < 6; k++) one();
    setTimeout(() => { if (!firstDone) { firstDone = true; onFirst(); } }, 2500);
  }
  function nearestFrame(i) {
    for (let d = 0; d < FRAMES; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  }

  /* ---------- enquadramento: o burger sempre cabe na área livre ---------- */
  let box = null, dpr = 1;
  const BG = '#060603';
  function layout() {
    const W = hero.clientWidth, H = hero.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const hh = header ? header.offsetHeight : 80;
    let area;
    if (W >= 1100) {
      const side = parseFloat(getComputedStyle(root).getPropertyValue('--gutter')) + 320;
      area = { x: side, y: hh, w: W - side * 2, h: H - hh - 20 };
    } else {
      // legenda logo acima do texto; burger ocupa o espaço de cima
      const copyTop = H - copy.offsetHeight - parseFloat(getComputedStyle(copy).bottom);
      const legTop = copyTop - leg.offsetHeight - (W < 700 ? 18 : 28);
      hero.style.setProperty('--leg-top', legTop + 'px');
      area = { x: 0, y: hh - 10, w: W, h: legTop - hh };
    }
    // caixa do burger pronto dentro do vídeo (proporções do quadro 1280×720)
    const bw = 0.40 * 1280, bh = 0.64 * 720;
    let s = Math.min(area.w / bw, area.h / bh);
    s = Math.max(Math.min(s, 1.7), 0.35);
    const vw = 1280 * s, vh = 720 * s;
    let x = area.x + area.w / 2 - 0.5 * vw;
    let y = area.y + area.h / 2 - 0.62 * vh;
    if (W >= 1100 && y + vh < H) y = Math.min(H - vh, area.y + area.h - 0.97 * vh); // apoia a pedra no rodapé
    box = { x, y, w: vw, h: vh };
    drawn = -1; render();
  }
  function render() {
    if (!box) return;
    const i = Math.max(0, Math.min(FRAMES - 1, Math.round(cur * FPS)));
    if (i === drawn) return;
    const img = nearestFrame(i);
    if (!img) return;
    drawn = frames[i] ? i : -1;
    const W = canvas.width, H = canvas.height, k = dpr;
    const x = box.x * k, y = box.y * k, w = box.w * k, h = box.h * k;
    ctx.fillStyle = BG; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, x, y, w, h);
    // funde as bordas do vídeo com o fundo
    const fade = (x0, y0, x1, y1, rx, ry, rw, rh) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, BG); g.addColorStop(1, 'rgba(6,6,3,0)');
      ctx.fillStyle = g; ctx.fillRect(rx, ry, rw, rh);
    };
    if (y > 0) fade(0, y, 0, y + h * .22, 0, y, W, h * .22);
    if (y + h < H) fade(0, y + h, 0, y + h - h * .2, 0, y + h - h * .2, W, h * .2);
    if (x > 0) fade(x, 0, x + w * .12, 0, x, 0, w * .12, H);
    if (x + w < W) fade(x + w, 0, x + w - w * .12, 0, x + w - w * .12, 0, w * .12, H);
  }

  /* ---------- legenda ---------- */
  let step = -1;
  function setTime(t) {
    cur = Math.max(0, Math.min(VIDEO_END, t));
    render();
    const n = Math.max(0, Math.min(7, Math.floor(cur + 0.1)));
    segs.forEach((li, i) => li.style.setProperty('--f', i < n ? 1 : i > n ? 0 : Math.min(1, (cur + 0.1 - n) / 0.85).toFixed(3)));
    if (cur >= DONE_AT) segs[7].style.setProperty('--f', 1);
    if (n !== step) {
      const first = step === -1;
      step = n;
      const swap = () => { legN.textContent = String(n + 1).padStart(2, '0'); legNome.textContent = LAYERS[n][0]; legDesc.textContent = LAYERS[n][1]; };
      if (first || !window.gsap || reduced) swap();
      else {
        gsap.killTweensOf([legNome, legDesc]);
        gsap.timeline()
          .to(legNome, { yPercent: -110, duration: .18, ease: 'power2.in' })
          .to(legDesc, { opacity: 0, duration: .15 }, 0)
          .add(swap)
          .fromTo(legNome, { yPercent: 110 }, { yPercent: 0, duration: .35, ease: 'power3.out' })
          .to(legDesc, { opacity: 1, duration: .3 }, '<.05');
      }
    }
    const done = cur >= DONE_AT, building = cur > INTRO_END + .15 && !done;
    hero.classList.toggle('is-building', building);
    if (done !== hero.classList.contains('is-done')) {
      hero.classList.toggle('is-done', done);
      hero.querySelector('.hero__state--b').setAttribute('aria-hidden', !done);
      hero.querySelector('.hero__state--b .btn').tabIndex = done ? 0 : -1;
      hero.querySelector('.hero__state--a').setAttribute('aria-hidden', done);
      hero.querySelector('.hero__state--a .btn').tabIndex = done ? -1 : 0;
    }
  }

  /* ---------- cabeçalho: transparente no hero, sólido depois ---------- */
  const firstAfterHero = document.querySelector('#historia');
  function headerState() {
    const solid = firstAfterHero.getBoundingClientRect().top <= header.offsetHeight;
    header.classList.toggle('is-solid', solid);
  }
  window.addEventListener('scroll', headerState, { passive: true });
  headerState();

  /* ---------- horário de funcionamento ---------- */
  (function hours() {
    const { horarios } = window.OFICIO.config;
    const nomes = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
    const fmt = h => (h === 24 ? '00h' : h + 'h');
    // agora em São Paulo
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
    const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.find(p => p.type === 'weekday').value);
    const hh = +parts.find(p => p.type === 'hour').value % 24 + (+parts.find(p => p.type === 'minute').value) / 60;
    // agrupa ter–qui como no design
    const rows = [[1], [2, 3, 4], [5], [6], [0]];
    document.querySelector('[data-hours]').innerHTML = rows.map(days => {
      const h = horarios[days[0]];
      const label = days.length > 1 ? `${nomes[days[0]]} a ${nomes[days[days.length - 1]].toLowerCase()}` : nomes[days[0]];
      const today = days.includes(wd);
      return `<li class="${today ? 'today' : ''}"><span>${label}${today ? ' (hoje)' : ''}</span><span>${h ? fmt(h[0]) + ' – ' + fmt(h[1]) : 'Fechado'}</span></li>`;
    }).join('');
    const h = horarios[wd];
    const st = document.querySelector('[data-status]');
    if (h && hh >= h[0] && hh < h[1]) {
      st.textContent = `Aberto agora · fecha às ${fmt(h[1])}`; st.classList.add('is-open');
    } else {
      // próxima abertura
      let next = '';
      for (let i = 0; i < 7; i++) {
        const d = (wd + i) % 7, hd = horarios[d];
        if (hd && (i > 0 || hh < hd[0])) { next = i === 0 ? `hoje às ${fmt(hd[0])}` : i === 1 ? `amanhã às ${fmt(hd[0])}` : `${nomes[d].toLowerCase()} às ${fmt(hd[0])}`; break; }
      }
      st.textContent = `Fechado agora · abre ${next}`; st.classList.add('is-closed');
    }
  })();

  /* ---------- sem animação: mostra o burger pronto ---------- */
  if (reduced || !hasGsap) {
    layout(); setTime(VIDEO_END);
    frames[FRAMES - 1] = null;
    const img = new Image();
    img.onload = () => { frames[FRAMES - 1] = img; drawn = -1; render(); };
    img.src = dir + FRAMES + '.webp';
    window.addEventListener('resize', layout);
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- HERO ---------- */
  // t = intro (0 → 0.8s, toca sozinho: o pão de baixo cai) + scroll (0.8s → fim)
  const play = { intro: 0, scroll: 0 };
  const sync = () => setTime(play.intro + play.scroll * (VIDEO_END - INTRO_END));
  layout(); setTime(0);
  gsap.set(['.hero__state--a > *', leg], { opacity: 0, y: 20 });
  hero.classList.add('is-intro');
  loadFrames(() => {
    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to(play, { intro: INTRO_END, duration: INTRO_END, ease: 'none', onUpdate: sync }, 0)
      .to('.hero__state--a > *', { opacity: 1, y: 0, stagger: .08, duration: .8 }, .2)
      .to(leg, { opacity: 1, y: 0, duration: .8 }, .45)
      .add(() => hero.classList.remove('is-intro'), .9);
  });

  ScrollTrigger.create({
    trigger: hero, start: 'top top', end: () => '+=' + Math.round(window.innerHeight * 3.4),
    pin: true, invalidateOnRefresh: true,
    onUpdate: self => gsap.to(play, { scroll: self.progress, duration: .5, ease: 'power2.out', overwrite: 'auto', onUpdate: sync })
  });

  /* ---------- HISTÓRIA: palavras acendem com o scroll ---------- */
  const words = document.querySelector('[data-words]');
  (function split(node) {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) split(n);
    });
  })(words);
  gsap.to(words.querySelectorAll('.w'), {
    opacity: 1, stagger: .12, ease: 'none',
    scrollTrigger: { trigger: words, start: 'top 80%', end: 'bottom 45%', scrub: true }
  });

  /* ---------- DESTAQUES: scroll horizontal (desktop) ---------- */
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px)', () => {
    const sec = document.querySelector('[data-destaques]');
    const track = sec.querySelector('[data-track]');
    const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
    gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + (dist() + window.innerHeight * .5), pin: true, scrub: .6, invalidateOnRefresh: true }
    });
    gsap.fromTo('[data-bar]', { scaleX: .15 }, {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top top', end: () => '+=' + (dist() + window.innerHeight * .5), scrub: true, invalidateOnRefresh: true }
    });
    gsap.from(track.querySelectorAll('.dish__pic'), {
      scale: .6, rotation: -20, opacity: 0, stagger: .12, duration: .9, ease: 'back.out(1.5)',
      scrollTrigger: { trigger: sec, start: 'top 70%' }
    });
  });

  /* ---------- INSTAGRAM: faixa corre com o scroll ---------- */
  gsap.fromTo('[data-marquee]', { xPercent: 0 }, {
    xPercent: -28, ease: 'none',
    scrollTrigger: { trigger: '.insta', start: 'top bottom', end: 'bottom top', scrub: true }
  });
  gsap.from('.insta__grid a', {
    yPercent: 30, opacity: 0, stagger: .06, duration: .8, ease: 'power3.out',
    scrollTrigger: { trigger: '.insta__grid', start: 'top 90%' }
  });

  /* ---------- RODAPÉ: palavra gigante desliza ---------- */
  gsap.fromTo('[data-footword]', { xPercent: 12 }, {
    xPercent: -4, ease: 'none',
    scrollTrigger: { trigger: '.footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
  });

  /* ---------- resize ---------- */
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { layout(); ScrollTrigger.refresh(); }, 150);
  });
  window.addEventListener('load', () => { layout(); ScrollTrigger.refresh(); });
})();
