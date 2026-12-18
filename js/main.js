(() => {
  'use strict';

  /* Reveal styles only apply once the script is actually running, so the page
     stays fully visible if JavaScript is unavailable or fails to load. */
  document.documentElement.classList.add('js');

  const header = document.getElementById('site-header');
  const nav = header ? header.querySelector('.nav') : null;
  const toggle = header ? header.querySelector('.nav__toggle') : null;
  const brand = header ? header.querySelector('.nav__brand') : null;
  const menu = document.getElementById('nav-menu');
  const menuLinks = menu ? Array.from(menu.querySelectorAll('a')) : [];
  const navAnchors = Array.from(document.querySelectorAll('.nav__links a'));

  const DESKTOP_QUERY = '(min-width: 1041px)';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Flying ragdoll cats — scroll-driven flight paths in the backdrop.
     Each cat loops across the viewport over `data-cycle` px of scrolling:
     it arcs up (data-amp), drifts vertically (data-drift, alternating
     direction every pass so paths cross each other), hops a few times
     along the way (data-bounce) and tumbles (data-spin turns). Cats enter
     and leave off-screen, so the loop wrap is never visible.
     ------------------------------------------------------------------------ */

  const flyCats = Array.from(document.querySelectorAll('.fly-cat'));
  const flyCatsFront = Array.from(document.querySelectorAll('.fly-cat-front'));
  const lookShots = document.querySelector('.lookfeel__shots');
  const lookFlyer = document.querySelector('.lookfeel__flyer');

  /* Click/touch eject: tapping a flying cat flicks it away from the tap
     point along a short Web Animations flight out of the viewport, with
     a spin. While ejected the cat is left alone by the scroll updater
     (its animation owns the transform); once its underlying scroll
     position is out of bounds again it is quietly restored, so it comes
     back naturally on a later pass instead of being deleted. One-shot
     transform animations only: no extra animation loop, negligible cost. */
  const ejectedCats = new Set();
  const lastCatPositions = new Map();

  /* Cat box sizes and the footer height are layout reads; cache them
     (invalidated on resize) instead of forcing layout on every scroll
     frame. The flying-cat images themselves load after window load in
     idle time (data-src in the markup): decorative sprites must never
     compete with the hero, fonts or CSS for first paint. */
  const catSizeCache = new Map();
  let cachedFooterH = null;
  window.addEventListener(
    'resize',
    () => {
      catSizeCache.clear();
      cachedFooterH = null;
    },
    { passive: true }
  );

  function loadDeferredFlyCats() {
    [...flyCats, ...flyCatsFront].forEach((cat) => {
      if (cat.dataset.src) {
        cat.src = cat.dataset.src;
        delete cat.dataset.src;
      }
    });
  }
  window.addEventListener('load', () => {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(loadDeferredFlyCats, { timeout: 2000 });
    } else {
      loadDeferredFlyCats();
    }
  });

  function flickVector(cx, cy, clickX, clickY, fallbackDir) {
    let vx = cx - clickX;
    let vy = cy - clickY;
    const len = Math.hypot(vx, vy);
    if (len < 24) {
      vx = (fallbackDir < 0 ? -1 : 1) * 0.75;
      vy = -1;
      const l = Math.hypot(vx, vy);
      return { x: vx / l, y: vy / l };
    }
    return { x: vx / len, y: vy / len };
  }

  function exitDistance(cx, cy, vx, vy, vw, vh) {
    let t = Infinity;
    if (vx > 0.001) t = Math.min(t, (vw - cx) / vx);
    else if (vx < -0.001) t = Math.min(t, -cx / vx);
    if (vy > 0.001) t = Math.min(t, (vh - cy) / vy);
    else if (vy < -0.001) t = Math.min(t, -cy / vy);
    if (!Number.isFinite(t) || t < 0) t = 0;
    return t + 300;
  }

  function undiscardCat(cat) {
    ejectedCats.delete(cat);
    delete cat.dataset.ejectDone;
    cat.style.visibility = '';
    cat.getAnimations().forEach((anim) => anim.cancel());
  }

  function ejectCat(cat, clickX, clickY) {
    if (reduceMotion.matches || ejectedCats.has(cat)) return;
    if (cat.dataset.mode === 'drop') return;
    const pos = lastCatPositions.get(cat);
    if (!pos) return;
    const rect = cat.getBoundingClientRect();
    if (!rect.width) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const v = flickVector(cx, cy, clickX, clickY, parseFloat(cat.dataset.dir) || 1);
    const travel = exitDistance(cx, cy, v.x, v.y, window.innerWidth, window.innerHeight);
    const spin = (v.x >= 0 ? 1 : -1) * (240 + Math.random() * 200);
    ejectedCats.add(cat);
    delete cat.dataset.ejectDone;
    const anim = cat.animate(
      [
        { transform: `translate3d(${pos.x}px, ${pos.y}px, 0) rotate(${pos.rot}deg)` },
        {
          transform: `translate3d(${pos.x + v.x * travel}px, ${pos.y + v.y * travel}px, 0) rotate(${pos.rot + spin}deg)`,
        },
      ],
      { duration: 850, easing: 'cubic-bezier(.17,.67,.35,1)', fill: 'forwards' }
    );
    anim.onfinish = () => {
      cat.style.visibility = 'hidden';
      cat.dataset.ejectDone = '1';
    };
  }

  /* One cat's base position for this scroll offset.
     Modes: "fly" (default, arcs across the viewport), "drop" (one large
     cat falling straight down at a fixed x), "edge" (front-layer cats
     travelling down the paper edges). */
  function flyPosition(cat, index, vw, vh, scrollY) {
    const cycle = parseFloat(cat.dataset.cycle) || 2600;
    const offset = parseFloat(cat.dataset.offset) || 0;
    const dir = parseFloat(cat.dataset.dir) || 1;
    const rot0 = parseFloat(cat.dataset.rot) || 0;
    const mode = cat.dataset.mode || 'fly';
    let size = catSizeCache.get(cat);
    if (!size) {
      size = { w: cat.offsetWidth || 120, h: cat.offsetHeight || 120 };
      catSizeCache.set(cat, size);
    }
    const { w, h } = size;

    const total = scrollY + offset;
    const cycleIndex = Math.floor(total / cycle);
    let t = (total % cycle) / cycle;
    if (dir < 0) t = 1 - t;

    if (mode === 'edge') {
      /* Single journey down (or up) the paper edge over the whole page,
         like the drop cat: progress is the fraction of total scroll. */
      const xFrac = parseFloat(cat.dataset.x) || 0.02;
      const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 1);
      const tAll = Math.min(Math.max(scrollY / maxScroll, 0), 1);
      const travel = dir < 0 ? 1 - tAll : tAll;
      return {
        x: xFrac * vw - w * 0.3,
        y: -260 + travel * (vh + 520),
        rot: rot0 + Math.sin(travel * Math.PI * 4) * 14,
        w,
        h,
        parked: false,
      };
    }

    if (mode === 'drop') {
      /* One single fall for the whole page: progress is the fraction of
         the total scrollable distance. The fall eases (smoothstep) and
         ends with the barrel resting on the footer's top edge, instead
         of leaving the viewport early. No collision pushes, and the
         sway decays to still as it lands, so it sits steady. */
      const xFrac = parseFloat(cat.dataset.x) || 0.09;
      const maxScroll = Math.max(document.documentElement.scrollHeight - vh, 1);
      const tAll = Math.min(Math.max(scrollY / maxScroll, 0), 1);
      if (cachedFooterH === null) {
        const footer = document.querySelector('.site-footer');
        cachedFooterH = footer ? footer.offsetHeight : 72;
      }
      const footerH = cachedFooterH;
      const startY = -h - 40;
      const endY = vh - footerH - h + 6;
      const p = tAll * tAll * (3 - 2 * tAll);
      return {
        x: xFrac * vw - w / 2,
        y: startY + (endY - startY) * p,
        rot: rot0 + Math.sin(tAll * Math.PI * 2) * (1 - tAll) * 10,
        w,
        h,
        parked: false,
        noCollide: true,
      };
    }

    /* Duty cycle for fly cats: on screen only for the middle 45% of the
       loop, so roughly 4-5 of the 11 backdrop cats are visible at once. */
    const u = (t - 0.275) / 0.45;
    if (u < 0 || u > 1) return { x: -320, y: -320, rot: 0, w, h, parked: true };

    const yFrac = parseFloat(cat.dataset.y) || 0.4;
    const amp = parseFloat(cat.dataset.amp) || 120;
    const drift = parseFloat(cat.dataset.drift) || 0.1;
    const spin = parseFloat(cat.dataset.spin) || 1;
    const bounces = parseFloat(cat.dataset.bounce) || 3;
    const driftSign = cycleIndex % 2 === 0 ? 1 : -1;
    const yBase = yFrac * vh + driftSign * (u - 0.5) * drift * vh;
    return {
      x: -220 + u * (vw + 440),
      y: yBase - Math.sin(u * Math.PI) * amp - Math.abs(Math.sin(u * Math.PI * bounces)) * 7 + Math.sin(u * 10 + index * 1.7) * 3,
      rot: rot0 + dir * u * spin * 180 + Math.sin(u * Math.PI * 3 + index * 1.7) * 9,
      w,
      h,
      parked: false,
    };
  }

  /* Push overlapping cats apart so crossings read as bounces instead of
     sprites passing through each other. The drop (barrel) cat is exempt:
     it paints above the other backdrop cats via z-index, so they are
     simply covered where they cross behind it. */
  function repelPairs(positions) {
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const a = positions[i];
        const b = positions[j];
        if (a.parked || b.parked || a.ejected || b.ejected || a.noCollide || b.noCollide) continue;
        const dx = b.x + b.w / 2 - (a.x + a.w / 2);
        const dy = b.y + b.h / 2 - (a.y + a.h / 2);
        const dist = Math.hypot(dx, dy);
        const minDist = (a.w + b.w) * 0.36;
        if (dist > 0.01 && dist < minDist) {
          const push = ((minDist - dist) / 2) * 0.35;
          const ux = dx / dist;
          const uy = dy / dist;
          a.x -= ux * push;
          a.y -= uy * push;
          b.x += ux * push;
          b.y += uy * push;
        }
      }
    }
  }

  function updateFlyCats() {
    if (reduceMotion.matches) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const scrollY = window.scrollY;

    const apply = (cats) => {
      if (!cats.length) return;
      const positions = cats.map((cat, i) => flyPosition(cat, i, vw, vh, scrollY));
      positions.forEach((p, i) => {
        p.ejected = ejectedCats.has(cats[i]);
      });
      repelPairs(positions);
      cats.forEach((cat, i) => {
        const p = positions[i];
        lastCatPositions.set(cat, p);
        if (p.ejected) {
          /* The ejected animation owns this cat's transform. Restore it
             once its base scroll position is out of bounds again (parked
             sentinel or beyond a viewport edge) and the flight finished. */
          const baseOffscreen = p.parked || p.x < -p.w || p.x > vw || p.y < -p.h || p.y > vh;
          if (!(baseOffscreen && cat.dataset.ejectDone)) return;
          undiscardCat(cat);
        }
        cat.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.rot}deg)`;
      });
    };

    apply(flyCats);
    apply(flyCatsFront);

    /* Cat flying across the Look & Feel screenshots while that section
       scrolls through the viewport (the top of the screen is all images
       there, so it never covers body text). */
    if (lookShots && lookFlyer) {
      const rect = lookShots.getBoundingClientRect();
      const prog = Math.min(Math.max((vh - rect.top) / (vh + rect.height), 0), 1);
      if (ejectedCats.has(lookFlyer)) {
        if (lookFlyer.dataset.ejectDone && (prog <= 0 || prog >= 1)) undiscardCat(lookFlyer);
      }
      if (!ejectedCats.has(lookFlyer)) {
        const fx = -150 + prog * (lookShots.clientWidth + 300);
        const fy = -Math.sin(prog * Math.PI) * 64;
        const frot = -12 + prog * 300;
        lastCatPositions.set(lookFlyer, {
          x: fx,
          y: fy,
          rot: frot,
          w: lookFlyer.offsetWidth || 118,
          h: lookFlyer.offsetHeight || 118,
        });
        lookFlyer.style.transform = `translate3d(${fx}px, ${fy}px, 0) rotate(${frot}deg)`;
      }
    }
  }

  /* Tap/click a flying cat to yeet it out of the page. Click (not
     pointerdown) so a touch-drag used for scrolling never triggers it.
     Front-layer cats, the hero cat and the Look & Feel flyer are topmost,
     so they take native clicks. Backdrop cats sit below the sections, so
     they are hit-tested on document clicks with plain bounding boxes:
     the click point must be inside the cat's box and not on top of a
     paper sheet, the hero art or the barrel cat. Partially covered cats
     are yeetable by clicking their exposed part; clicks that land on
     the sheet covering them simply do nothing. */
  [...flyCatsFront, lookFlyer].filter(Boolean).forEach((cat) => {
    cat.addEventListener('click', (event) => ejectCat(cat, event.clientX, event.clientY));
  });

  function pointInRect(x, y, r) {
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  document.addEventListener('click', (event) => {
    if (reduceMotion.matches || document.body.classList.contains('lightbox-open')) return;
    if (event.target.closest && event.target.closest('a, button, input, textarea, select, .fly-cat-front, .hero-cat, .lookfeel__flyer')) return;
    const x = event.clientX;
    const y = event.clientY;
    /* Occluders for backdrop cats: paper sheets and the hero art hide
       them; the barrel cat paints above them. A click landing on one of
       these never ejects a cat behind it. Collected on click only. */
    const occluders = Array.from(document.querySelectorAll('.paper, .hero__art')).map((el) => el.getBoundingClientRect());
    const dropCat = flyCats.find((c) => c.dataset.mode === 'drop');
    if (dropCat) occluders.push(dropCat.getBoundingClientRect());
    if (occluders.some((o) => pointInRect(x, y, o))) return;

    for (let i = flyCats.length - 1; i >= 0; i--) {
      const cat = flyCats[i];
      if (cat.dataset.mode === 'drop' || ejectedCats.has(cat)) continue;
      const rect = cat.getBoundingClientRect();
      if (!rect.width || !pointInRect(x, y, rect)) continue;
      ejectCat(cat, x, y);
      return;
    }
  });

  /* ------------------------------------------------------------------------
     Hero flyovers: while still at the top of the page, a cat is yeeted
     across the splash art every few seconds. Launches pause as soon as
     the visitor scrolls away from the hero and resume back at the top.
     ------------------------------------------------------------------------ */

  const heroCat = document.querySelector('.hero-cat');
  const heroRoster = [
    'assets/images/ragdoll/cat-crate.webp',
    'assets/images/ragdoll/cat-fish.webp',
    'assets/images/ragdoll/jester-fly.webp',
    'assets/images/ragdoll/noble-cartwheel.webp',
  ];
  let heroCatIndex = 0;
  let heroCatTimer = null;
  let heroFlight = null; /* current launch state, so a click can take over mid-flight */

  function scheduleHeroCat(delay) {
    window.clearTimeout(heroCatTimer);
    /* Preload only the next cat, during the gap before its launch,
       instead of the whole roster up front competing with first paint. */
    const next = new Image();
    next.src = heroRoster[heroCatIndex % heroRoster.length];
    heroCatTimer = window.setTimeout(launchHeroCat, delay);
  }

  function launchHeroCat() {
    if (!heroCat || reduceMotion.matches) return;
    const heroHeight = window.innerHeight * 0.85;
    if (window.scrollY > heroHeight || document.hidden) {
      scheduleHeroCat(1200);
      return;
    }

    const src = heroRoster[heroCatIndex % heroRoster.length];
    heroCatIndex += 1;
    heroCat.src = src;
    const dir = heroCatIndex % 2 === 0 ? 1 : -1;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const w = heroCat.offsetWidth || 132;
    /* Bounce path that stays inside the screen edges: the cat launches
       from low at one edge, arcs up toward the top, ricochets off the
       far edge (spin reverses), and settles back at the start edge.
       Heights, spin and duration are randomized per launch. */
    const X = (frac) => 76 + frac * (vw - w - 152); // inset so the rotated cat stays fully in bounds at spawn and at the bounce point
    const startFrac = dir > 0 ? 0 : 1;
    const farFrac = dir > 0 ? 1 : 0;
    const yLow = vh * (0.32 + Math.random() * 0.16);
    const yTop = 78 + Math.random() * 16; // peak: box top stays below the 72px header, so no part hides behind it
    const spinTotal = (260 + Math.random() * 200) * 0.7; // ~30% gentler spin
    const rot0 = -(10 + Math.random() * 25) * dir;
    /* Single bounce off the TOP edge only: launch low from one side, arc
       up, ricochet off the ceiling once, then descend in a straight line
       and exit off the far side (no dip/bounce at the far edge).
       Keyframe offsets are proportional to travelled distance and timing
       is linear, so speed stays constant along the path. */
    const endX = dir > 0 ? vw + 60 : -190;
    const exitY = yLow + 30;
    const peakX = X(dir > 0 ? 0.38 : 0.62);
    /* Straight descent after the top bounce: the mid-descent point is a
       straight interpolation between the peak and the exit point, so
       there is no slope change (no kink) at the far edge. */
    const points = [
      { x: X(startFrac), y: yLow, r: rot0 },
      { x: peakX, y: yTop, r: rot0 + dir * spinTotal * 0.45 },
      { x: peakX + (endX - peakX) * 0.55, y: yTop + (exitY - yTop) * 0.55, r: rot0 + dir * spinTotal * 0.8 },
      { x: endX, y: exitY, r: rot0 + dir * spinTotal * 1.05 },
    ];
    const dists = [0];
    for (let i = 1; i < points.length; i++) {
      dists.push(dists[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    }
    const totalDist = dists[dists.length - 1];
    const duration = Math.max(2400, Math.min(5200, totalDist / 0.85));

    heroCat.style.visibility = 'visible';
    const anim = heroCat.animate(
      points.map((p, i) => ({
        transform: `translate3d(${p.x}px, ${p.y}px, 0) rotate(${p.r}deg) scaleX(${dir})`,
        offset: dists[i] / totalDist,
      })),
      { duration, easing: 'linear', fill: 'forwards' }
    );
    heroFlight = { anim, points, dists, totalDist, duration, dir, w };
    anim.onfinish = () => {
      if (heroFlight && heroFlight.anim === anim) heroFlight = null;
      heroCat.style.visibility = 'hidden';
      scheduleHeroCat(2000 + Math.random() * 2000);
    };
  }

  /* Clicking the hero cat hijacks its flight: sample the current position
     along the launch path, cancel, and flick it out along the tap vector
     instead. The next scheduled launch still follows after it exits. */
  function ejectHeroCat(clickX, clickY) {
    if (!heroCat || !heroFlight || reduceMotion.matches) return;
    const flight = heroFlight;
    const elapsed = Math.min(Math.max(flight.anim.currentTime || 0, 0), flight.duration);
    const targetDist = (elapsed / flight.duration) * flight.totalDist;
    let seg = 1;
    while (seg < flight.dists.length - 1 && flight.dists[seg] < targetDist) seg += 1;
    const d0 = flight.dists[seg - 1];
    const d1 = flight.dists[seg];
    const f = d1 > d0 ? (targetDist - d0) / (d1 - d0) : 0;
    const a = flight.points[seg - 1];
    const b = flight.points[seg];
    const cur = {
      x: a.x + (b.x - a.x) * f,
      y: a.y + (b.y - a.y) * f,
      r: a.r + (b.r - a.r) * f,
    };
    flight.anim.cancel();
    heroFlight = null;

    const h = heroCat.offsetHeight || 132;
    const cx = cur.x + flight.w / 2;
    const cy = cur.y + h / 2;
    const v = flickVector(cx, cy, clickX, clickY, flight.dir);
    const travel = exitDistance(cx, cy, v.x, v.y, window.innerWidth, window.innerHeight);
    const spin = (v.x >= 0 ? 1 : -1) * (240 + Math.random() * 200);
    const anim = heroCat.animate(
      [
        { transform: `translate3d(${cur.x}px, ${cur.y}px, 0) rotate(${cur.r}deg) scaleX(${flight.dir})` },
        {
          transform: `translate3d(${cur.x + v.x * travel}px, ${cur.y + v.y * travel}px, 0) rotate(${cur.r + spin}deg) scaleX(${flight.dir})`,
        },
      ],
      { duration: 750, easing: 'cubic-bezier(.17,.67,.35,1)', fill: 'forwards' }
    );
    anim.onfinish = () => {
      heroCat.style.visibility = 'hidden';
      scheduleHeroCat(2000 + Math.random() * 2000);
    };
  }

  if (heroCat) {
    heroCat.addEventListener('click', (event) => ejectHeroCat(event.clientX, event.clientY));

    /* Enlarged circular hit area around the sprite (the element box
       itself stays sprite-sized so nothing visual is clipped): a click
       within the circle around the cat's centre counts as hitting it,
       even outside the sprite rectangle. The native handler above runs
       first for clicks on the sprite itself and clears heroFlight, so
       this only catches the surrounding ring. */
    document.addEventListener('click', (event) => {
      if (!heroFlight || reduceMotion.matches) return;
      const rect = heroCat.getBoundingClientRect();
      if (!rect.width) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const radius = Math.max(rect.width, rect.height) * 0.62;
      if (Math.hypot(event.clientX - cx, event.clientY - cy) <= radius) {
        ejectHeroCat(event.clientX, event.clientY);
      }
    });
  }

  if (heroCat && !reduceMotion.matches) {
    scheduleHeroCat(1200);
  }

  /* ------------------------------------------------------------------------
     Mobile menu
     ------------------------------------------------------------------------ */

  const isMenuOpen = () => Boolean(header && header.classList.contains('is-open'));

  function setMenu(open) {
    if (!header || !toggle) return;
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  if (toggle) {
    toggle.addEventListener('click', () => setMenu(!isMenuOpen()));
  }

  menuLinks.forEach((link) => {
    link.addEventListener('click', () => {
      if (isMenuOpen()) setMenu(false);
    });
  });

  const desktopMedia = window.matchMedia(DESKTOP_QUERY);
  const onBreakpointChange = (event) => {
    if (event.matches) setMenu(false);
  };
  if (typeof desktopMedia.addEventListener === 'function') {
    desktopMedia.addEventListener('change', onBreakpointChange);
  } else if (typeof desktopMedia.addListener === 'function') {
    desktopMedia.addListener(onBreakpointChange);
  }

  /* ------------------------------------------------------------------------
     Header state + scroll spy
     ------------------------------------------------------------------------ */

  const trackedSections = navAnchors
    .map((link) => {
      const id = link.getAttribute('href');
      const section = id && id.startsWith('#') ? document.querySelector(id) : null;
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  function updateActiveLink() {
    if (!trackedSections.length) return;
    const marker = window.innerHeight * 0.4;
    let current = null;

    trackedSections.forEach((item) => {
      const rect = item.section.getBoundingClientRect();
      if (rect.top <= marker && rect.bottom > marker) current = item;
    });

    trackedSections.forEach(({ link, section }) => {
      const active = current !== null && section === current.section;
      link.classList.toggle('is-active', active);
      if (active) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  let scrollTicking = false;
  function onScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      if (header) header.classList.toggle('is-stuck', window.scrollY > 24);
      updateActiveLink();
      updateFlyCats();
      scrollTicking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ------------------------------------------------------------------------
     One-shot reveal for section-level blocks
     ------------------------------------------------------------------------ */

  const revealElements = Array.from(document.querySelectorAll('[data-reveal]'));

  if (revealElements.length) {
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1, rootMargin: '0px 0px -6% 0px' }
      );
      revealElements.forEach((element) => revealObserver.observe(element));
    } else {
      revealElements.forEach((element) => element.classList.add('is-visible'));
    }
  }

  /* ------------------------------------------------------------------------
     Scroll-triggered paper/parchment animations (GSAP-like)
     ------------------------------------------------------------------------ */

  const scrollAnimElements = Array.from(document.querySelectorAll('.animate-on-scroll'));

  if (scrollAnimElements.length) {
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      const scrollAnimObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-in-view');
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
      );
      scrollAnimElements.forEach((element) => scrollAnimObserver.observe(element));
    } else {
      scrollAnimElements.forEach((element) => element.classList.add('is-in-view'));
    }
  }

  /* Loop-clip posters (and metadata) load only when a clip approaches
     the viewport, not at parse time: posters are deferred via
     data-poster and applied here within an 800px prefetch margin, so
     the first frame is ready by the time the play observer fires. */
  const prefetchVideos = Array.from(document.querySelectorAll('video[data-poster]'));

  if (prefetchVideos.length && 'IntersectionObserver' in window) {
    const prefetchObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const video = entry.target;
          video.poster = video.dataset.poster;
          if (video.classList.contains('loop-video')) video.preload = 'metadata';
          prefetchObserver.unobserve(video);
        });
      },
      { rootMargin: '800px 0px' }
    );
    prefetchVideos.forEach((video) => prefetchObserver.observe(video));
  }

  /* Looping clips: play (muted, looping) only while visible, and never
     under reduced-motion, where they stay on their poster frames. */
  const loopClips = Array.from(document.querySelectorAll('.loop-video'));

  if (loopClips.length && !reduceMotion.matches && 'IntersectionObserver' in window) {
    const clipObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.play().catch(() => {});
          } else {
            entry.target.pause();
          }
        });
      },
      { threshold: 0.25 }
    );
    loopClips.forEach((clip) => clipObserver.observe(clip));
  }

  /* Trailer facade: the static poster link only swaps in the YouTube
     iframe on click, so no YouTube code or cookies load with the page.
     Without JavaScript the link opens the trailer on YouTube directly. */
  const trailerFacade = document.querySelector('.trailer__facade');

  if (trailerFacade) {
    trailerFacade.addEventListener('click', (event) => {
      event.preventDefault();
      const iframe = document.createElement('iframe');
      iframe.className = 'trailer__frame';
      iframe.src = `https://www.youtube-nocookie.com/embed/${trailerFacade.dataset.videoId}?autoplay=1&rel=0`;
      iframe.title = 'Meowdieval Tactics trailer';
      iframe.allow = 'accelerometer; autoplay; encrypted-media; picture-in-picture';
      iframe.allowFullscreen = true;
      trailerFacade.replaceWith(iframe);
      iframe.focus();
    });
  }

  /* ------------------------------------------------------------------------
     Screenshot lightbox
     ------------------------------------------------------------------------ */

  const lightbox = document.getElementById('lightbox');
  const lightboxImage = lightbox ? lightbox.querySelector('.lightbox__img') : null;
  const lightboxCaption = lightbox ? document.getElementById('lightbox-caption') : null;
  const lightboxClose = lightbox ? lightbox.querySelector('.lightbox__close') : null;
  const lightboxPrev = lightbox ? lightbox.querySelector('.lightbox__nav--prev') : null;
  const lightboxNext = lightbox ? lightbox.querySelector('.lightbox__nav--next') : null;
  const shotTriggers = Array.from(document.querySelectorAll('[data-shot]'));
  const pageRegions = Array.from(document.querySelectorAll('.skip-link, .site-header, main, .site-footer'));

  const shots = {
    battle: {
      src: 'assets/images/screenshot-battle-v3.webp',
      width: 1280,
      height: 800,
      alt: 'A ranked battle in Meowdieval Tactics: cat units with shields and health bars fight on a stone island surrounded by water and pink blossom trees.',
      caption: 'Gameplay, build v0.3.0 (December 2026)',
    },
    map: {
      src: 'assets/images/screenshot-map.webp',
      width: 1576,
      height: 876,
      alt: 'Adventure mode route map: a network of battle, shop, event and boss nodes winds through a green forest.',
      caption: 'Adventure: a fresh route map every run',
    },
    camp: {
      src: 'assets/images/screenshot-camp.webp',
      width: 975,
      height: 542,
      alt: 'The camp menu: cats gather around a campfire and a market stall while the main menu lists Adventure, Ranked, Endless and Splitscreen.',
      caption: 'The camp menu, with all four modes',
    },
  };

  const shotOrder = Object.keys(shots);
  let currentShot = 0;
  let lastTrigger = null;
  let lightboxOpen = false;
  let closeTimer = null;

  function renderShot(index) {
    if (!lightboxImage || !lightboxCaption) return;
    currentShot = (index + shotOrder.length) % shotOrder.length;
    const shot = shots[shotOrder[currentShot]];
    lightboxImage.src = shot.src;
    lightboxImage.alt = shot.alt;
    lightboxImage.width = shot.width;
    lightboxImage.height = shot.height;
    lightboxCaption.textContent = shot.caption;
  }

  function openLightbox(key, trigger) {
    if (!lightbox || !lightboxClose) return;
    const index = shotOrder.indexOf(key);
    if (index === -1) return;

    window.clearTimeout(closeTimer);
    renderShot(index);
    lastTrigger = trigger || null;
    lightboxOpen = true;
    lightbox.hidden = false;
    document.body.classList.add('lightbox-open');
    pageRegions.forEach((region) => {
      region.inert = true;
    });

    window.requestAnimationFrame(() => {
      lightbox.classList.add('is-open');
    });
    lightboxClose.focus({ preventScroll: true });
  }

  function closeLightbox() {
    if (!lightbox || !lightboxOpen) return;
    lightboxOpen = false;
    lightbox.classList.remove('is-open');
    document.body.classList.remove('lightbox-open');
    pageRegions.forEach((region) => {
      region.inert = false;
    });

    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus({ preventScroll: true });
    }

    closeTimer = window.setTimeout(() => {
      if (!lightboxOpen) lightbox.hidden = true;
    }, 230);
  }

  function showShot(offset) {
    if (!lightboxOpen) return;
    renderShot(currentShot + offset);
  }

  shotTriggers.forEach((trigger) => {
    trigger.addEventListener('click', () => openLightbox(trigger.dataset.shot, trigger));
  });

  /* Warm a screenshot on hover/focus intent instead of on window load,
     so lightbox images are not downloaded by visitors who never open one. */
  shotTriggers.forEach((trigger) => {
    const warm = () => {
      const shot = shots[trigger.dataset.shot];
      if (shot) {
        const preload = new Image();
        preload.src = shot.src;
      }
    };
    trigger.addEventListener('pointerenter', warm, { once: true });
    trigger.addEventListener('focus', warm, { once: true });
  });

  if (lightbox) {
    lightbox.querySelectorAll('[data-lightbox-close]').forEach((control) => {
      control.addEventListener('click', closeLightbox);
    });
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => showShot(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => showShot(1));
  }

  /* ------------------------------------------------------------------------
     Shared keyboard behaviour
     ------------------------------------------------------------------------ */

  window.addEventListener('keydown', (event) => {
    if (lightboxOpen && lightbox) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        showShot(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        showShot(1);
        return;
      }
      if (event.key === 'Tab') {
        const focusable = [lightboxClose, lightboxPrev, lightboxNext].filter(Boolean);
        const index = focusable.indexOf(document.activeElement);
        if (event.shiftKey) {
          if (index <= 0) {
            event.preventDefault();
            focusable[focusable.length - 1].focus();
          }
        } else if (index === -1 || index === focusable.length - 1) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
      return;
    }

    if (!isMenuOpen()) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      setMenu(false);
      if (toggle) toggle.focus();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = [brand, toggle, ...menuLinks].filter(Boolean);
      const index = focusable.indexOf(document.activeElement);
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusable[focusable.length - 1].focus();
        }
      } else if (index === focusable.length - 1) {
        event.preventDefault();
        focusable[0].focus();
      }
    }
  });

})();
