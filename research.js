// Two small, decorative canvases. No scroll interception or work off screen.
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

  // Change the profile of the same unbroken thread when a different question opens.
  const canvas = document.querySelector('#question-wave');
  const ctx = canvas.getContext('2d');
  const topics = [...document.querySelectorAll('.topics details')];
  let width, height, white, orange, selected = 0, weights = [1, 0, 0, 0];
  function size() {
    const scale = Math.min(2, devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    function ink(rgb) {
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, 'rgba(' + rgb + ',0)');
      gradient.addColorStop(.35, 'rgb(' + rgb + ')');
      gradient.addColorStop(.8, 'rgb(' + rgb + ')');
      gradient.addColorStop(1, 'rgba(' + rgb + ',0)');
      return gradient;
    }
    white = ink('236,232,222');
    orange = ink('255,93,44');
  }
  function drawWave(t) {
    if (!width || !height) return;
    ctx.clearRect(0, 0, width, height);
    weights = weights.map((w, i) => {
      const target = i === selected ? 1 : 0;
      return reduced.matches ? target : w + (target - w) * .105;
    });
    const [retention, review, sentiment, markets] = weights;
    const moving = .64 + Math.sin(t * .6) * .13;
    const phase = .75 * Math.sin(.68 * t);
    const crest = .69 + .08 * Math.sin(.47 * t);
    const freq = 10 * retention + 15 * review + 7 * sentiment + 22 * markets;
    const point = (u, v) => {
      const a = u * freq + phase + 2.2 * v;
      const b = (u - crest) * 6;
      const envelope = Math.sin(Math.PI * u) * (.65 + .35 * Math.cos(3 * u - 2));
      const peak = Math.exp(-b * b) * Math.cos(4 * b + 2 * v - phase);
      const fold = .21 * Math.sin(a + .85 * Math.sin(4 * u + v + t * .34))
        + .075 * Math.sin(a * 1.41 - 4.4 * v + .47 * t) + .095 * v;
      return height * (.51 + envelope * (fold - (.10 + .13 * sentiment) * peak));
    };
    const count = width < 520 ? 38 : 58;
    const samples = Math.ceil(width / 3);
    ctx.strokeStyle = white;
    for (let i = 0; i <= count; i++) {
      const v = (i / count) * 2 - 1;
      ctx.globalAlpha = .13 + .29 * (1 - v * v);
      ctx.lineWidth = .62;
      ctx.beginPath();
      for (let j = 0; j <= samples; j++) {
        const u = j / samples;
        ctx.lineTo(u * width, point(u, v));
      }
      ctx.stroke();
    }
    ctx.strokeStyle = orange;
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.65;
    ctx.beginPath();
    for (let j = 0; j <= samples; j++) {
      const u = j / samples;
      ctx.lineTo(u * width, point(u, 0));
    }
    ctx.stroke();
    const x = moving * width, y = point(moving, 0);
    ctx.fillStyle = '#ff5b30';
    for (const [r, opacity] of [[18, .09], [10, .2], [4.2, 1]]) {
      ctx.beginPath();
      ctx.globalAlpha = opacity;
      ctx.arc(x, y, r, 0, 2 * Math.PI);
      ctx.fill();
    }
  }
  size();
  const refresh = animate(canvas, drawWave);
  const resize = () => { size(); refresh(); };
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener('resize', resize);
  topics.forEach((topic, i) => topic.addEventListener('toggle', () => {
    if (!topic.open) return;
    selected = i;
    refresh();
  }));

  // The projector and the dust use the photograph's coordinate system. Resizing
  // the crop during the scroll keeps the beam attached to the lens.
  const projector = document.querySelector('#projector');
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
    for (const d of dust) {
      const u = (d.x + time * d.speed) % 1;
      const v = (d.y + time * d.speed * .85) % 1;
      const x = 988 * (1 - u);
      const y = 179 + 32 * u + (18 + 336 * u) * v;
      light.globalAlpha = (.13 + .75 * Math.abs(Math.sin(d.phase + time * 1.4))) *
        Math.sin(v * Math.PI) * Math.sin(u * Math.PI);
      light.beginPath();
      light.arc(x, y, d.size, 0, 2 * Math.PI);
      light.fill();
    }
  });
})();
