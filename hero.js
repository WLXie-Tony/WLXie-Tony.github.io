// Unstructured language → related phrases → a signal to test.
// All geometry uses CSS pixels. WebGL and the 2D fallback share the same motion and hit tests.
(() => {
  'use strict';

  const hero = document.querySelector('.hero');
  if (!hero) return;
  const stage = hero.querySelector('.hero-stage');
  const canvas = hero.querySelector('#hero-gl');
  const overlay = hero.querySelector('#hero-ui');
  const ui = overlay.getContext('2d');
  const acts = [...hero.querySelectorAll('.act')];
  const steps = [...hero.querySelectorAll('.hero-steps li')];
  const progress = hero.querySelector('.hero-progress-line');
  const hint = hero.querySelector('.hero-hint');
  const tip = hero.querySelector('.hero-tip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 760px) and (min-height: 501px), (max-width: 760px) and (orientation: portrait)');

  const stops = [0, .32, .64, .96];
  const orange = '#ff6037';
  const ivory = '#f3f0e9';
  const gray = '#b7b5b0';
  const mono = '"IBM Plex Mono", Consolas, monospace';
  const reviewFont = size => '500 ' + size + 'px system-ui, sans-serif';
  const tau = 2 * Math.PI;
  const clamp = x => Math.max(0, Math.min(x, 1));
  const mix = (a, b, k) => a + (b - a) * k;
  const ramp = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const random = seed => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Illustrative review fragments, independent of the published studies.
  const example = ['“Loved the food.', 'Won’t be back.”'];
  const phrases = ['“No volveré.”', '“' + example[1], '“一次就够了”'];
  const translations = ['I won’t return.', '', 'Once was enough.'];
  const reviews = [
    example.join(' '),
    // Even the smallest screens show these four alongside the main review.
    '「また来たい」', phrases[2], phrases[0], '“조금 짰어요”',
    '“Worth the wait.”', '“Je reviendrai.”',
    '“Ottimo caffè.”', '“I miss the old menu.”', '“Gern wieder.”',
    '“Tardaron mucho.”', '“Perfect for two.”', '“Un peu cher.”',
    '“The staff remembered my name.”', '“等了好久”', '“Great coffee, cold toast.”',
    '“Next time I’ll book ahead.”', '“Ya reservé otra mesa.”', '“I’d bring friends.”',
    '“Le pain était excellent.”', '“Same time next week?”', '“We left early.”',
    '“Too loud to talk.”', '“下次还来”'
  ];

  let W, H, mobile, rect, count, cloud, pixels, words, streams;
  let top = 0, span = 0, current = 0, destination = 0, active = -1;
  let renderer, frame = 0, lastTime = 0, visible = true, seconds = 0;
  const pointer = { x: 0, y: 0, on: false, touch: false, dx: 0, dy: 0 };
  const marker = { x: 0, y: 0 };
  let waveHeight, waveTop, voices;

  // Four floats per particle: x, y, diameter and opacity (negative for warm light).
  function webGLRenderer(node) {
    const gl = node.getContext('webgl', { depth: false, antialias: false, alpha: true });
    if (!gl) return null;
    const prog = gl.createProgram();
    function attach(type, src) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec4 point;
      uniform vec2 resolution;
      uniform float dpr;
      varying vec4 light;
      void main() {
        vec2 ndc = point.xy / resolution * 2. - 1.;
        gl_Position = vec4(ndc.x, -ndc.y, 0., 1.);
        float size = point.z * dpr;
        gl_PointSize = max(2., size);
        vec3 tone = point.w < 0. ? vec3(1.,.365,.191) : vec3(.968,.957,.924);
        light = vec4(tone, abs(point.w) * min(size * .5, 1.));
      }
    `);
    attach(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec4 light;
      void main() {
        float opacity = (1. - smoothstep(.19, .50, length(gl_PointCoord - .5))) * light.a;
        gl_FragColor = vec4(light.rgb * opacity, opacity);
      }
    `);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    const attr = gl.getAttribLocation(prog, 'point');
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr, 4, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return {
      gl: true,
      resize(dpr) {
        node.width = Math.round(W * dpr);
        node.height = Math.round(H * dpr);
        gl.viewport(0, 0, node.width, node.height);
        gl.uniform2f(gl.getUniformLocation(prog, 'resolution'), W, H);
        gl.uniform1f(gl.getUniformLocation(prog, 'dpr'), dpr);
      },
      draw(n) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER, pixels, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.POINTS, 0, n);
      }
    };
  }

  function fallback() {
    const node = canvas.cloneNode(false);
    canvas.replaceWith(node);
    const ctx = node.getContext('2d');
    return {
      resize(dpr) {
        node.width = Math.round(W * dpr);
        node.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      },
      draw(n) {
        ctx.clearRect(0, 0, W, H);
        for (let i = 0; i < n * 4; i += 4) {
          const size = pixels[i + 2] * .8;
          ctx.fillStyle = pixels[i + 3] < 0 ? orange : ivory;
          ctx.globalAlpha = Math.abs(pixels[i + 3]);
          ctx.fillRect(pixels[i] - size / 2, pixels[i + 1] - size / 2, size, size);
        }
      }
    };
  }

  // Measure once at layout time so captions fit without horizontal compression.
  function fitReviews(ctx, lines, width, limit) {
    ctx.font = reviewFont(100);
    const widest = Math.max(...lines.map(line => ctx.measureText(line).width));
    return Math.min(limit, width * 100 / widest);
  }

  // The same points move from the wave into the review and on to the pattern.
  function lettering(lines, maxWidth, maxHeight, centreY) {
    const bitmap = document.createElement('canvas');
    const ctx = bitmap.getContext('2d', { willReadFrequently: true });
    const size = fitReviews(ctx, lines, maxWidth, maxHeight / lines.length);
    const font = reviewFont(size);
    const padding = size * .22;
    bitmap.width = Math.ceil(maxWidth + padding * 2);
    bitmap.height = Math.ceil(lines.length * size + 2 * padding);
    ctx.font = font;
    ctx.fillStyle = ivory;
    const left = (bitmap.width - Math.max(...lines.map(line => ctx.measureText(line).width))) / 2;
    const baseline = padding + size * .78;
    lines.forEach((line, j) => ctx.fillText(line, left, baseline + j * size));
    const x = rect.x + (rect.w - bitmap.width) / 2;
    const y = centreY - bitmap.height / 2;
    const alpha = ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
    const dots = [];
    for (let i = 0; i < alpha.length; i += 4) {
      if (alpha[i + 3] > 110) dots.push(i / 4);
    }
    const targets = new Float32Array(count * 2);
    const rand = random(317);
    for (let i = 0; i < count; i++) {
      const index = dots[Math.floor(rand() * dots.length)] || 0;
      targets[2 * i] = x + index % bitmap.width + rand();
      targets[2 * i + 1] = y + Math.floor(index / bitmap.width) + rand();
    }
    return { x: x + left, y: y + baseline, font, size, targets };
  }

  // Leave space for the moving locator and the review that grows out of the wave.
  // Each anchor is a fraction of the wave's width and height, followed by depth.
  function scatterReviews() {
    const rand = random(592);
    const { x: left, w } = rect;
    const anchors = mobile ? [
      [.19, .10, .94], [.81, .23, .85], [.16, .49, .76],
      [.81, .88, .60], [.79, .56, .38]
    ] : [
      [.16, .09, .91], [.79, .23, .87], [.16, .82, .83],
      [.81, .91, .66], [.13, .44, .57], [.87, .55, .62],
      [.54, -.04, .45], [.48, 1.04, .42], [.93, .02, .38],
      [.04, .62, .27], [.71, .40, .26], [.32, .28, .32]
    ];
    const base = mobile ? Math.min(16, w * .044) : Math.min(22, Math.max(15, w * .036));
    const capacity = mobile ? (waveHeight < 150 ? 4 : 5)
      : w < 360 || waveHeight < 300 ? 6 : w < 480 ? 9 : 12;
    return anchors.slice(0, capacity).map(([u, v, depth], i) => {
      const index = i + 1;
      const size = fitReviews(ui, [reviews[index]], w * .37, Math.round(base * (.62 + .38 * depth)));
      const font = reviewFont(size);
      ui.font = font;
      const width = Math.ceil(ui.measureText(reviews[index]).width) + 10;
      const height = Math.ceil(size * 1.25) + 8;
      const x = Math.min(left + u * w, W - width / 2 - 12);
      const y = waveTop + waveHeight * v;
      // Supersample even on standard-density screens for subpixel motion.
      const sprite = document.createElement('canvas');
      sprite.width = width * 2;
      sprite.height = height * 2;
      const ctx = sprite.getContext('2d');
      ctx.scale(2, 2);
      ctx.font = font;
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#090a0bd9';
      ctx.fillStyle = ivory;
      ctx.lineJoin = 'round';
      ctx.lineWidth = 3;
      ctx.strokeText(reviews[index], 5, height / 2);
      ctx.fillText(reviews[index], 5, height / 2);
      return { index, x, y, width, height, sprite, depth, phase: rand() * tau };
    });
  }

  function layout() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    mobile = compact.matches;
    const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.8 : 1.6);
    renderer.resize(dpr);
    overlay.width = Math.round(W * dpr);
    overlay.height = Math.round(H * dpr);
    ui.setTransform(dpr, 0, 0, dpr, 0, 0);
    const y = Math.max(72, .115 * H);
    rect = mobile
      ? { x: .075 * W, y, w: .85 * W, h: .427 * H - y }
      : { x: .545 * W, y: .205 * H, w: .392 * W, h: .59 * H };
    const { x, w, h } = rect;
    waveTop = rect.y;
    waveHeight = mobile ? .358 * H - waveTop : h;
    const quality = renderer.gl ? 1 : .36;
    count = Math.round(quality * Math.min(mobile ? 8700 : 22400, Math.max(7400, w * h / 11)));
    pixels = new Float32Array(count * 4);
    words = lettering(example, .96 * w, h * .62, rect.y + h * .46);
    ui.font = words.font;
    words.underline = ui.measureText('Won’t be back').width;
    words.width = ui.measureText(example[0]).width;
    words.quote = ui.measureText('“').width;
    words.initialSize = Math.min(mobile ? 16 : 22, w * .046, waveHeight * .115);
    voices = scatterReviews();
    words.phraseSize = fitReviews(ui, phrases, .46 * w, Math.min(30, h * .12));
    words.glossSize = fitReviews(ui, translations, .45 * w, Math.max(11, words.phraseSize * .62));
    // Precompute two particle arrangements. Three streams of language converge,
    // then a single clean trace emerges from a field of scattered observations.
    const rand = random(831);
    streams = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const j = i * 6;
      const u = rand();
      const lane = i % phrases.length - 1;
      const spread = (rand() + rand() + rand() - 1.5);
      const spray = rand() < .17;
      const strand = spread * (spray ? .16 : .056) * (.09 + Math.sin(Math.PI * u));
      const s = rand();
      const noise = s > .27;
      streams[j] = x + w * (.49 + .414 * u);
      streams[j + 1] = rect.y + h * (stream(u, lane) + strand);
      streams[j + 2] = (spray ? .1 : .34) * (.42 + rand() * .58);
      streams[j + 3] = x + w * u;
      streams[j + 4] = rect.y + h * (pulse(u) + spread * (noise ? .32 : .016));
      streams[j + 5] = (noise ? .14 : -.74) * Math.sin(u * Math.PI) * rand();
    }
    const rows = mobile ? 64 : 94;
    cloud = new Float32Array(count * 6);
    for (let i = 0; i < count; i++) {
      const j = i * 6;
      const stray = rand() < .19;
      cloud[j] = rand() * 1.56 - .28;
      cloud[j + 1] = Math.floor(rand() * rows) / rows * 2 - 1;
      cloud[j + 2] = rand();
      cloud[j + 3] = rand();
      cloud[j + 4] = (rand() - .5) * (stray ? 1.15 : .014);
      cloud[j + 5] = stray ? .58 : 1;
    }
  }

  // A corrugated sheet of light. Its folds briefly concentrate many points in one place.
  // Pointer displacement depends on depth, so the silhouettes move at different speeds.
  let phase1, phase2, phase3;
  function wave(u, v) {
    return .5 + .286 * Math.sin(6.5 * u + 1.87 * v + phase1)
      + .119 * Math.sin(9.8 * u - 2.5 * v + phase2)
      + .19 * v + .042 * Math.sin(11 * u + 4.1 * v - phase3);
  }

  function stream(u, lane) {
    return .5 + lane * .287 * (1 - ramp(.03, .97, u));
  }
  // Visual metaphor only, with no axes or empirical values.
  function pulse(u) {
    const t = u - .57;
    return .5 - .264 * Math.cos(t * 17) * Math.exp(-t * t * 24);
  }

  // Both canvases follow the same growing review, including mid-scroll.
  function reviewPose(p) {
    const zoom = ramp(.073, .274, p);
    const size = mix(words.initialSize, words.size, zoom);
    const scale = size / words.size;
    const width = words.width * scale;
    const x = mix(rect.x + rect.w * .47, words.x + words.width / 2, zoom) - width / 2;
    const y = mix(waveTop + waveHeight * .67, words.y, zoom);
    return { x, y, width, size, scale, zoom };
  }

  function drawPoints(p, pose) {
    const { x, y, w, h } = rect;
    const time = seconds;
    phase1 = .48 * Math.sin(time * .5);
    phase2 = .56 * Math.cos(time * .39);
    phase3 = time * .34;
    const animation = reduced.matches ? 1 : ramp(0, 1.1, time);
    const waveEnd = .28;
    const glideX = .019 * Math.sin(time * .36) + pointer.dx * .018;
    const glideY = pointer.dy * .029;
    const area = Math.min(1.42, Math.max(.68, Math.sqrt(w * h / count / 11)));
    const textDot = area * 1.73;
    const scale = mobile ? 1.36 : 1.7;
    const glow = .86 + .14 * Math.cos(time * 1.44);
    const stagger = 1 - ramp(0, .14, p);
    // Keep the letterforms readable while particles cross them in either direction.
    const light = p < waveEnd ? 1 - .62 * ramp(.10, .185, p) * ramp(.28, .21, p)
      : 1 - .78 * ramp(.375, .445, p) * ramp(.56, .48, p);
    let near = pointer.touch ? 32 ** 2 : 14 ** 2;
    let selected = -1;
    const test = pointer.on && p < .13 && (mobile ? pointer.y < H * .43 : pointer.x > W * .51);

    for (let i = 0; i < count; i++) {
      const j = i * 6, k = i * 2;
      const r = cloud[j + 2], z = cloud[j + 3];
      let px, py, size, alpha, warm = false;
      if (p < waveEnd) {
        const v = cloud[j + 1];
        const u = cloud[j] + glideX * (v + .8);
        const offset = cloud[j + 4];
        const deep = cloud[j + 5];
        const waving = wave(u, v) + glideY * v;
        const yPos = waving + offset * (1 + .18 * Math.sin(time * .45 + 8 * u));
        const xPos = u + .04 * (v * v - .5);
        const mask = ramp(-.213, .095, xPos) * ramp(1.24, 1.07, xPos) *
            ramp(-.27, .15, yPos) * ramp(mobile ? 1.1 : 1.25, .91, yPos);
        const gather = ramp(.062 + .091 * r, waveEnd - .091 * (1 - r), p);
        const arc = gather * (1 - gather) * (z - .5) * .96;
        const shining = deep === 1 && (Math.abs(v) < .016 || z > .994);
        const hot = shining && u > .13 && u < .93 && gather < .5;
        const bright = .35 + .35 * z + .24 * (v + 1) * .5;
        const focal = .78 + .22 * Math.sin(time * 1.19 + 11 * r + 5 * u);
        const show = 1 - stagger * (1 - animation);
        const tx = pose.x + (words.targets[k] - words.x) * pose.scale;
        const ty = pose.y + (words.targets[k + 1] - words.y) * pose.scale;
        px = mix(x + w * xPos, tx, gather) + arc * w * offset;
        py = mix(waveTop + waveHeight * yPos, ty, gather) + arc * h;
        size = mix((shining ? scale * 2 : scale * (.63 + z)) + (z > .998 ? 2 : 0), textDot, gather);
        alpha = mix(mask * deep * bright * (shining ? glow : focal) * (.69 + .31 * show), .92, gather);
        warm = hot;
        if (test && alpha > .24) {
          const distance = (pointer.x - px) ** 2 + (pointer.y - py) ** 2;
          if (distance < near) { near = distance; selected = i; }
        }
      } else {
        const group = ramp(.37 + .09 * r, .51 + .09 * r, p);
        const reveal = ramp(.69 + .09 * z, .85 + .09 * z, p);
        const arc = (group * (1 - group) + reveal * (1 - reveal)) * (r - .5);
        const tx = mix(streams[j], streams[j + 3], reveal);
        const ty = mix(streams[j + 1], streams[j + 4], reveal);
        px = mix(words.targets[k], tx, group) + arc * w * .32;
        py = mix(words.targets[k + 1], ty, group) + arc * h;
        size = mix(textDot, (mobile ? 1.35 : 1.7) * (.6 + z), group);
        alpha = mix(.92, mix(streams[j + 2], Math.abs(streams[j + 5]), reveal), group);
        warm = group > .6 && (reveal < .5 ? i % 3 === 1 : streams[j + 5] < 0);
      }
      pixels[i * 4] = px;
      pixels[i * 4 + 1] = py;
      pixels[i * 4 + 2] = size;
      pixels[i * 4 + 3] = (warm ? -alpha : alpha) * light;
    }
    renderer.draw(count);

    const u = .53 + glideX * .8;
    // Skirt the left edge of the growing text before tracing its underline.
    const a = ramp(.08, .16, p), b = ramp(.38, .61, p), c = ramp(.7, .93, p);
    const start = pose.x - (1 - ramp(.2, .24, p)) * w * .055;
    marker.x = mix(x + w * (u - .02), start, a) + words.underline * .5 * ramp(.226, .32, p);
    marker.y = mix(waveTop + waveHeight * wave(u, 0), pose.y + pose.size * 1.16, ramp(.13, .215, p));
    marker.x = mix(mix(marker.x, x + .904 * w, b), x + .57 * w, c);
    marker.y = mix(mix(marker.y, y + .5 * h, ramp(.5, .61, p)), y + h * pulse(.57), c);
    return selected;
  }

  function label(text, x, y, alpha = 1, color = gray, align = 'left', size = mobile ? 10 : 12) {
    ui.globalAlpha = alpha;
    ui.fillStyle = color;
    ui.font = '500 ' + size + 'px ' + mono;
    ui.textAlign = align;
    ui.fillText(text, x, y);
  }

  function line(x1, y1, x2, y2, opacity, color = gray) {
    ui.beginPath();
    ui.moveTo(x1, y1);
    ui.lineTo(x2, y2);
    ui.globalAlpha = opacity;
    ui.strokeStyle = color;
    ui.stroke();
  }

  // The first sentence disperses. The second becomes the middle stream.
  function drawReview(p, point, pose) {
    const { x, y, width, size, scale, zoom } = pose;
    const over = pointer.on && p < .1 && pointer.x >= x && pointer.x <= x + width &&
      pointer.y > y - size && pointer.y < y + size * 1.25;
    const opacity = over ? 1 : mix(.9, .68, zoom);
    const group = ramp(.426, .565, p);
    ui.save();
    ui.textAlign = 'left';
    ui.font = words.font;
    ui.strokeStyle = '#090a0bcc';
    ui.lineJoin = 'round';
    if (p < .444) {
      ui.save();
      ui.translate(x, y);
      ui.scale(scale, scale);
      ui.fillStyle = ivory;
      ui.globalAlpha = opacity * ramp(.444, .375, p);
      if (zoom < 1) {
        ui.lineWidth = (1 - zoom) * 3 / scale;
        ui.strokeText(example[0], 0, 0);
      }
      ui.fillText(example[0], 0, 0);
      ui.restore();
    }
    const targetY = rect.y + .5 * rect.h + words.phraseSize * .34;
    const s = mix(scale, words.phraseSize / words.size, group);
    ui.translate(mix(x, rect.x, group), mix(y + size, targetY, group));
    ui.scale(s, s);
    const offset = words.quote * group;
    const outline = 1 - zoom + 4 * group * (1 - group);
    if (outline > 0) {
      ui.globalAlpha = opacity;
      ui.lineWidth = 3 * outline / s;
      ui.strokeText(example[1], offset, 0);
    }
    ui.fillStyle = ivory;
    ui.globalAlpha = opacity * (1 - group);
    ui.fillText(example[1], offset, 0);
    if (group > 0) {
      ui.fillStyle = orange;
      ui.globalAlpha = group * ramp(.79, .69, p);
      ui.fillText('“', offset - words.quote, 0);
      ui.fillText(example[1], offset, 0);
    }
    ui.restore();
    return over ? 0 : point;
  }

  function drawLabels(p, point, pose) {
    const { x, y, w, h } = rect;
    const fs = mobile || w < 325 ? 10 : 12;
    const qa = ramp(.18, .28, p) * ramp(.444, .375, p);
    const sa = ramp(.44, .58, p) * ramp(.79, .69, p);
    const ea = ramp(.76, .93, p);
    const header = y + fs;
    ui.clearRect(0, 0, W, H);
    if (p < .17) {
      // Trace the centre of the sheet through the orange locator.
      const thread = ui.createLinearGradient(x, 0, x + w, 0);
      thread.addColorStop(0, 'rgba(255,109,59,0)');
      thread.addColorStop(.54, 'rgba(255,109,59,.78)');
      thread.addColorStop(1, 'rgba(255,109,59,0)');
      ui.beginPath();
      for (let i = 0; i <= 144; i++) {
        const u = i / 144;
        ui.lineTo(x + u * w, waveTop + waveHeight * wave(u + .02, 0));
      }
      ui.globalAlpha = ramp(.17, .065, p);
      ui.strokeStyle = thread;
      ui.stroke();

      // Fainter voices disperse first as the review takes shape.
      for (const v of voices) {
        const fade = ramp(.045 * v.depth, .09 + .07 * v.depth, p);
        if (fade === 1) continue;
        const time = seconds * (.26 + v.depth * .34) + v.phase;
        const drift = (mobile ? 2 : 5) * (.6 + v.depth);
        const cx = mix(v.x, x + w * .5, fade * .15) + drift * Math.sin(time);
        const cy = mix(v.y, y + h * .46, fade * .15) + drift * Math.cos(time * .83);
        const dx = Math.max(0, Math.abs(marker.x - cx) - v.width / 2);
        const dy = Math.max(0, Math.abs(marker.y - cy) - v.height / 2);
        const clear = ramp(3, 27, Math.hypot(dx, dy));
        const over = pointer.on && p < .1 && Math.abs(pointer.x - cx) < v.width / 2 &&
          Math.abs(pointer.y - cy) < v.height / 2 && clear > .4;
        if (over) point = v.index;
        const brightness = .14 + .63 * v.depth + .075 * Math.sin(time * 1.6);
        ui.globalAlpha = (over ? 1 : brightness * clear) * (1 - fade);
        ui.drawImage(v.sprite, cx - v.width / 2, cy - v.height / 2, v.width, v.height);
      }
    }
    if (p < .79) point = drawReview(p, point, pose);
    if (qa > 0) {
      label('EXAMPLE REVIEW', words.x, header, qa, gray, 'left', fs);
      const width = ramp(.226, .32, p) * words.underline;
      const underline = pose.y + pose.size * 1.16;
      line(pose.x, underline, pose.x + width, underline, qa, orange);
    }
    if (sa > 0) {
      label('REVIEW EXCERPTS', x, header, sa, gray, 'left', fs);
      label('NO PLANS TO RETURN', x + w, header, sa, orange, 'right', fs);
      ui.textAlign = 'left';
      phrases.forEach((phrase, index) => {
        const lane = index - 1;
        const tone = lane === 0 ? orange : ivory;
        const row = y + h * stream(0, lane);
        ui.globalAlpha = sa;
        ui.fillStyle = tone;
        if (translations[index]) {
          ui.font = reviewFont(words.phraseSize);
          ui.fillText(phrase, x, row);
          ui.fillStyle = gray;
          ui.font = reviewFont(words.glossSize);
          ui.fillText(translations[index], x, row + words.glossSize * 1.55);
        }
        ui.beginPath();
        for (let i = 0; i <= 70; i++) {
          const t = i / 70;
          ui.lineTo(x + w * (.49 + t * .414), y + h * stream(t, lane));
        }
        ui.strokeStyle = tone;
        ui.globalAlpha = sa * .62;
        ui.stroke();
      });
      ui.beginPath();
      ui.arc(x + w * .904, y + h * .5, w * .056, 0, tau);
      ui.strokeStyle = orange;
      ui.globalAlpha = sa * .6;
      ui.stroke();
    }
    if (ea > 0) {
      label('SIGNAL', x, header, ea, gray, 'left', fs);
      label('RETURN INTENT', x + w, header, ea, orange, 'right', fs);
      ui.beginPath();
      for (let i = 0; i <= 180; i++) {
        const t = i / 180;
        ui.lineTo(x + t * w, y + h * pulse(t));
      }
      ui.save();
      ui.lineWidth = mobile ? 1.6 : 2;
      ui.strokeStyle = orange;
      ui.shadowColor = orange;
      ui.shadowBlur = 12;
      ui.globalAlpha = ea;
      ui.stroke();
      ui.restore();
    }
    const breath = 1 + .16 * Math.cos(2.61 * seconds);
    const radius = mix(mobile ? 4 : 5, mobile ? 2.9 : 3.8, ramp(.1, .27, p));
    const halo = mix(mobile ? 27 : 43, 17, ramp(.1, .25, p));
    const light = ui.createRadialGradient(marker.x, marker.y, 0, marker.x, marker.y, halo * breath);
    light.addColorStop(0, 'rgba(255,98,48,.54)');
    light.addColorStop(.25, 'rgba(255,89,30,.16)');
    light.addColorStop(1, 'rgba(255,94,29,0)');
    ui.globalAlpha = 1;
    ui.fillStyle = light;
    ui.fillRect(marker.x - 2 * halo, marker.y - 2 * halo, halo * 4, halo * 4);
    ui.beginPath();
    ui.arc(marker.x, marker.y, radius, 0, tau);
    ui.fillStyle = orange;
    ui.fill();
    ui.globalAlpha = .56 * ramp(.3, .13, p);
    ui.beginPath();
    ui.arc(marker.x, marker.y, radius * 3.4 * breath, 0, tau);
    ui.strokeStyle = orange;
    ui.stroke();
    return point;
  }

  let lastTip = '', tipW = 0, tipH = 0, tipPoint = -1, tipX = 0, tipY = 0;
  function tooltip(point) {
    if (!tip) return;
    const hold = pointer.on && current < .13 && tipPoint !== -1 &&
        Math.hypot(pointer.x - tipX, pointer.y - tipY) < 12;
    // Keep the example legible as individual points drift under a stationary pointer.
    if (!hold) {
      tipPoint = point;
      tipX = pointer.x;
      tipY = pointer.y;
    } else point = tipPoint;
    if (point < 0) {
      if (lastTip) tip.classList.remove('on');
      lastTip = '';
      return;
    }
    const close = Math.hypot(tipX - marker.x, tipY - marker.y) < 27;
    const snippet = hold ? lastTip : reviews[close ? 0 : point % reviews.length];
    const x = close ? marker.x : tipX;
    const y = close ? marker.y : tipY;
    if (snippet !== lastTip) {
      lastTip = snippet;
      tip.querySelector('.tip-film').textContent = 'Example review';
      tip.querySelector('.tip-text').textContent = snippet;
      tip.classList.add('on');
      tipW = tip.offsetWidth;
      tipH = tip.offsetHeight;
    }
    const left = Math.max(12, x + 20 + tipW > W - 12 ? x - 20 - tipW : x + 20);
    const top = mobile
      ? Math.max(64, y < H * .26 ? y + 16 : y - tipH - 16)
      : Math.max(68, Math.min(H - tipH - 40, y - .5 * tipH));
    tip.style.transform = 'translate3d(' + left + 'px,' + top + 'px,0)';
    ui.globalAlpha = 1;
    ui.strokeStyle = ivory;
    ui.beginPath();
    ui.arc(x, y, 7, 0, tau);
    ui.stroke();
  }

  function drawCopy(p) {
    const index = p < .16 ? 0 : p < .473 ? 1 : p < .772 ? 2 : 3;
    if (index !== active) {
      const last = active;
      active = index;
      acts.forEach((el, k) => {
        const chosen = index === k;
        el.style.visibility = chosen ? 'visible' : 'hidden';
        el.style.opacity = chosen ? '1' : '0';
        el.inert = !chosen;
        steps[k].classList.toggle('on', chosen);
        const button = steps[k].querySelector('button');
        if (chosen) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
      });
      // A time-based entrance always finishes, even if the reader pauses exactly at a cut.
      if (last >= 0 && !reduced.matches && acts[index].animate) {
        const offset = (last < index ? 1 : -1) * (mobile ? 12 : 23);
        acts[index].animate([
          { opacity: .52, transform: 'translateY(' + offset + 'px)' },
          { opacity: 1, transform: 'translateY(0)' }
        ], { duration: 375, easing: 'cubic-bezier(.21,.71,.24,1)' });
      }
      if (hint) {
        const tap = matchMedia('(pointer: coarse)').matches;
        hint.textContent = [
          tap ? 'Tap a point to read a review' : 'Hover a point to read a review',
          'A closer look at one review',
          'Three ways to say “I won’t be back”',
          'From words to behavior',
        ][index];
      }
    }
    if (progress) progress.style.transform = 'scaleX(' + clamp(p / stops[3]) + ')';
  }

  function render(now) {
    frame = 0;
    const dt = lastTime > 0 ? Math.min(now - lastTime, 80) : 16;
    lastTime = now;
    if (reduced.matches) {
      seconds = 0;
      current = destination;
      pointer.dx = pointer.dy = 0;
    } else {
      seconds += dt * .001;
      current = mix(current, destination, 1 - Math.exp(-dt / 76));
      if (Math.abs(current - destination) < .0001) current = destination;
      const follow = pointer.on && !pointer.touch;
      const damp = 1 - Math.exp(-dt / 160);
      pointer.dx = mix(pointer.dx, follow ? (pointer.x / W - .5) * 2 : 0, damp);
      pointer.dy = mix(pointer.dy, follow ? (pointer.y / H - .5) * 2 : 0, damp);
    }
    const pose = reviewPose(current);
    const point = drawPoints(current, pose);
    tooltip(drawLabels(current, point, pose));
    drawCopy(current);
    if (!reduced.matches && (current !== destination || current < .28)) kick();
    else lastTime = 0;
  }
  function kick() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(render);
  }
  function progressNow() {
    return span ? clamp((scrollY - top) / span) : stops[Math.max(0, active)];
  }
  function resize(force = false) {
    if (force || W !== stage.clientWidth || H !== stage.clientHeight || compact.matches !== mobile) {
      layout();
      active = -1;
    }
    top = hero.getBoundingClientRect().top + scrollY;
    span = reduced.matches ? 0 : Math.max(0, hero.offsetHeight - stage.offsetHeight);
    destination = current = progressNow();
    pointer.on = false;
    kick();
  }
  function choose(i) {
    pointer.on = false;
    if (span) {
      window.scrollTo({ top: top + span * stops[i], behavior: 'smooth' });
    } else {
      destination = stops[i];
      kick();
    }
  }
  steps.forEach((li, i) => {
    const button = li.querySelector('button');
    button.addEventListener('click', () => choose(i));
    button.addEventListener('keydown', event => {
      const next = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: steps.length - 1 }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const k = (next + steps.length) % steps.length;
      steps[k].querySelector('button').focus({ preventScroll: true });
      choose(k);
    });
  });

  function dismiss() {
    pointer.on = false;
    kick();
  }
  function explore(event, touch) {
    if (event.target.closest('a,button')) return dismiss();
    const bounds = stage.getBoundingClientRect();
    pointer.on = true;
    pointer.touch = touch;
    pointer.x = event.clientX - bounds.left;
    pointer.y = event.clientY - bounds.top;
    kick();
  }
  stage.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') explore(e, false);
  });
  stage.addEventListener('pointerleave', () => { if (!pointer.touch) dismiss(); });
  stage.addEventListener('click', e => {
    if (e.pointerType !== 'mouse') explore(e, true);
  });
  window.addEventListener('keydown', e => { if (e.key === 'Escape') dismiss(); });
  window.addEventListener('scroll', () => {
    if (span) destination = progressNow();
    dismiss();
  }, { passive: true });
  window.addEventListener('resize', () => resize());
  reduced.addEventListener('change', () => resize(true));
  document.addEventListener('visibilitychange', kick);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) {
        current = destination;
        kick();
      }
    });
    observer.observe(stage);
  }
  renderer = webGLRenderer(canvas) || fallback();
  canvas.addEventListener('webglcontextlost', () => {
    renderer = fallback();
    resize(true);
  }, { once: true });
  resize();
  if (document.fonts) {
    document.fonts.load('500 12px ' + mono)
      .then(() => resize(true), () => resize(true));
  }
})();
