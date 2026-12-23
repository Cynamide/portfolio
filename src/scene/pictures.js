// What the grains form: flat contour-map drawings from scripts/scene-pictures/render.mjs. Each has a -night twin with the
// same outline, so a grain can carry one colour per theme. Once gathered, the grains give way to the sharp drawing itself.
const S = 500;
const load = src => new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = reject; i.src = src; });

// WGAN-GP: the front print shows the newest face. These numbers match card() in the drawing script.
const FACE = { x: 0, y: -.20, turn: -.05, half: .405, up: .085, zoom: 1.02 * 1.17 };
let newest = null;
const addFace = async (g, size, night) => {
  const face = newest || await load('/scene/face.png'), k = size / 2 / FACE.zoom;
  g.save(); g.translate(size / 2 + FACE.x * k, size / 2 - FACE.y * k); g.rotate(-FACE.turn); g.translate(0, -FACE.up * k); g.scale(FACE.half * k, FACE.half * k);
  g.imageSmoothingQuality = 'high'; g.drawImage(face, -1, -1, 2, 2);
  if (night) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ccc7e6'; g.fillRect(-1, -1, 2, 2); }
  g.restore();
};
const drawing = async (name, night) => {
  const i = await load(`/scene/${name}${night ? '-night' : ''}.webp`), c = document.createElement('canvas'); c.width = c.height = i.width;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); if (name === 'prints') await addFace(g, c.width, night); return c;
};
// Hands the main thread back between steps so preparing a picture never drops a frame.
export const pause = () => new Promise(resolve => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); resolve(); }; c.port2.postMessage(0); });

/** Loads a picture for both themes and samples it into n points of x, y, then r, g, b by day and by night. Sorting by position keeps neighbouring grains together in flight. */
export async function samplePicture(name, n, face) {
  if (face) newest = face;
  const art = await Promise.all([drawing(name, false), drawing(name, true)]);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
  const pixels = i => { g.clearRect(0, 0, S, S); g.drawImage(art[i], 0, 0, S, S); return g.getImageData(0, 0, S, S).data; };
  const d = pixels(0); await pause();
  const e = pixels(1), filled = new Uint32Array(S * S); let count = 0;
  for (let i = 0; i < S * S; i++) if (d[i * 4 + 3] > 140) filled[count++] = i;
  await pause();
  // Position key and pixel index share one number, so the native numeric sort does all the work.
  const order = new Float64Array(n);
  for (let k = 0; k < n; k++) { const i = filled[(Math.random() * count) | 0]; order[k] = Math.floor(((i % S) / S + ((i / S) | 0) / S * .35 + Math.random() * .3) * 1e5) * 262144 + i; }
  order.sort();
  await pause();
  const out = new Float32Array(n * 8);
  for (let k = 0, o = 0; k < n; k++) { const i = order[k] % 262144, c = i * 4; out[o++] = (i % S + Math.random()) / S; out[o++] = (((i / S) | 0) + Math.random()) / S; out[o++] = d[c] / 255; out[o++] = d[c + 1] / 255; out[o++] = d[c + 2] / 255; out[o++] = e[c] / 255; out[o++] = e[c + 1] / 255; out[o++] = e[c + 2] / 255; }
  await pause();
  return { points: out, filled: count / (S * S), art };
}
