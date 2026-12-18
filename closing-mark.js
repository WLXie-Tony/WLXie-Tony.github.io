// One continuous handoff from the projected earth to the masthead's exact outline.
(() => {
  const stage = document.querySelector('.finale');
  const canvas = document.getElementById('closing-mark');
  const ctx = canvas?.getContext('2d');
  const globe = document.getElementById('academic-globe');
  const dock = stage.querySelector('.mark-dock');
  const contact = document.getElementById('contact');
  const about = document.getElementById('about');
  const layout = about.querySelector('.about-layout');
  const emblem = document.querySelector('.brand svg');
  if (!ctx || !emblem || !profileGlobe) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const small = matchMedia('(max-width: 760px)');
  const ink = '#090a0b', paper = '#efede7', fire = '#ff602e';
  const tau = Math.PI * 2;
  const clamp = n => Math.max(0, Math.min(1, n));
  const mix = (a, b, t) => a + (b - a) * t;
  function ease(a, b, n) {
    const t = clamp((n - a) / (b - a));
    return t * t * (3 - 2 * t);
  }
  const half = emblem.viewBox.baseVal.width / 2;
  const pin = emblem.querySelector('circle');
  const signalY = pin.cy.baseVal.value - half;
  const signalR = pin.r.baseVal.value;
  const pointer = { x: 0, y: 0, force: 0, active: false };
  let width, height, bar, scale, frame = 0, last = 0;
  let visible = !('IntersectionObserver' in window);
  let progress = null, pulseStart = -Infinity, lift = 0;
  let letters, sparks;

  // Seeded coordinates let a reverse scroll put every grain back in its place.
  function sample() {
    let seed = 8327;
    function rand() {
      seed = Math.imul(seed, 1664525) + 1013904223;
      return (seed >>> 0) / 4294967296;
    }
    const normal = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(tau * rand());
    const stamp = document.createElement('canvas');
    const density = 4, side = 2 * half * density;
    stamp.width = stamp.height = side;
    const pen = stamp.getContext('2d', { willReadFrequently: true });
    pen.scale(density, density);
    pen.fill(new Path2D(emblem.querySelector('path').getAttribute('d')));
    const mask = pen.getImageData(0, 0, side, side).data;
    letters = [];
    function add(x, y, faint = false) {
      const u = rand() * 2 - 1;
      const lane = rand() > .53 ? 1 : -1;
      letters.push({
        x, y, u, lane, fuzz: normal() * (.016 + .19 * rand() ** 3),
        delay: rand(), size: .13 + rand() * .21,
        alpha: faint ? .12 + rand() * .24 : .52 + rand() * .48
      });
    }
    for (let i = 0; i < mask.length; i += 4) {
      if (mask[i + 3] < 128) continue;
      const x = ((i / 4) % side + rand()) / density - half;
      const y = (Math.floor(i / 4 / side) + rand()) / density - half;
      add(x, y);
      if (rand() < .17) add(x + normal() * 2.4, y + normal() * 2.4, true);
    }
    // Sparse tails echo the two arms of the wave in the opening.
    for (let i = 0; i < 1900; i++) {
      const u = rand() * 2 - 1;
      add(u * 45, Math.sin(u * 4.3) * 17 + normal() * (rand() < .28 ? 11 : 3), true);
    }
    sparks = Array.from({ length: 1100 }, () => {
      const a = rand() * tau;
      const r = Math.sqrt(rand()) * signalR + (rand() < .14 ? normal() * 1.45 : 0);
      return { x: r * Math.cos(a), y: r * Math.sin(a), size: .16 + rand() * .22, delay: rand() };
    });
  }

  function disc(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }

  // As the grid falls away, the dark hemisphere expands into the contact background.
  function eclipse(p, x, y, radius) {
    if (p <= .055) {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      return 0;
    }
    if (p >= .565) {
      ctx.fillStyle = ink;
      ctx.fillRect(0, 0, width, height);
      return Infinity;
    }
    const limit = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const r = radius + limit * ease(.21, .565, p);
    const field = ctx.createRadialGradient(x, y, 0, x, y, r + 32);
    const limb = r / (r + 32);
    field.addColorStop(0, ink);
    field.addColorStop(limb * .68, '#0c0c0d');
    field.addColorStop(limb * .94, '#1d1816');
    field.addColorStop(limb * .994, '#40251a');
    field.addColorStop(limb, '#f48252');
    field.addColorStop((r + 1.4) / (r + 32), '#fad6bf');
    field.addColorStop(1, paper);
    if (p < .185) {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = ease(.055, .185, p);
    }
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    return r;
  }

  // Project a shared folded ribbon between the sphere and the two letter strokes.
  function paint(p, now, source, dest, travel, animate, baseY) {
    const mid = height - bar;
    const { grains, count, origin, radius } = profileGlobe.project();
    const homeX = source.left + source.width / 2;
    const gx = homeX, gy = mix(baseY, Math.max(baseY, bar + radius + 12), ease(.12, .25, p));
    const ex = dest.left + dest.width / 2;
    const ey = dest.top + dest.height / 2 - (animate ? Math.max(0, mid - travel) : 0);
    scale = Math.min(dest.width / 81, dest.height / (small.matches ? 70 : 63));
    const time = now * .00048;
    const hx = mix(gx, ex, ease(.16, .83, p));
    const crest = mix(gy, bar + mid * .5, ease(.18, .44, p));
    const hy = mix(crest, ey, ease(.53, .84, p));
    const span = Math.min(width * .47, 820);
    const amplitude = Math.min(mid * .245, width * .25);
    const bend = p * 5.6 - 2.68 + Math.sin(time) * .22;
    const fly = ease(.065, .21, p);
    const darkRadius = animate ? eclipse(p, gx, gy, radius) : Infinity;
    const disperse = ease(.142, .409, p);
    const bright = ease(.29, .47, p) * (1 - ease(.57, .88, p));
    const focus = ease(.67, .92, p);
    const strength = pointer.force * focus;
    const spot = 12 * scale;
    const sx = gx + origin[0], sy = gy + origin[1];
    const wave = (u, lane) => .75 * Math.sin(u * 4.1 + bend) + .24 * Math.sin(u * 7.4 - bend)
      + lane * (.38 * Math.sin(u * 4.7 - bend) + .18 * Math.cos(7 * u));
    let prevColor;
    for (let i = 0; i < letters.length; i++) {
      const v = letters[i];
      let x = ex + v.x * scale, y = ey + v.y * scale;
      let size = v.size * scale, alpha = v.alpha;
      if (p < .86) {
        const k = (i % count) * 3;
        const rise = ease(.145 + v.delay * .1, .402 + v.delay * .095, p);
        const land = ease(.47 + v.delay * .105, .745 + v.delay * .115, p);
        const u = v.u;
        const depth = 1 + v.lane * .1 * Math.sin(u * 3 + bend);
        const wx = hx + u * span * depth;
        const wy = hy + amplitude * (wave(u, v.lane) + v.fuzz) * (1 - u ** 6 * .4);
        // A short outward spin detaches the land from the sphere before it unfurls.
        const a = rise * v.lane * .87;
        const s = Math.sin(a), c = Math.cos(a);
        const startX = gx + (grains[k] * c - grains[k + 1] * s) * (1 + rise);
        const startY = gy + (grains[k + 1] * c + grains[k] * s) * (1 + rise);
        x = mix(mix(startX, wx, rise), x, land);
        y = mix(mix(startY, wy, rise), y, land);
        size = mix(grains[k + 2] * 1.78, mix(1.1, size, land), disperse);
        alpha = mix(i < count ? 1 : 0, alpha, disperse) * fly;
        if (bright && v.delay < .03) size *= 1 + bright * .85;
      }
      if (strength) {
        const dx = x - pointer.x, dy = y - pointer.y;
        const r = Math.max(0, 1 - (dx * dx + dy * dy) / (spot * spot));
        x += dx * r * r * strength;
        y += dy * r * r * strength;
      }
      const inside = (x - gx) ** 2 + (y - gy) ** 2 < darkRadius * darkRadius;
      const color = bright > 0 && v.delay < .027 ? fire : inside ? '#f6f3eb' : '#292723';
      if (color !== prevColor) ctx.fillStyle = prevColor = color;
      ctx.globalAlpha = alpha;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }

    // Carry the selected place along the central strand, then let it bloom over the X.
    const arrival = ease(.60, .89, p);
    const u = mix(-.43, .46, ease(.3, .7, p));
    const x = mix(mix(sx, hx + u * span, disperse), ex, arrival);
    const y = mix(mix(sy, hy + amplitude * wave(u, 0), disperse), ey + signalY * scale, arrival);
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 11 * scale);
    glow.addColorStop(0, '#ff571a80');
    glow.addColorStop(1, '#ff571a00');
    ctx.globalAlpha = fly;
    disc(x, y, 11 * scale, glow);
    const burst = ease(.725, .955, p);
    ctx.globalAlpha = fly * (1 - burst);
    disc(x, y, mix(4.7, 6, disperse), fire);
    if (p > .23) {
      ctx.fillStyle = fire;
      const tail = ease(.28, .41, p) * (1 - ease(.705, .9, p));
      for (const dot of sparks) {
        const lag = dot.delay ** 3 * tail;
        const prior = ease(.60, .89, p - lag * .12);
        const px = x + (prior - arrival) * (ex - hx - u * span)
          - lag * .36 * span * (1 - prior) + dot.x * scale * burst;
        const py = y + (prior - arrival) * (ey + signalY * scale - hy - amplitude * wave(u, 0))
          + amplitude * (wave(u - lag * .36, 0) - wave(u, 0)) * (1 - prior) + dot.y * (scale * burst + lag * .44);
        ctx.globalAlpha = Math.max(burst, (1 - dot.delay) * tail * .6);
        const r = Math.max(.75, dot.size * scale);
        ctx.fillRect(px - r / 2, py - r / 2, r, r);
      }
    }
    const beat = (now - pulseStart) / 1150;
    if (beat >= 0 && beat < 1 && !reduced.matches) {
      ctx.globalAlpha = .62 * (1 - beat);
      ctx.strokeStyle = fire;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, scale * (signalR + 7 * ease(0, 1, beat)), 0, tau);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    frame = 0;
    if (!visible || document.hidden || !width) return;
    const mid = height - bar;
    const distance = height - contact.getBoundingClientRect().top;
    const dest = dock.getBoundingClientRect();
    const source = globe.getBoundingClientRect();
    const enabled = !reduced.matches && mid >= 410 && source.height > 0;
    const target = !enabled || distance >= mid - 1 ? 1 : distance < 1 ? 0 : distance / mid;
    const dt = last ? Math.min(80, now - last) : 16;
    const prev = progress;
    if (progress === null || !enabled || distance < 0) progress = target;
    else {
      // Smooth coarse wheel increments without intercepting native page scrolling.
      const delta = (target - progress) * (1 - Math.exp(-dt / 74));
      progress += Math.min(delta, dt / 860);
      if (Math.abs(target - progress) < .001) progress = target;
    }
    if (prev !== null && prev < .9 && progress >= .9) pulseStart = now;
    const p = progress;
    const flight = enabled && p > 0 && p < 1;
    // Keep the live globe aligned with its particles, even on short screens or a fast swipe.
    const homeTop = source.top - lift + distance;
    const drift = Math.min(mid * Math.min(.163, p), Math.max(0, homeTop - bar - 8));
    const offset = flight && p < .42 ? distance - drift : 0;
    if (offset !== lift) {
      lift = offset;
      layout.style.translate = lift ? `0 ${lift}px` : '';
    }
    stage.classList.toggle('in-flight', flight);
    stage.classList.toggle('departing', enabled && p > .205);
    stage.classList.toggle('arriving', enabled && p < .68);
    if (flight) stage.style.setProperty('--map-alpha', 1 - ease(.065, .21, p));
    ctx.clearRect(0, 0, width, height);
    if (!p || (!flight && (dest.top >= height || dest.bottom <= 0))) {
      last = 0;
      return;
    }
    if (!letters) sample();
    const force = pointer.active && !reduced.matches ? 1 : 0;
    pointer.force = mix(pointer.force, force, 1 - Math.exp(-dt / 110));
    if (Math.abs(force - pointer.force) < .005) pointer.force = force;
    paint(p, now, source, dest, distance, flight, homeTop + source.height / 2 - drift);
    if (!reduced.matches && (p !== target || pointer.force !== force || now - pulseStart < 1150)) {
      last = now;
      wake();
    } else last = 0;
  }

  function wake() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    bar = document.querySelector('.header-inner').offsetHeight;
    const dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(4600000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    progress = null;
    wake();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) {
        ctx.clearRect(0, 0, width, height);
        progress = null;
      } else wake();
    }).observe(stage);
  }
  dock.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    wake();
  });
  dock.addEventListener('pointerleave', () => {
    pointer.active = false;
    wake();
  });
  about.querySelector('.background-switcher').addEventListener('locationchange', () => {
    if (progress > .055 && progress < .21 && !reduced.matches) {
      scrollBy({ top: contact.getBoundingClientRect().top - height, behavior: 'smooth' });
    }
  });
  stage.addEventListener('focusin', event => {
    if (!event.target.matches(':focus-visible') || reduced.matches) return;
    const section = event.target.closest('section');
    if ((section === about && progress > .2) || (section === contact && progress < .68)) {
      section.scrollIntoView({ behavior: 'instant' });
      progress = null;
      wake();
    }
  });
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', resize);
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', resize);
  if ('ResizeObserver' in window) new ResizeObserver(wake).observe(stage);
  resize();
})();
