(() => {
  const canvas = document.getElementById('closing-mark');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0, strength: 0, active: false };
  let width, height, scale, layers, glow;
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

    // Offset both sides of the SVG path along its miter normals.
    const path = [[8, 17], [19, 48], [32, 23], [45, 48], [56, 17]];
    const edges = path.slice(1).map(([x, y], i) => {
      const dx = x - path[i][0], dy = y - path[i][1];
      const length = Math.hypot(dx, dy);
      return { x: -dy / length, y: dx / length, length };
    });
    const normals = path.map((_, i) => {
      const a = edges[i - 1] || edges[i], b = edges[i] || a;
      const k = 1 + a.x * b.x + a.y * b.y;
      return [(a.x + b.x) / k, (a.y + b.y) / k];
    });
    edges.forEach(({ length }, i) => {
      for (let j = 0; j < length * 46; j++) {
        const t = random();
        const spread = random() < .81 ? (random() - .5) * 3.5 + .18 * normal() : normal() * 2.8;
        const at = axis => {
          const a = path[i][axis] + spread * normals[i][axis];
          const b = path[i + 1][axis] + spread * normals[i + 1][axis];
          return a + (b - a) * t;
        };
        const light = Math.abs(spread) > 2 ? 1 : 3;
        add(at(0) - 32, at(1) - 30, .13 + .23 * random(), light + Math.floor(random() * 3), 1);
      }
    });
    for (let i = 0; i < 400; i++) {
      const a = random() * 6.283;
      const r = 2.5 * Math.sqrt(random()) + (random() < .14 ? normal() * 1.8 : 0);
      add(Math.cos(a) * r, Math.sin(a) * r - 18, .18 + .2 * random(), r > 2.5 ? 6 : 7, .7);
    }
    glow = ctx.createRadialGradient(0, -18, 0, 0, -18, 10);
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
    ctx.fillRect(-10, -28, 20, 20);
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
    scale = Math.min(width / 78, height / 60);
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
