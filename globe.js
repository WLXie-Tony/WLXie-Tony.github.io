// Places in the About section. No online map tiles or location services.
const profileGlobe = (() => {
  const canvas = document.getElementById('academic-globe');
  const ctx = canvas?.getContext('2d');
  const switcher = document.querySelector('.background-switcher');
  if (!ctx || !switcher) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tau = 2 * Math.PI;
  const rad = Math.PI / 180;
  const orange = '#ed5123';
  const paper = '#efede7';
  const mix = (a, b, t) => a + (b - a) * t;
  const ease = n => {
    const t = Math.max(0, Math.min(1, n));
    return t * t * (3 - 2 * t);
  };

  function geographic(lon, lat) {
    const r = Math.cos(lat * rad);
    return [r * Math.cos(lon * rad), r * Math.sin(lon * rad), Math.sin(lat * rad)];
  }

  const places = {
    chicago: { name: 'Chicago', point: geographic(-87.65, 41.85) },
    boulder: { name: 'Boulder', point: geographic(-105.27, 40.02) },
    hk: { name: 'Hong Kong', point: geographic(114.17, 22.28) },
    china: { name: 'China', point: geographic(105, 36) },
    sydney: { name: 'Sydney', point: geographic(151.21, -33.87) },
    christchurch: { name: 'Christchurch', point: geographic(172.63, -43.53) }
  };
  // Each view keeps the relevant places together on the visible hemisphere.
  // A region has a centered label only, without a city pin or leader line.
  const views = {
    research: {
      chicago: { camera: [-175, 50], label: [1.04, -.69] },
      boulder: { camera: [-183, 50], label: [1.07, .07] },
      hk: { camera: [-203, 44], label: [-1.02, .32] }
    },
    education: {
      chicago: { camera: [-152, 9], label: [1.02, -.78] },
      sydney: { camera: [-166, 1], label: [-1.04, .34] },
      christchurch: { camera: [-154, -8], label: [.5, .8] }
    },
    industry: {
      hk: { camera: [-233, 22], label: [1.1, .49] },
      china: { camera: [-249, 31] }
    }
  };

  // Public-domain land from naturalearthdata.com (ne_110m_land). On a 128-row
  // equal-spacing grid each byte triple encodes row, first and last land point.
  const runs = atob(
    'AAACAQAIAgAPAwAAAwIVBAIaBQMKBQwfBgQLBg0OBhEmBwICBwQMBxERBxQsCAMPCBMTCBUyCQURCRk3CgcUCh09CwsLCw8TCxUW' +
    'CyBEDBERDBgYDCRKDRkaDSo4DTpPDhwcDjQ9Dj9TDztBD0VWEEFCEE9PEFFSEFVYESIiEiUlGS0uGi4vGy8wHDAyHTE0HjM2HzQ3' +
    'H6ytIDY5ILGyITc7IaqqIbe3Ijk8Iq2uIry9Izo/I8HBJDtCJLW1JMXGJTxFJbW6JcnJJj5GJri9JsvLJz9GJ0hJJ3V1J62uJ7vB' +
    'KEFLKHZ7KLG1KLzFKUJNKXh+KbO6Kb3JKkNPKnmAKrXLK0RQK3qDK7fPLEVSLHuFLLnRLUZTLX2HLbzULkdVLn6KLpGSLr7WL0hY' +
    'L3+ML5KUL8DXMElbMICNMJSWMMPZMUlcMYGOMZWXMcfaMeXlMkpdMoGQMpeZMsvaM0peM4KSM5ibM83cM/LyNElfNIOVNJqcNNDY' +
    'NNzdNUhgNYSXNZ2eNdLTNdXYNd7fNkhhNoWYNp6eNtfaNt7fN0diN4aYN9nZOEdjOIeZOO/vOUdlOYiZOdbWOeLiOebmOkdlOoia' +
    'OszPOuDmO0ZlO4iZO8rKO+HmO+zsPEZkPIiaPMnJPNTUPNbWPODmPUdjPYibPcnKPdHSPdXWPd7lPkZfPoecPsjJPs7SPtXWPt7f' +
    'PuHiP0dcP4adP8fJP87TP9fXP97eQEdbQIeeQMbIQM7TQNXYQUhbQYefQcbHQcnJQc/TQklbQoehQsXGQsjJQtHTQ0lZQ3l6Q35+' +
    'Q4OhQ8PEQ8fIQ9HSREhVRHehRMbGRNHRRNfXRUVFRUhURXahRbe4RcXFRdXXRkRERkZHRklTRnWhRrS1RsTERsjIRtHRR0JDR0lP' +
    'R1FRR3ShR7O1R8PDR8fIR9HRR9PVSEFCSEtMSHKaSLGzSMHBSMTIST9CSXGbSbCzScHHSjxCSnCXSpqdSq+ySr/GSs/PSzg9S3CV' +
    'S5ieS62yS7u8S77ES83NTDU9TG+TTJeeTKyxTLrBTMzMTTM3TTw9TUhKTW6RTZWfTaqxTbi/TcLCTjI2Tjw9TkVFTm2QTpOeTqmx' +
    'Tra+TsHBTzE1T0JDT2yOT5GdT6WxT7TAUDA1UGuMUI+bUKLBUMTEUSwsUS80UWuKUY2VUZiYUaDAUisrUi00Uj8/UmqIUoqSUpi/' +
    'UykqUywzUz0+U2mGU4iQU5O9VCo0VDw9VGmNVJC7VScnVSk3VTo8VWmLVY24ViYmVig7Vmd1Vnl7VoK2Vry8VyU7V2ZyV4CzV7m5' +
    'WCM7WGZvWH+vWLa3WLm5WSI7WWdtWXysWbCxWba3WiE6WmFkWmtrWm5uWnJyWnWCWoWqWq6uWrO1Wx84W19jW3BwW3N+W4KkW6qq' +
    'W7KyXB45XF1hXGpqXG1tXHF8XH+iXKSnXK6uXR45XVtgXWdoXWpuXXFyXXZ5XX2kXh04XllfXmRkXmdsXnN2XnmjXqeoXxw4Xzo6' +
    'X1thX2NpX29yX3WgX6OkYBw7YFlnYGpqYGxwYHSdYRs3YVZoYWqZYhozYjU2Yjk7YlOWYxgzYzg4Y1OSY5SUZBcrZC01ZE6PZRYp' +
    'ZSw1ZUpNZU+KZZGRZhUoZioyZkdIZkpKZk+DZoyNZwcHZxMlZykvZ0dHZ01NZ1F+Z4eJaAgIaBIiaCgtaEREaElJaEtLaE57aIOE' +
    'aQgJaRAfaSYraUFBaUVFaUdIaUx3aX5+agYKag4eaiUnaikpakJGakt3anp7awUcayMkay0uaz9Ca0Vya3R3bAUcbCQkbCssbD1A' +
    'bEJ1bQYbbR0ebSEjbSgqbTEybTs9bT9CbURubgEBbgQbbh8gbiIibiYpbi8wbjk7bj0/bkFqbwAAbwUabx4gbyQobzY9b0BkcAAA' +
    'cAQQcBMTcBcXcBkZcBsdcCEncDQ5cDs7cD1AcEJecQQJcQwOcRAVcRcXcRkbcR8mcTE0cTs7cT09cT9TcVdXcgUFcg4QchMTchUY' +
    'ch0jcjY2cjk5cjtMcwwPcxERcxMUcxshczU2czhBc0RFdAsMdBERdBgedC4udDQ5dD8/dQsMdQ4RdRYcdSsrdTE0dTk6dgsLdg4Q' +
    'dhIZdigodi4vdw4OdxAXdxwceAsNeA8UeBkaeCQkeQoSeR8fegkKeg0N'
  );
  const land = [];
  for (let i = 0; i < runs.length; i += 3) {
    const lat = (runs.charCodeAt(i) + .5) * 180 / 128 - 90;
    const columns = Math.round(256 * Math.cos(lat * rad));
    for (let k = runs.charCodeAt(i + 1); k <= runs.charCodeAt(i + 2); k++) {
      land.push(geographic((k + .5) * 360 / columns - 180, lat));
    }
  }
  const grid = [];
  for (let lon = 0; lon < 360; lon += 15) {
    grid.push(Array.from({ length: 61 }, (_, i) => geographic(lon, i * 3 - 90)));
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    grid.push(Array.from({ length: 121 }, (_, i) => geographic(i * 3, lat)));
  }

  const base = document.createElement('canvas');
  const map = base.getContext('2d');
  let w, h, radius, markers, labels;
  let { view, city } = switcher.dataset;
  let current = [-202, 36], start = current;
  const aim = [0, 0], tilt = [0, 0];
  // The closing animation starts from the projected land, including the live camera tilt.
  const grains = new Float32Array(land.length * 3);
  let grainCount = 0;
  let elapsed = 0, duration = 1100, frame = 0, last = 0;
  let entering = false;
  let visible = !('IntersectionObserver' in window);

  function circle(c, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
  }

  // Orthographic projection. Cache the land and grid once the camera settles.
  function globe() {
    const lon = (current[0] + tilt[0]) * rad, lat = (current[1] + tilt[1]) * rad;
    const dx = Math.cos(lon), dy = Math.sin(lon);
    const cy = Math.cos(lat), sy = Math.sin(lat);
    function project([x, y, z]) {
      const front = x * dx + y * dy;
      return [(y * dx - x * dy) * radius, (front * sy - z * cy) * radius, front * cy + z * sy];
    }
    map.clearRect(-w / 2, -h / 2, w, h);
    circle(map, 0, 0, radius);
    const shade = map.createRadialGradient(-radius * .32, -radius * .36, 0, 0, 0, radius);
    shade.addColorStop(0, '#ffffffbd');
    shade.addColorStop(.68, '#ffffff21');
    shade.addColorStop(.93, '#4b4b4610');
    shade.addColorStop(1, '#4b4b4625');
    map.fillStyle = shade;
    map.fill();
    map.lineWidth = .8;
    map.strokeStyle = '#1f1e1a42';
    map.stroke();
    map.beginPath();
    for (const line of grid) {
      let drawing = false;
      for (const point of line) {
        const [x, y, z] = project(point);
        if (z > 0) {
          if (drawing) map.lineTo(x, y);
          else map.moveTo(x, y);
        }
        drawing = z > 0;
      }
    }
    map.lineWidth = .6;
    map.strokeStyle = '#34353632';
    map.stroke();

    const dotSize = Math.max(.7, radius / 154);
    map.fillStyle = '#242628';
    map.beginPath();
    grainCount = 0;
    for (const point of land) {
      const [x, y, z] = project(point);
      if (z <= 0) continue;
      const dot = dotSize * (.14 + .95 * Math.sqrt(z));
      grains[grainCount++] = x;
      grains[grainCount++] = y;
      grains[grainCount++] = dot;
      map.moveTo(x + dot, y);
      map.arc(x, y, dot, 0, tau);
    }
    map.fill();
    markers = {};
    for (const key in places) markers[key] = project(places[key].point);
  }

  function arc(from, to, lift, travel, tracing) {
    const [x, y] = markers[from], [u, v] = markers[to];
    const a = (x + u) * .5 - (y - v) * lift;
    const b = (y + v) * .5 - (u - x) * lift;
    // Split the curve at the moving dot to trace each leg on entry.
    const t = Math.max(0, Math.min(1, travel));
    const cx = mix(x, a, t), cy = mix(y, b, t);
    const px = mix(cx, mix(a, u, t), t), py = mix(cy, mix(b, v, t), t);
    ctx.beginPath();
    ctx.moveTo(x, y);
    if (tracing) ctx.quadraticCurveTo(cx, cy, px, py);
    else ctx.quadraticCurveTo(a, b, u, v);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = '#e44b1e';
    ctx.stroke();
    if (!reduced.matches && travel > 0 && travel < 1) {
      const a0 = ctx.globalAlpha;
      for (let k = 1; k <= 14; k++) {
        const f = Math.max(0, t - k * .008);
        ctx.globalAlpha = a0 * (1 - k / 15) * .68;
        circle(ctx, mix(mix(x, a, f), mix(a, u, f), f), mix(mix(y, b, f), mix(b, v, f), f), 2.7 - k * .12);
        ctx.fillStyle = '#ff7336';
        ctx.fill();
      }
      ctx.globalAlpha = a0;
      circle(ctx, px, py, 2.7);
      ctx.fillStyle = orange;
      ctx.fill();
    }
  }

  function label(key, [offset, yText] = [0, 0]) {
    const [x, y, z] = markers[key];
    if (z <= 0) return;
    ctx.globalAlpha *= ease(z / .14);
    const active = key === city;
    const side = Math.sign(offset);
    const size = Math.max(10.5, Math.min(13, w * .03));
    const name = places[key].name.toUpperCase();
    ctx.font = '500 ' + size + 'px "IBM Plex Mono", Consolas, monospace';
    const width = ctx.measureText(name).width;
    const limit = w / 2 - width - 3;
    const tx = side ? side * Math.min(limit, radius * Math.abs(offset)) : x;
    const ty = side ? yText * radius : y;
    if (ctx.globalAlpha > .25) labels[key] = { x: tx + side * width / 2, y: ty, width };
    if (side) {
      const elbow = tx - side * Math.min(18, radius * .12);
      const reveal = reduced.matches || (!entering && !active) ? 1 : ease((elapsed - 130) / 570);
      const length = Math.hypot(elbow - x, ty - y) + Math.abs(tx - elbow);
      ctx.setLineDash([length, length + 1]);
      ctx.lineDashOffset = length * (1 - reveal);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(elbow, ty);
      ctx.lineTo(tx - side * 5, ty);
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = paper;
      ctx.stroke();
      ctx.lineWidth = .8;
      ctx.strokeStyle = active ? orange : '#777771';
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
    ctx.textAlign = side ? (side > 0 ? 'left' : 'right') : 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = paper;
    const labelAlpha = ctx.globalAlpha;
    if (entering && !reduced.matches) ctx.globalAlpha *= ease((elapsed - 320) / 420);
    ctx.strokeText(name, tx, ty);
    ctx.fillStyle = active ? '#aa340f' : '#333532';
    ctx.fillText(name, tx, ty);
    ctx.globalAlpha = labelAlpha;

    if (!side) {
      if (active) {
        const length = width * (reduced.matches ? 1 : ease(elapsed / 550));
        ctx.fillStyle = orange;
        ctx.fillRect(x - length / 2, y + size * .56, length, 1.5);
      }
      return;
    }

    if (active) {
      circle(ctx, x, y, 9);
      ctx.fillStyle = '#ed51232e';
      ctx.fill();
      const beat = reduced.matches ? .45 : (elapsed % 2500) / 2500;
      circle(ctx, x, y, 6 + 13 * beat);
      ctx.strokeStyle = 'rgba(241,82,35,' + (.7 * (1 - beat)) + ')';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    circle(ctx, x, y, active ? 4.7 : 3.3);
    ctx.fillStyle = orange;
    ctx.fill();
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  function draw(now) {
    frame = 0;
    if (!visible || !radius || document.hidden) return;
    if (last && elapsed >= duration && now - last < 31 && !reduced.matches) return wake();
    const dt = last ? now - last : 16;
    elapsed = reduced.matches ? duration : elapsed + dt;
    last = now;
    const t = ease(elapsed / duration);
    const scene = views[view];
    const camera = scene[city].camera;
    const lon = mix(start[0], camera[0], t), lat = mix(start[1], camera[1], t);
    let moving = false;
    for (let axis = 0; axis < 2; axis++) {
      const before = tilt[axis];
      const diff = aim[axis] - before;
      tilt[axis] = reduced.matches ? 0 : Math.abs(diff) < .025 ? aim[axis] : before + diff * (1 - Math.exp(-dt / 125));
      moving ||= before !== tilt[axis];
    }
    if (!markers || moving || lon !== current[0] || lat !== current[1]) {
      current = [lon, lat];
      globe();
    }
    ctx.clearRect(-w / 2, -h / 2, w, h);
    ctx.drawImage(base, -w / 2, -h / 2, w, h);
    // Fade the new labels in as the earth turns, clipping at the horizon.
    const opacity = entering ? ease((t - .12) / .6) : 1;
    if (view === 'education') {
      const nearestEdge = Math.min(markers.christchurch[2], markers.sydney[2], markers.chicago[2]);
      ctx.globalAlpha = opacity * ease(nearestEdge / .14);
      const tracing = entering && !reduced.matches && elapsed < 1550;
      const loopTime = entering ? Math.max(0, elapsed - 2250) : elapsed;
      const phase = tracing ? (elapsed - 400) / 1150 : (loopTime % 5100) / 4100;
      arc('christchurch', 'sydney', .35, phase / .22, tracing);
      arc('sydney', 'chicago', .47, (phase - .22) / .78, tracing);
    }
    labels = {};
    for (const key in scene) {
      ctx.globalAlpha = opacity;
      label(key, scene[key].label);
    }
    ctx.globalAlpha = 1;
    if (!reduced.matches && (moving || t < 1 || scene[city].label)) wake();
  }

  function wake() {
    if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    radius = Math.min(w * .317, h * .465);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [ctx, map]) {
      c.canvas.width = Math.round(w * dpr);
      c.canvas.height = Math.round(h * dpr);
      c.setTransform(dpr, 0, 0, dpr, c.canvas.width / 2, c.canvas.height / 2);
      c.lineJoin = 'round';
    }
    markers = null;
    wake();
  }
  switcher.addEventListener('locationchange', () => {
    entering = view !== switcher.dataset.view;
    ({ view, city } = switcher.dataset);
    start = current;
    last = 0;
    elapsed = 0;
    duration = entering ? 1000 : 820;
    labels = null;
    wake();
  });

  // Map labels and pins are also tappable. The matching buttons expose the
  // same interaction to keyboard users and assistive technology.
  function hit(event) {
    if (!labels || !markers) return;
    const x = event.offsetX - w / 2, y = event.offsetY - h / 2;
    let closest = 18, target;
    for (const key in labels) {
      const label = labels[key];
      if (Math.abs(x - label.x) < label.width / 2 + 6 && Math.abs(y - label.y) < 15) return key;
      const distance = Math.hypot(x - markers[key][0], y - markers[key][1]);
      if (distance < closest) {
        closest = distance;
        target = key;
      }
    }
    return target;
  }
  canvas.addEventListener('click', event => {
    const city = hit(event);
    if (city) switcher.dispatchEvent(new CustomEvent('locationselect', { detail: { city } }));
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    canvas.style.cursor = hit(event) ? 'pointer' : '';
    if (reduced.matches) return;
    aim[0] = (event.offsetX / w - .5) * 8;
    aim[1] = (.5 - event.offsetY / h) * 6;
    wake();
  });
  canvas.addEventListener('pointerleave', () => {
    aim.fill(0);
    wake();
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      last = 0;
      wake();
    }).observe(canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
  else addEventListener('resize', resize);
  reduced.addEventListener('change', wake);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    wake();
  });
  document.fonts?.ready.then(wake);
  resize();
  return {
    project() {
      if (!markers) globe();
      return { grains, count: grainCount / 3, origin: markers[city], radius };
    }
  };
})();
