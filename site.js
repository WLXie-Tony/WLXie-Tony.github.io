(() => {
  // Counts from the replication workbook movie_reviews_analysis_0_1200.xlsx,
  // grouped by Title (B) and sentiment_score (AF), in score order from 1 to 10.
  const byFilm = {
    "Avengers: Age of Ultron": [0, 5, 7, 14, 6, 12, 4, 16, 31, 5],
    "Cinderella": [2, 7, 1, 2, 2, 7, 15, 30, 25, 9],
    "Fast & Furious 7": [0, 4, 6, 6, 12, 8, 10, 15, 33, 6],
    "Fifty Shades of Grey": [34, 33, 6, 0, 2, 9, 12, 1, 3, 0],
    "Inside Out": [3, 8, 5, 6, 5, 3, 2, 9, 50, 9],
    "Jurassic World": [0, 10, 8, 14, 14, 18, 4, 5, 20, 5],
    "Minions": [2, 4, 7, 11, 11, 11, 19, 22, 12, 1],
    "Mission: Impossible - Rogue Nation": [0, 7, 7, 10, 3, 8, 9, 9, 40, 7],
    "Spectre": [0, 4, 11, 2, 7, 19, 17, 20, 16, 4],
    "Star Wars: Episode VII - The Force Awakens": [3, 9, 24, 9, 0, 1, 2, 10, 24, 18],
    "The Hunger Games: Mockingjay - Part 2": [0, 16, 9, 12, 7, 17, 17, 6, 14, 2],
    "The Martian": [0, 8, 5, 6, 7, 9, 5, 8, 42, 10],
    "The Revenant": [0, 0, 0, 0, 0, 0, 0, 2, 0, 0],
  };
  const all = Array(10).fill(0);
  const sum = counts => counts.reduce((a, b) => a + b, 0);
  const select = document.getElementById('review-film');
  const distribution = document.getElementById('score-bars');
  const readout = document.getElementById('score-detail');
  const note = document.getElementById('sample-note');
  const dots = document.getElementById('score-dots');
  const plot = dots.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  for (const [film, counts] of Object.entries(byFilm)) {
    select.add(new Option(film + ' · ' + sum(counts) + ' reviews', film));
    counts.forEach((n, i) => all[i] += n);
  }

  // Fixed 0–100% scale. Dots are a texture for the shares, not individual reviews.
  let counts = all, total = sum(all), peak = 0;
  let points = [], chartFrame = 0;
  function arrangeDots(animate) {
    if (!plot) return;
    const w = dots.clientWidth, h = dots.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    dots.width = Math.round(w * ratio);
    dots.height = Math.round(h * ratio);
    plot.setTransform(ratio, 0, 0, ratio, 0, 0);
    const step = w < 450 ? 4 : 5;
    const cols = Math.max(2, Math.round(w * .07 / step));
    const size = cols * Math.round(h / step);
    const old = points;
    points = [];
    let cumulative = 0;
    counts.forEach((n, i) => {
      cumulative += n;
      const start = points.length;
      const end = Math.round(size * cumulative / total);
      for (let j = start; j < end; j++) {
        const x = w * (i + .5) / 10 + ((j - start) % cols - (cols - 1) / 2) * step;
        const row = Math.floor((j - start) / cols);
        const rows = Math.ceil((end - start) / cols);
        const y = h - (row + .5) * (h * n / total / rows);
        points.push({ x, y, fromX: old[j]?.x ?? x, fromY: old[j]?.y ?? h, accent: i === peak });
      }
    });
    const startTime = performance.now();
    cancelAnimationFrame(chartFrame);
    function render(now) {
      plot.clearRect(0, 0, w, h);
      const t = animate && !reduce.matches ? Math.min(1, Math.max(0, (now - startTime) / 620)) : 1;
      points.forEach((point, i) => {
        const a = Math.min(1, Math.max(0, t * 1.25 - (i % 13) / 48));
        const ease = a * a * (3 - 2 * a);
        const x = point.fromX + (point.x - point.fromX) * ease;
        const lift = Math.min(h * .4, Math.abs(point.x - point.fromX) * .3);
        const y = point.fromY + (point.y - point.fromY) * ease - Math.sin(ease * Math.PI) * lift;
        plot.fillStyle = point.accent ? '#ff693b' : '#e1ded6';
        plot.beginPath();
        plot.arc(x, y, step * .3, 0, 2 * Math.PI);
        plot.fill();
      });
      if (t < 1) chartFrame = requestAnimationFrame(render);
    }
    render(startTime);
  }
  function describeScore(i) {
    const n = counts[i];
    const share = +(n * 100 / total).toFixed(1);
    return 'Score ' + (i + 1) + ' · ' + n + (n === 1 ? ' review' : ' reviews') + ' · ' + share + '%';
  }
  function inspectScore(i) {
    readout.textContent = describeScore(i);
    bars.forEach((bar, index) => bar.classList.toggle('inspected', i === index));
  }
  const bars = all.map((_, i) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.innerHTML = '<span></span><b>' + (i + 1) + '</b>';
    btn.addEventListener('pointerenter', () => inspectScore(i));
    btn.addEventListener('focus', () => {
      bars.forEach((bar, index) => bar.tabIndex = index === i ? 0 : -1);
      inspectScore(i);
    });
    btn.addEventListener('click', () => inspectScore(i));
    btn.addEventListener('keydown', event => {
      const step = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: 9 }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      bars[(10 + step) % 10].focus({ preventScroll: true });
    });
    li.append(btn);
    distribution.append(li);
    return btn;
  });
  distribution.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    const focused = bars.indexOf(document.activeElement);
    inspectScore(focused === -1 ? peak : focused);
  });
  function updateChart() {
    counts = byFilm[select.value] || all;
    total = sum(counts);
    peak = counts.indexOf(Math.max(...counts));
    const mean = counts.reduce((s, n, i) => s + (i + 1) * n, 0) / total;
    bars.forEach((bar, i) => {
      bar.style.setProperty('--height', counts[i] * 100 / total + '%');
      bar.classList.toggle('peak', i === peak);
      bar.firstChild.textContent = counts[i];
      bar.tabIndex = i === peak ? 0 : -1;
      bar.setAttribute('aria-label', describeScore(i));
    });
    inspectScore(peak);
    note.hidden = total !== 2;
    const summary = document.getElementById('review-summary');
    summary.textContent = total.toLocaleString('en-US') + ' reviews · Mean score ' + mean.toFixed(2) + ' / 10';
    if (note.hidden) summary.removeAttribute('aria-describedby');
    else summary.setAttribute('aria-describedby', note.id);
    arrangeDots(true);
  }
  select.addEventListener('change', updateChart);
  addEventListener('resize', () => arrangeDots(false));
  updateChart();

  const toggle = document.querySelector('.nav-toggle');
  const header = document.querySelector('.site-header');
  function menu(open) {
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    header.classList.toggle('menu-open', open);
  }
  toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => {
    if (!header.contains(e.target) || e.target.closest('a')) menu(false);
  });
  header.addEventListener('focusout', e => {
    if (!header.contains(e.relatedTarget)) menu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) {
      menu(false);
      toggle.focus();
    }
  });

  const links = [...document.querySelectorAll('.site-nav a[href^="#"]')];
  const sections = links.map(link => document.querySelector(link.hash));
  let current;
  function highlight() {
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const next = atEnd ? sections.length - 1 :
      sections.findLastIndex(section => section.getBoundingClientRect().top < innerHeight * .33);
    if (current === next) return;
    current = next;
    links.forEach((link, i) => {
      if (i === next) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll', highlight, { passive: true });
  addEventListener('resize', highlight);
  highlight();

  // Each study uses native scrolling. A short screen gets the complete, unpinned spread.
  const stacked = matchMedia('(max-width: 760px)');
  const questionBlock = document.getElementById('interests');
  const heroRule = document.querySelector('.hero-progress-line');
  const story = document.querySelector('.policy-path');
  const clamp = v => Math.min(1, Math.max(0, v));
  const count = document.getElementById('review-count');
  const fullCount = Number(count.textContent.replaceAll(',', ''));
  const formatCount = new Intl.NumberFormat('en-US');
  let counted = false;
  function revealCount() {
    counted = true;
    const start = performance.now();
    function tick(now) {
      const t = reduce.matches ? 1 : clamp((now - start) / 1080);
      count.textContent = formatCount.format(Math.round(fullCount * (1 - (1 - t) ** 4)));
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  function phase(from, to, position) {
    const t = clamp((position - from) / (to - from));
    return t * t * (3 - 2 * t);
  }
  const chapters = [...document.querySelectorAll('.sequence')].map(track => {
    const scene = track.querySelector('.scene');
    const copy = track.querySelector('.study-copy');
    const button = track.querySelector('.scene-next');
    const chapter = { track, scene, copy, button };
    const topOfTrack = () => track.getBoundingClientRect().top + scrollY - header.offsetHeight + 1;
    button.addEventListener('click', event => {
      if (event.detail === 0) copy.querySelector('a').focus({ preventScroll: true });
      else window.scrollTo({ top: topOfTrack() + chapter.distance * .96, behavior: 'smooth' });
    });
    // Expose both links in the normal tab order, even while the cover is showing.
    scene.addEventListener('focusin', event => {
      if (!chapter.distance || !event.target.matches(':focus-visible')) return;
      const reading = copy.contains(event.target);
      if (reading && track.classList.contains('reading') && Math.abs(scene.getBoundingClientRect().top - header.offsetHeight) < 2) return;
      window.scrollTo({ top: topOfTrack() + (reading ? chapter.distance * .86 : 0), behavior: 'instant' });
      paintStudies();
    });
    return chapter;
  });

  function layoutStudies() {
    for (const chapter of chapters) {
      const { track, scene, copy } = chapter;
      track.classList.toggle('scrub', !reduce.matches);
      if (copy.offsetHeight > scene.offsetHeight * (stacked.matches ? .57 : .9)) {
        track.classList.remove('scrub');
      }
      chapter.distance = track.offsetHeight - scene.offsetHeight;
      chapter.last = null;
      if (!chapter.distance) {
        scene.removeAttribute('style');
        track.classList.remove('reading');
        chapter.button.tabIndex = 0;
      }
    }
    paintStudies();
  }

  let studyFrame = 0;
  function paintStudies() {
    studyFrame = 0;
    const start = header.offsetHeight - 1;
    // Let the hero's progress line recede as the questions enter.
    const entry = questionBlock.getBoundingClientRect().top;
    heroRule.style.opacity = reduce.matches ? 1 : phase(.53, 1, entry / innerHeight);
    const pathBounds = story.getBoundingClientRect();
    const journey = phase(innerHeight * .74, innerHeight * .62 - pathBounds.height, pathBounds.top);
    story.style.setProperty('--journey', reduce.matches ? 1 : journey.toFixed(3));
    for (const chapter of chapters) {
      const { track, scene, button, distance } = chapter;
      if (!distance) continue;
      const position = start - track.getBoundingClientRect().top;
      const p = clamp(position / distance);
      // Scrub the camera only. A threshold starts the entire text transition,
      // so stopping the scroll can never strand a dark heading or a hidden link.
      const reading = p >= (track.classList.contains('reading') ? .29 : .36);
      if (!counted && chapter === chapters[0] && reading) {
        if (p < .79) revealCount();
        else counted = true;
      }
      // Drift the image as it enters; at the pin it fills the entire viewport.
      const enter = phase(-scene.offsetHeight, 0, position);
      if (chapter.last === p && chapter.enter === enter) continue;
      chapter.last = p;
      chapter.enter = enter;
      track.classList.toggle('reading', reading);
      button.tabIndex = reading ? -1 : 0;
      const zoom = 1 + .16 * (1 - enter) + .12 * Math.sin(Math.PI * p);
      scene.style.setProperty('--progress', p.toFixed(4));
      scene.style.setProperty('--zoom', zoom.toFixed(4));
      scene.style.setProperty('--glow', (.3 + .6 * Math.sin(Math.PI * p)).toFixed(4));
    }
  }
  addEventListener('scroll', () => {
    if (!studyFrame) studyFrame = requestAnimationFrame(paintStudies);
  }, { passive: true });
  addEventListener('resize', layoutStudies);
  reduce.addEventListener('change', layoutStudies);
  if ('ResizeObserver' in window) {
    new ResizeObserver(paintStudies).observe(document.querySelector('.topics'));
  }
  layoutStudies();
  document.fonts.ready.then(layoutStudies);

  // Each tab remembers its selected row. Two employers share the same map region.
  const background = document.querySelector('.background-switcher');
  const tabList = background.querySelector('[role=tablist]');
  const tabs = [...tabList.querySelectorAll('[role=tab]')];
  const panelFor = tab => document.getElementById(tab.getAttribute('aria-controls'));
  let activeTab = tabList.querySelector('[aria-selected=true]');

  function alignUnderline() {
    tabList.style.setProperty('--tab-left', activeTab.offsetLeft + 'px');
    tabList.style.setProperty('--tab-width', activeTab.offsetWidth + 'px');
  }
  function showLocation(row) {
    const panel = panelFor(activeTab);
    for (const button of panel.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', button === row);
    }
    background.dataset.view = activeTab.value;
    background.dataset.city = row.dataset.city;
    background.dispatchEvent(new CustomEvent('locationchange'));
  }
  function showTab(tab) {
    if (tab === activeTab) return;
    activeTab = tab;
    for (const other of tabs) {
      other.tabIndex = other === tab ? 0 : -1;
      other.setAttribute('aria-selected', other === tab);
      panelFor(other).hidden = other !== tab;
    }
    alignUnderline();
    showLocation(panelFor(tab).querySelector('[aria-pressed=true]'));
  }
  for (const tab of tabs) {
    tab.addEventListener('click', () => showTab(tab));
    for (const row of panelFor(tab).querySelectorAll('button')) {
      row.addEventListener('click', () => showLocation(row));
    }
  }
  tabList.addEventListener('keydown', event => {
    const index = tabs.indexOf(activeTab);
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (index + tabs.length - 1) % tabs.length; break;
      case 'ArrowRight': next = (index + 1) % tabs.length; break;
      case 'Home': next = 0; break;
      case 'End': next = tabs.length - 1; break;
      default: return;
    }
    event.preventDefault();
    showTab(tabs[next]);
    activeTab.focus({ preventScroll: true });
  });
  background.addEventListener('locationselect', event => {
    if (event.detail.city === background.dataset.city) return;
    const rows = panelFor(activeTab).querySelectorAll('button');
    const match = [...rows].find(row => row.dataset.city === event.detail.city);
    if (match) showLocation(match);
  });
  alignUnderline();
  document.fonts.ready.then(alignUnderline);
  addEventListener('resize', alignUnderline);

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('seen');
          reveal.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -4%' });
    document.querySelectorAll('.reveal, .chart').forEach(el => reveal.observe(el));
    document.documentElement.classList.add('js');
  }

  const clipboard = {
    email: document.querySelector('.email').textContent,
    reels: `@article{TianXieZhang2026Reels,
  author = {Tian, Haowen and Xie, Wenlan Tony and Zhang, Yanlei},
  title = {Reading Between the Reels: An {AI}-Driven Approach to Analysing Movie Review Sentiment and Market Returns},
  journal = {International Journal of Finance \\& Economics},
  year = {2026},
  volume = {31},
  number = {3},
  pages = {3948--3980},
  doi = {10.1002/ijfe.70129}
}`,
    green: `@article{TianEtAl2026Green,
  author = {Tian, Haowen and Xie, Wenlan and Zhang, Yanlei and Zhao, Meng},
  title = {Integrating Monetary and Environmental Goals: Exploring the Impact of Green Monetary Policy on Corporate Environmental Disclosure},
  journal = {Accounting Forum},
  year = {2026},
  pages = {1--30},
  doi = {10.1080/01559982.2026.2707445}
}`
  };
  const status = document.getElementById('copy-status');
  let timer;
  document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const key = button.dataset.copy;
    try {
      await navigator.clipboard.writeText(clipboard[key]);
      status.textContent = key === 'email' ? 'Email copied' : 'BibTeX copied';
      clearTimeout(timer);
      timer = setTimeout(() => status.textContent = '', 2200);
    } catch {
      const dialog = document.getElementById('manual-copy');
      const field = dialog.querySelector('textarea');
      field.value = clipboard[key];
      dialog.showModal();
      field.select();
    }
  }));
})();
