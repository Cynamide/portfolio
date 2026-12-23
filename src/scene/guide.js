// Guided scrolling: one swipe, wheel turn or key press glides to the next section and rests where its text
// and picture are both in view. Touch, the scrollbar and links keep the browser's own scrolling.

/** Resting places of the page, in scroll pixels. Copy taller than the screen gets several. */
export const restingPlaces = (boxes, H, max, tall) => {
  const all = [0];
  boxes.slice(1).forEach(({ top, height, picture }) => {
    // Matches the scene: a picture gathers when its copy is centred, or sits just above it on narrow screens.
    const above = tall && picture;
    const pad = H * .05, room = above ? H * .58 - pad : H - pad * 2;
    if (height <= room * 1.06) { all.push(above ? top - H * .42 : top + height / 2 - H / 2); return; }
    const from = above ? top - H * .42 : top - pad, to = top + height + pad - H, steps = Math.max(1, Math.ceil((to - from) / (H * .75)));
    for (let i = 0; i <= steps; i++) all.push(from + (to - from) * i / steps);
  });
  if (boxes.length > 1) all.push(max);
  // The page's end wins over a place just short of it.
  return all.map(y => Math.round(Math.min(max, Math.max(0, y)))).filter((y, i, list) => i === list.length - 1 || (list[i + 1] - y > H * .1 && max - y > H * .1) || y === 0);
};

/** Tells a new swipe from the long tail of momentum a trackpad sends after the last one. */
export const createSwipeReader = () => {
  let last = -1e9, dir = 0, sum = 0, fired = false, level = 0, peak = 0, low = Infinity;
  const begin = s => { dir = s; sum = 0; fired = false; level = 0; peak = 0; low = Infinity; };
  return {
    /** Returns -1 or 1 once at the start of each swipe, otherwise 0. */
    read(delta, time) {
      const size = Math.abs(delta), s = Math.sign(delta), quiet = time - last > 160; last = time;
      if (!s) return 0;
      if (quiet || (s !== dir && size > 3)) begin(s);
      if (s !== dir) return 0;
      level = peak ? level + (size - level) * .4 : size; peak = Math.max(peak, level);
      if (level < peak * .5) low = Math.min(low, level);
      if (fired && level > low * 1.8 + 8) { begin(s); level = peak = size; }
      sum += size;
      if (fired || sum < 4) return 0;
      fired = true; return s;
    },
    /** True while the fingers or wheel are still driving, rather than momentum fading out. */
    get driving() { return low === Infinity && level > peak * .6; },
  };
};

const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };

export const guideScroll = () => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), swipe = createSwipeReader();
  let raf = 0, move = null, rested = 0, held = 0;
  const stop = () => { cancelAnimationFrame(raf); move = null; rested = performance.now(); held = 0; };
  const places = () => {
    const H = window.innerHeight, boxes = [...document.querySelectorAll('[data-chapter]')].map(c => { const r = (c.querySelector('[data-copy]') || c).getBoundingClientRect(); return { top: r.top + window.scrollY, height: r.height, picture: !!c.dataset.scene }; });
    return restingPlaces(boxes, H, document.documentElement.scrollHeight - H, window.innerWidth < H * .85);
  };
  const step = now => {
    if (!move) return;
    if (Math.abs(window.scrollY - move.at) > 3) return stop(); // something else moved the page, so let go
    if (!move.start) move.start = now;
    const { from, to, push, time } = move, u = Math.min(1, (now - move.start) / time), w = 1 - u;
    // Hermite curve: sets off at the given pace, always arrives gently.
    const y = from * (1 + 2 * u) * w * w + push * u * w * w + to * u * u * (3 - 2 * u);
    move.pace = (6 * u * w * (to - from) + push * w * (1 - 3 * u)) / time;
    window.scrollTo({ top: y, behavior: 'instant' }); move.at = window.scrollY;
    if (u < 1) raf = requestAnimationFrame(step); else stop();
  };
  const go = dir => {
    const H = window.innerHeight, y = window.scrollY, now = performance.now(), along = move && Math.sign(move.to - move.from) === dir;
    if (along && now - move.begun < 350) return;
    const base = along ? move.to : y, gap = H * .06, list = places();
    const to = dir > 0 ? list.find(p => p > base + gap) : list.filter(p => p < base - gap).pop();
    if (to === undefined) return;
    const way = to - y, time = Math.min(1700, Math.max(950, 900 + 280 * Math.abs(way) / H)), limit = 2.5 * Math.abs(way);
    const push = move ? Math.max(-limit, Math.min(limit, move.pace * time)) : way * .8;
    cancelAnimationFrame(raf); held = 0;
    move = { from: y, at: y, to, push, time, begun: now, start: 0, pace: move ? move.pace : 0 };
    raf = requestAnimationFrame(step);
  };
  const wheel = e => {
    if (still.matches || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1), dir = swipe.read(delta, e.timeStamp);
    if (dir) go(dir);
    // Fingers that never leave the trackpad move on after a short rest at each section.
    else if (!move && swipe.driving && performance.now() - rested > 300 && Math.abs(held += delta) > window.innerHeight * .35) go(Math.sign(held));
  };
  const key = e => {
    if (still.matches || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const on = e.target instanceof Element ? e.target : document.body;
    if (on.closest('input, textarea, select, [contenteditable]')) return;
    const dir = e.key === ' ' ? (on.closest('a, button, summary') ? 0 : e.shiftKey ? -1 : 1) : e.shiftKey ? 0 : KEYS[e.key];
    if (!dir) { if (e.key === 'Home' || e.key === 'End' || e.key === 'Tab') stop(); return; }
    e.preventDefault();
    if (!(e.repeat && move)) go(dir);
  };
  window.addEventListener('wheel', wheel, { passive: false }); window.addEventListener('keydown', key);
  window.addEventListener('pointerdown', stop); window.addEventListener('resize', stop);
  return () => { stop(); window.removeEventListener('wheel', wheel); window.removeEventListener('keydown', key); window.removeEventListener('pointerdown', stop); window.removeEventListener('resize', stop); };
};
