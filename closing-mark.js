(() => {
  const canvas = document.getElementById('closing-mark');
  const ctx = canvas?.getContext('2d');
  const mark = document.querySelector('.brand svg');
  const letter = mark?.querySelector('path');
  const signal = mark?.querySelector('circle');
  if (!ctx || !letter || !signal) return;

  const centre = mark.viewBox.baseVal.width / 2;
  const cx = signal.cx.baseVal.value - centre;
  const cy = signal.cy.baseVal.value - centre;
  const radius = signal.r.baseVal.value;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, strength: 0, active: false };
  let width, height, scale, layers, glow, mask;
  let visible = !('IntersectionObserver' in window);
  let elapsed = 0, last = 0, frame = 0;
  const settle = 5200;
  const clamp = x => Math.min(1, Math.max(0, x));
  const ease = x => x * x * (3 - 2 * x);

  function compose() {
    // Keep the same constellation when the viewport changes.
    let seed = 8327;
    function random() {
      seed = Math.imul(seed, 1664525) + 1013904223;
      return (seed >>> 0) / 4294967296;
    }
    const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.283 * random());
    const half = width / scale / 2;
    layers = Array.from({ length: 8 }, () => []);
    function add(x, y, size, layer, travel) {
      const side = x + normal() * 9 > 0 ? 1 : -1;
      layers[layer].push({
        x, y, size, delay: random() * .48, phase: random() * 6.283,
        dx: side * (half * .45 + random() * half * .6) * travel,
        dy: normal() * 12 * travel, curve: normal() * 10 * travel
      });
    }

    // Two loose, folded streams pass behind the strokes.
    for (let i = 0; i < 3800; i++) {
      const u = random() * 2 - 1;
      const bend = Math.sin(4.7 * u + .3);
      const strand = random() < .65 ? 1 : -1;
      const y = 17 * bend + 4 * u + strand * 2.7 * Math.cos(6 * u + .7)
        + normal() * (.28 + 4.5 * random() ** 2);
      if (random() < (1 - u ** 4) * Math.abs(u)) {
        add(u * half, y, .09 + .16 * random(), Math.floor(random() * 3), .35);
      }
    }
    for (let i = 0; i < 750; i++) {
      const x = (random() - .5) * width / scale;
      const y = (random() - .5) * height / scale;
      if (Math.abs(x) < half * .96 && Math.abs(y) < 28) {
        add(x, y, .09 + .18 * random(), Math.floor(random() * 4), .18);
      }
    }

    // Sample the masthead's actual outline once, independent of screen density.
    const density = 4;
    const side = 2 * centre * density;
    if (!mask) {
      const stamp = document.createElement('canvas');
      stamp.width = stamp.height = side;
      const ink = stamp.getContext('2d', { willReadFrequently: true });
      ink.scale(density, density);
      ink.fill(new Path2D(letter.getAttribute('d')));
      mask = ink.getImageData(0, 0, side, side).data;
    }
    for (let i = 0; i < side * side; i++) {
      if (mask[i * 4 + 3] < 128) continue;
      const x = (i % side + random()) / density - centre;
      const y = (Math.floor(i / side) + random()) / density - centre;
      add(x, y, .12 + .23 * random(), 3 + Math.floor(random() * 3), 1);
      if (random() < .14) {
        add(x + normal() * 2, y + normal() * 2, .1 + .17 * random(), 1, .8);
      }
    }
    for (let i = 0; i < Math.PI * radius ** 2 * 22; i++) {
      const a = random() * 6.283;
      const r = radius * Math.sqrt(random()) + (random() < .14 ? normal() * 1.8 : 0);
      add(cx + Math.cos(a) * r, cy + Math.sin(a) * r, .18 + .2 * random(), r > radius ? 6 : 7, .7);
    }
    glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 10);
    glow.addColorStop(0, 'rgba(255,91,48,.32)');
    glow.addColorStop(1, 'rgba(255,91,48,0)');
  }

  function draw(now) {
    frame = 0;
    if (!width || !height || !visible || document.hidden) return;
    if (!layers) compose();
    // On high-refresh displays cap the entry at 60 fps and the settling drift at 30.
    const minFrame = elapsed < 1700 || pointer.active || pointer.strength ? 16 : 32;
    if (last && now - last < minFrame && !reduced.matches) return wake();
    const dt = last ? Math.min(120, now - last) : 16;
    last = now;
    elapsed = reduced.matches ? settle : Math.min(settle, elapsed + dt);
    const target = pointer.active && !reduced.matches ? 1 : 0;
    pointer.strength += (target - pointer.strength) * (1 - Math.exp(-dt / 105));
    if (Math.abs(target - pointer.strength) < .005 || reduced.matches) pointer.strength = target;

    const drift = 1 - ease(elapsed / settle);
    const gather = elapsed / 1100;
    ctx.clearRect(-width / scale / 2, -height / scale / 2, width / scale, height / scale);
    ctx.fillStyle = glow;
    ctx.globalAlpha = ease(clamp(gather - .45));
    ctx.fillRect(cx - 10, cy - 10, 20, 20);
    const pulse = clamp((elapsed - 1560) / 1300);
    if (pulse > 0 && pulse < 1) {
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 5.5 * pulse, 0, Math.PI * 2);
      ctx.lineWidth = .18;
      ctx.strokeStyle = '#ff5b30';
      ctx.globalAlpha = .65 * (1 - pulse);
      ctx.stroke();
    }
    const opacity = [.12, .22, .32, .52, .75, 1, .45, 1];
    layers.forEach((points, layer) => {
      ctx.globalAlpha = opacity[layer] * ease(clamp(elapsed / 420));
      ctx.fillStyle = layer < 6 ? '#f2f1ed' : '#ff5b30';
      for (const dot of points) {
        let x = dot.x, y = dot.y;
        if (drift) {
          const t = 1 - ease(clamp(gather - dot.delay));
          const sway = Math.sin(elapsed * .0015 + dot.phase) * drift;
          x += dot.dx * t + sway * (layer < 3 ? 2 : .25);
          y += dot.dy * t + t * (1 - t) * 4 * dot.curve + sway * .55;
        }
        if (pointer.strength) {
          const dx = x - pointer.x, dy = y - pointer.y;
          const proximity = 1 - (dx * dx + dy * dy) / 144;
          if (proximity > 0) {
            const displacement = pointer.strength * proximity ** 2 * (proximity - .5) * 2;
            x += dx * displacement;
            y += dy * displacement;
          }
        }
        ctx.fillRect(x - dot.size / 2, y - dot.size / 2, dot.size, dot.size);
      }
    });
    if (drift || target !== pointer.strength) wake();
    else last = 0;
  }

  function wake() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = Math.min(width / 78, height / 64);
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, canvas.width / 2, canvas.height / 2);
    layers = null;
    wake();
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else {
    addEventListener('resize', resize);
    resize();
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      wake();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', wake);
  reduced.addEventListener('change', wake);
  canvas.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType === 'touch') return;
    pointer.x = (event.offsetX - width / 2) / scale;
    pointer.y = (event.offsetY - height / 2) / scale;
    pointer.active = true;
    wake();
  });
  canvas.addEventListener('pointerleave', () => {
    pointer.active = false;
    wake();
  });
})();
