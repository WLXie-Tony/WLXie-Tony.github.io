// Decorative canvases. No scroll interception or work off screen.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function animate(canvas, paint) {
    let frame, time = 0, last = 0;
    let visible = !('IntersectionObserver' in window);
    const refresh = () => {
      if (frame) cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden) frame = requestAnimationFrame(draw);
    };
    function draw(now) {
      if (!last || now - last >= 31) {
        time += last ? Math.min(.1, (now - last) * .001) : 0;
        last = now;
        paint(reduced.matches ? 0 : time);
      }
      frame = reduced.matches ? 0 : requestAnimationFrame(draw);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        refresh();
      }).observe(canvas);
    }
    document.addEventListener('visibilitychange', refresh);
    reduced.addEventListener('change', refresh);
    refresh();
    return refresh;
  }

  // Draw in CSS pixels, only while the artwork is visible. Both illustrations
  // are decorative. All research questions and navigation remain native HTML.
  function illustration(canvas, render) {
    const ctx = canvas.getContext('2d');
    let w, h;
    const refresh = animate(canvas, t => {
      if (!w || !h) return;
      ctx.clearRect(0, 0, w, h);
      render(ctx, w, h, t);
    });
    function resize() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const scale = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      refresh();
    }
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else addEventListener('resize', resize);
    return refresh;
  }

  function researchQuestions() {
    const tau = Math.PI * 2;
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    const topics = [...document.querySelectorAll('.topics details')];
    // The same points appear in all five illustrations. Keep their displayed
    // positions so even a rapid change of topics starts at the current frame.
    const points = Array.from({ length: 1440 }, () => ({
      u: Math.random(), spread: 2 * Math.random() - 1,
      seed: Math.random(), x: 0, y: 0, alpha: 0
    }));
    let active = 0, lastTime = 0, changed = -1;
    const refresh = illustration(document.getElementById('question-wave'), (ctx, w, h, t) => {
      const phase = reduced.matches ? 1 : (t - changed) / .64;
      const settled = ease((phase - .4) / .6);
      const scale = Math.max(.8, Math.min(1.2, w / 525));
      const ember = '#ff6c42', ivory = '#f4f2ec';
      function dot(x, y, r, opacity, color) {
        ctx.fillStyle = color;
        ctx.globalAlpha = opacity;
        ctx.beginPath();
        ctx.arc(x * w, y * h, r * scale, 0, tau);
        ctx.fill();
      }
      function beacon(x, y) {
        dot(x, y, 18, .09 * settled, ember);
        dot(x, y, 9, .22 * settled, ember);
        dot(x, y, 4, settled, ember);
      }
      function plot(i, x, y, alpha, signal = false, radius = .95) {
        const p = points[i];
        const f = ease(phase * 1.25 - .25 * p.seed);
        p.x = f === 1 ? x : p.startX + f * (x - p.startX);
        p.y = f === 1 ? y : p.startY + f * (y - p.startY);
        p.alpha = f === 1 ? alpha : p.startAlpha + f * (alpha - p.startAlpha);
        if (p.alpha > .02) dot(p.x, p.y, radius * (.66 + .45 * p.seed), p.alpha, signal ? ember : ivory);
      }
      function trace(yAt) {
        ctx.strokeStyle = ember;
        ctx.lineWidth = 1.4;
        ctx.globalAlpha = settled;
        ctx.beginPath();
        for (let n = 0; n <= 180; n++) ctx.lineTo(n / 180 * w, yAt(n / 180) * h);
        ctx.stroke();
      }

      function retention() {
        // A stream flows on. Part of it curves back to its starting point.
        const tilt = .11 * Math.sin(.7 * t);
        function loop(u, v) {
          return .5 - (.25 + v * .078) * Math.sin(u) + (.125 + v * .044) * Math.sin(2 * u + tilt)
            + .055 * v * Math.sin(3 * u + t * .45);
        }
        const xAt = (u, v) => .49 - .35 * Math.cos(u) + v * .052 * (1 - Math.cos(u));
        points.forEach(({u, spread: v, seed}, i) => {
          const p = (u + t * (.072 + seed * .065)) % 1;
          if (i % 4 === 0) {
            const y = .5 + p * (.24 * Math.sin(6 * p) + v * .15);
            plot(i, .14 + .86 * p, y, .62 * (1 - p));
          } else {
            plot(i, xAt(tau * p, v), loop(tau * p, v), .78 - .57 * Math.abs(v));
          }
        });
        for (let k = -14; k <= 14; k++) {
          ctx.strokeStyle = k ? ivory : ember;
          ctx.lineWidth = k ? .65 : 1.65;
          ctx.globalAlpha = settled * (k ? .21 - .13 * Math.abs(k / 14) : 1);
          ctx.beginPath();
          for (let n = 0; n <= 132; n++) {
            const a = tau * n / 132;
            ctx.lineTo(xAt(a, k / 14) * w, loop(a, k / 14) * h);
          }
          ctx.stroke();
        }
        const a = 1.9 + t * 1.03;
        dot(xAt(0, 0), loop(0, 0), 3.5, settled, ember);
        beacon(xAt(a, 0), loop(a, 0));
      }

      function reviews() {
        const snippets = ['“Helpful staff”', '“By the park”', '“Quiet rooms”'];
        ctx.font = '470 ' + Math.min(21, w * .038) + 'px "Inter Tight", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = settled;
        snippets.forEach((text, i) => {
          ctx.fillStyle = i === 1 ? ember : ivory;
          ctx.fillText(text, (.092 + .012 * Math.sin(.7 * t + 5 * i)) * w, (.23 + .27 * i) * h);
        });
        points.forEach(({u, spread, seed}, i) => {
          const band = i % 3;
          const center = .23 + band * .27;
          const k = Math.floor(i / 3);
          const p = (u + t * (.1 + .06 * seed)) % 1;
          if (k < 60) {
            const x = .663 + (k % 12) * .021;
            const y = center + (Math.floor(k / 12) - 2) * .049;
            const glow = Math.max(0, Math.cos(t * 2.2 - x * 14));
            plot(i, x, y, .64 + .34 * glow, band === 1, 1.95);
          } else {
            const x = .32 + .335 * p;
            const y = center + spread * (.15 - .14 * p) + .038 * Math.sin(6 * p + t) * (1 - p);
            plot(i, x, y, (.3 + .48 * seed) * Math.sin(Math.PI * p), band === 1, .84);
          }
        });
      }

      function choices() {
        const branch = (x, lane) => .5 + .34 * lane * ease((x - .38) / .5);
        points.forEach(({u, spread, seed}, i) => {
          const lane = i % 3 - 1;
          const x = (u + t * (.085 + seed * .06)) % 1;
          const ripple = Math.sin(9 * x + 2 * spread + t * .7);
          const width = x < .38 ? .17 * (1 - x / .38) : .09 * Math.sin((x - .38) * Math.PI * 2);
          const y = branch(x, lane) + width * (.6 * spread + .4 * ripple);
          plot(i, x, y, .75 * ease(x * 7) * ease((1 - x) * 8), lane === -1);
        });
        trace(x => branch(x, -1));
        beacon(.38, .5);
        for (const lane of [-1, 0, 1]) dot(.88, branch(.88, lane), 3, settled, lane === -1 ? ember : ivory);
      }

      function measurement() {
        const scan = .5 + .31 * Math.sin(t * .82 + .6);
        points.forEach(({u, spread, seed}, i) => {
          const col = i % 40, row = Math.floor(i / 40);
          const x = .09 + col * .021;
          const peak = 29 * Math.exp(-(((x - .5) / .196) ** 2));
          const y = .84 - row * .024;
          const scatter = Math.exp(-(((x - scan) / .107) ** 2)) * (row / 34);
          const inGroup = row < peak;
          plot(i, x + .043 * spread * scatter,
            y + .13 * Math.sin(t + tau * u) * scatter,
            inGroup ? .42 + seed * .52 : .32 * scatter, Math.abs(x - scan) < .033, 1.54);
        });
      }

      function attention() {
        const focus = .5 + .5 * Math.cos(t * .88);
        function peaks(x, v = 0) {
          const a = Math.exp(-(((x - .32 - v * .048) / .097) ** 2));
          const b = Math.exp(-(((x - .70 + v * .062) / .106) ** 2));
          return .8 - a * (.28 + .35 * focus) - b * (.63 - .35 * focus)
            + .033 * Math.sin(30 * x + t * .71 + v * 2) + .072 * v;
        }
        points.forEach(({u, spread, seed}, i) => {
          const x = (u + .03 * t) % 1;
          plot(i, x, peaks(x, spread), (.25 + seed * .55) * Math.sin(Math.PI * x));
        });
        trace(x => peaks(x));
        const x = .32 + .38 * ease(1 - focus);
        beacon(x, peaks(x));
      }
      [retention, reviews, choices, measurement, attention][active]();
      lastTime = t;
    });

    topics.forEach((topic, i) => topic.addEventListener('toggle', () => {
      if (!topic.open || i === active) return;
      active = i;
      changed = lastTime;
      for (const p of points) {
        p.startX = p.x;
        p.startY = p.y;
        p.startAlpha = p.alpha;
      }
      refresh();
    }));
  }
  researchQuestions();

  // The thread enters the photograph at the actual projector lens, even as
  // the scene zooms and switches between landscape and portrait crops.
  function evidenceThread() {
    const thread = document.getElementById('projector-thread');
    const lens = document.getElementById('projector');
    const header = document.querySelector('.site-header');
    illustration(thread, (ctx, w, h, t) => {
      const frame = thread.getBoundingClientRect();
      const origin = lens.getBoundingClientRect();
      const edge = thread.parentElement.getBoundingClientRect().bottom;
      const fade = Math.min(1, (edge - header.offsetHeight) / (innerHeight * .34));
      if (fade <= 0) return;
      const xEnd = origin.left + origin.width * 988 / 1120 - frame.left;
      const yEnd = origin.top + origin.height * 187 / 1400 - frame.top;
      const start = (edge - frame.top) * .6;
      const line = ctx.createLinearGradient(0, 0, xEnd, 0);
      line.addColorStop(0, '#ff5b3000');
      line.addColorStop(.45, '#ff5b30');
      line.addColorStop(1, '#ffd293');
      const yAt = (u, v) => start * (1 - u ** 3) + yEnd * u ** 3 +
        (.52 - u) * start * Math.sin(u * 6 + t * .42) * (1 - u) +
        (1 - u) * v * start * .56 * Math.cos(u * 5 + t * .38);
      ctx.strokeStyle = line;
      for (let i = -7; i <= 7; i++) {
        ctx.lineWidth = i === 0 ? 1.25 : .7;
        ctx.globalAlpha = fade * (i === 0 ? .88 : .21);
        ctx.beginPath();
        for (let j = 0; j <= 120; j++) ctx.lineTo(xEnd * j / 120, yAt(j / 120, i / 7));
        ctx.stroke();
      }
      ctx.fillStyle = line;
      for (let i = 0; i < 440; i++) {
        const u = (i * .618 + t * (.06 + .014 * (i % 7))) % 1;
        ctx.globalAlpha = fade * (.29 + .15 * (i % 5));
        ctx.beginPath();
        ctx.arc(xEnd * u, yAt(u, Math.sin(i) * 1.2), .6 + .23 * (i % 4), 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }
  evidenceThread();

  // The projector and the dust use the photograph's coordinate system. Resizing
  // the crop during the scroll keeps the beam attached to the lens.
  const projector = document.querySelector('#projector');
  const reel = projector.closest('.sequence');
  const light = projector.getContext('2d');
  projector.width = 1120;
  projector.height = 1400;
  const dust = Array.from({ length: 290 }, () => ({
    x: Math.random(), y: Math.random(), speed: .018 + .034 * Math.random(),
    size: .45 + 1.65 * Math.random(), phase: 2 * Math.PI * Math.random()
  }));
  const beam = light.createLinearGradient(0, 0, 988, 0);
  beam.addColorStop(0, '#ffac6a00');
  beam.addColorStop(.6, '#ffb47d60');
  beam.addColorStop(1, '#ffe3bacc');
  const flare = light.createRadialGradient(988, 187, 1, 988, 187, 102);
  flare.addColorStop(0, '#fff2ce');
  flare.addColorStop(.18, '#ffbc8366');
  flare.addColorStop(1, '#fd975000');
  let gatheredAt = null;
  animate(projector, time => {
    light.clearRect(0, 0, 1120, 1400);
    const glow = .75 + .14 * Math.sin(time * 4.8) + .09 * Math.cos(time * 6.5);
    light.fillStyle = flare;
    light.globalAlpha = glow;
    light.fillRect(880, 80, 216, 216);
    light.fillStyle = beam;
    light.globalAlpha = .48 * glow;
    light.beginPath();
    light.moveTo(988, 179);
    light.lineTo(0, 211);
    light.lineTo(0, 565);
    light.lineTo(988, 197);
    light.fill();
    light.fillStyle = '#ffe4bf';
    // On the first turn into the findings the same dust briefly resolves
    // into a moving dot matrix inside the light cone, then drifts away.
    if (!reel.classList.contains('reading') || reduced.matches) gatheredAt = null;
    else if (gatheredAt === null) gatheredAt = time;
    const age = gatheredAt === null ? 10 : time - gatheredAt;
    for (let index = 0; index < dust.length; index++) {
      const d = dust[index];
      const u = (d.x + time * d.speed) % 1;
      const v = (d.y + time * d.speed * .85) % 1;
      let x = 988 * (1 - u);
      let y = 179 + 32 * u + (18 + 336 * u) * v;
      let alpha = (.13 + .75 * Math.abs(Math.sin(d.phase + time * 1.4))) * Math.sin(v * Math.PI) * Math.sin(u * Math.PI);
      if (age < 3.2) {
        const column = index % 29, row = Math.floor(index / 29);
        const t = Math.max(0, Math.min(1, (age - .018 * column) / .74, (2.9 - age + .025 * row) / 1.15));
        const weight = t * t * (3 - 2 * t);
        const pulse = 1 + .44 * Math.sin(column * .47 + time * 3.2);
        x += (140 + column * 22 - x) * weight;
        y += (352 - column * 4.35 + (row - 4.5) * 12 * pulse - y) * weight;
        alpha += (.76 - alpha) * weight;
      }
      light.globalAlpha = alpha;
      light.beginPath();
      light.arc(x, y, d.size + alpha * .68, 0, 2 * Math.PI);
      light.fill();
    }
  });
})();
