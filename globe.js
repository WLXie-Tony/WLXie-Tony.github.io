// Education, in geographic context. No online map tiles or location services.
(() => {
  const canvas = document.getElementById('academic-globe');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controls = document.querySelectorAll('button[data-city]');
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

  const cities = {
    chicago: { name: 'Chicago', point: geographic(-87.65, 41.85), view: [-152, 9] },
    sydney: { name: 'Sydney', point: geographic(151.21, -33.87), view: [-166, 1] },
    christchurch: { name: 'Christchurch', point: geographic(172.63, -43.53), view: [-154, -8] }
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

  const labels = {};
  const base = document.createElement('canvas');
  const map = base.getContext('2d');
  let w, h, radius, markers;
  let city = 'chicago';
  let current = [-167, -3], start = current;
  let elapsed = 0, duration = 1650, frame = 0, last = 0;
  let visible = !('IntersectionObserver' in window);

  function circle(c, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
  }

  // Orthographic projection. Cache the land and grid once the camera settles.
  function globe() {
    const lon = current[0] * rad, lat = current[1] * rad;
    const dx = Math.cos(lon), dy = Math.sin(lon);
    const cy = Math.cos(lat), sy = Math.sin(lat);
    function project([x, y, z]) {
      const front = x * dx + y * dy;
      return [(y * dx - x * dy) * radius, (front * sy - z * cy) * radius, front * cy + z * sy];
    }
    map.clearRect(-w / 2, -h / 2, w, h);
    circle(map, 0, 0, radius);
    const shade = map.createRadialGradient(-radius * .32, -radius * .36, 0, 0, 0, radius);
    shade.addColorStop(0, '#ffffff76');
    shade.addColorStop(.78, '#ffffff0e');
    shade.addColorStop(1, '#4b4b460d');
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
    for (const point of land) {
      const [x, y, z] = project(point);
      if (z <= 0) continue;
      const dot = dotSize * (.14 + .95 * Math.sqrt(z));
      map.moveTo(x + dot, y);
      map.arc(x, y, dot, 0, tau);
    }
    map.fill();
    markers = {};
    for (const key of Object.keys(cities)) markers[key] = project(cities[key].point);
  }

  function arc(from, to, lift, travel) {
    const [x, y] = markers[from], [u, v] = markers[to];
    const a = (x + u) * .5 - (y - v) * lift;
    const b = (y + v) * .5 - (u - x) * lift;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(a, b, u, v);
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = '#e44b1e';
    ctx.stroke();
    if (!reduced.matches && travel > 0 && travel < 1) {
      const px = mix(mix(x, a, travel), mix(a, u, travel), travel);
      const py = mix(mix(y, b, travel), mix(b, v, travel), travel);
      circle(ctx, px, py, 2.7);
      ctx.fillStyle = orange;
      ctx.fill();
    }
  }

  function label(key, offset, yText) {
    const [x, y] = markers[key];
    const active = key === city;
    const side = Math.sign(offset);
    const size = Math.max(10.5, Math.min(13, w * .03));
    const name = cities[key].name.toUpperCase();
    ctx.font = '500 ' + size + 'px "IBM Plex Mono", Consolas, monospace';
    const width = ctx.measureText(name).width;
    const limit = w / 2 - width - 3;
    const tx = side * Math.min(limit, radius * Math.abs(offset));
    const ty = yText * radius;
    labels[key] = { x: tx + side * width / 2, y: ty, width };
    const elbow = tx - side * Math.min(18, radius * .12);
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
    ctx.textAlign = side > 0 ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = paper;
    ctx.strokeText(name, tx, ty);
    ctx.fillStyle = active ? '#aa340f' : '#333532';
    ctx.fillText(name, tx, ty);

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
    if (last && now - last < 31 && !reduced.matches) return wake();
    elapsed += last ? Math.min(80, now - last) : 16;
    last = now;
    const t = reduced.matches ? 1 : ease(elapsed / duration);
    const view = cities[city].view;
    const lon = mix(start[0], view[0], t), lat = mix(start[1], view[1], t);
    if (!markers || lon !== current[0] || lat !== current[1]) {
      current = [lon, lat];
      globe();
    }
    ctx.clearRect(-w / 2, -h / 2, w, h);
    ctx.drawImage(base, -w / 2, -h / 2, w, h);
    const phase = (elapsed % 5100) / 4100;
    arc('christchurch', 'sydney', .35, phase / .22);
    arc('sydney', 'chicago', .47, (phase - .22) / .78);
    label('chicago', 1.02, -.78);
    label('sydney', -1.04, .34);
    label('christchurch', .5, .8);
    if (!reduced.matches) wake();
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
  function select(target) {
    if (target === city || !cities[target]) return;
    city = target;
    start = current;
    elapsed = 0;
    duration = 960;
    for (const button of controls) button.setAttribute('aria-pressed', button.dataset.city === city);
    wake();
  }
  for (const button of controls) {
    const choose = () => select(button.dataset.city);
    button.addEventListener('focus', choose);
    button.addEventListener('click', choose);
  }

  // Map labels and pins are also tappable. The matching buttons expose the
  // same interaction to keyboard users and assistive technology.
  function hit(event) {
    if (!markers) return;
    const x = event.offsetX - w / 2, y = event.offsetY - h / 2;
    let closest = 18, target;
    for (const key in markers) {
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
  canvas.addEventListener('click', event => select(hit(event)));
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') canvas.style.cursor = hit(event) ? 'pointer' : '';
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
  document.addEventListener('visibilitychange', wake);
  document.fonts?.ready.then(wake);
  resize();
})();
