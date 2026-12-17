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
  const select = document.getElementById('review-film');
  for (const [film, counts] of Object.entries(byFilm)) {
    select.add(new Option(film, film));
    counts.forEach((n, i) => all[i] += n);
  }

  const bars = all.map((_, i) => {
    const el = document.createElement('li');
    el.style.setProperty('--i', i);
    el.innerHTML = '<span></span><i></i><b>' + (i + 1) + '</b>';
    document.getElementById('score-bars').append(el);
    return el;
  });
  function updateChart() {
    const counts = byFilm[select.value] || all;
    const total = counts.reduce((a, b) => a + b);
    const peak = Math.max(...counts);
    const mean = counts.reduce((sum, n, i) => sum + (i + 1) * n, 0) / total;
    bars.forEach((bar, i) => {
      const count = counts[i];
      bar.style.setProperty('--height', count * 100 / peak + '%');
      bar.classList.toggle('peak', count === peak);
      bar.firstChild.textContent = count;
      bar.setAttribute('aria-label', 'Score ' + (i + 1) + ', ' + count + (count === 1 ? ' review' : ' reviews'));
    });
    document.getElementById('review-summary').textContent =
      total.toLocaleString('en-US') + ' reviews · Mean score ' + mean.toFixed(2) + ' / 10';
  }
  select.addEventListener('change', updateChart);
  updateChart();

  const periods = document.querySelectorAll('.time-buttons button');
  const descriptions = document.querySelectorAll('.policy figcaption p');
  const years = document.querySelectorAll('.years span');
  periods.forEach((button, index) => button.addEventListener('click', () => {
    years.forEach(year => {
      const period = Math.sign(Number(year.textContent) - 2018) + 1;
      year.classList.toggle('active', period === index);
    });
    periods.forEach((item, i) => {
      item.setAttribute('aria-pressed', i === index);
      descriptions[i].hidden = i !== index;
    });
  }));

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
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const stacked = matchMedia('(max-width: 760px)');
  const clamp = v => Math.min(1, Math.max(0, v));
  function phase(from, to, position) {
    const t = clamp((position - from) / (to - from));
    return t * t * (3 - 2 * t);
  }
  const chapters = [...document.querySelectorAll('.sequence')].map(track => {
    const scene = track.querySelector('.scene');
    const copy = track.querySelector('.study-copy');
    const button = track.querySelector('.scene-next');
    const chart = track.nextElementSibling.querySelector('.chart, .years');
    const chapter = { track, scene, copy, button, chart };
    button.addEventListener('click', () => {
      const top = track.getBoundingClientRect().top + scrollY - header.offsetHeight + 1;
      window.scrollTo({ top: top + chapter.distance * .96, behavior: 'smooth' });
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
      chapter.grow = null;
      copy.inert = false;
      chapter.button.inert = false;
      if (!chapter.distance) {
        scene.removeAttribute('style');
        chapter.chart.style.removeProperty('--grow');
      }
    }
    paintStudies();
  }

  let studyFrame = 0;
  function paintStudies() {
    studyFrame = 0;
    const start = header.offsetHeight - 1;
    for (const chapter of chapters) {
      const { track, scene, copy, button, distance, chart } = chapter;
      if (!distance) continue;
      const position = start - track.getBoundingClientRect().top;
      const p = clamp(position / distance);
      // Drift the image as it enters; at the pin it fills the entire viewport.
      const enter = phase(-scene.offsetHeight, 0, position);
      const grow = phase(innerHeight * .94, innerHeight * .63, chart.getBoundingClientRect().top);
      if (chapter.grow !== grow) {
        chart.style.setProperty('--grow', grow.toFixed(4));
        chapter.grow = grow;
      }
      if (chapter.last === p && chapter.enter === enter) continue;
      chapter.last = p;
      chapter.enter = enter;
      const exit = phase(.05, .34, p);
      const fold = phase(.17, .79, p);
      const values = {
        progress: p, exit, fold,
        title: (1 - exit) * phase(0, .71, enter),
        zoom: 1 + .22 * (1 - enter) + .18 * exit - .17 * fold,
        glow: .25 + .75 * Math.sin(p * Math.PI),
        stat: phase(.22, .43, p),
        copy: phase(.56, .8, p),
        detail: phase(.66, .9, p)
      };
      for (const [key, value] of Object.entries(values)) {
        scene.style.setProperty('--' + key, value.toFixed(4));
      }
      button.inert = p > .25;
      copy.inert = p < .75;
    }
  }
  addEventListener('scroll', () => {
    if (!studyFrame) studyFrame = requestAnimationFrame(paintStudies);
  }, { passive: true });
  addEventListener('resize', layoutStudies);
  reduce.addEventListener('change', layoutStudies);
  document.querySelectorAll('.topics details').forEach(item => item.addEventListener('toggle', paintStudies));
  layoutStudies();
  document.fonts.ready.then(layoutStudies);

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('seen');
          reveal.unobserve(entry.target);
        }
      }
    }, { rootMargin: '0px 0px -4%' });
    document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));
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
