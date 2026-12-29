const clamp01 = (value) => Math.min(1, Math.max(0, value));
const quartOut = (t) => Math.pow(t - 1, 3) * (1 - t) + 1;
const quadInOut = (t) => {
  let x = t / 0.5;
  if (x < 1) return 0.5 * x * x;
  x -= 1;
  return -0.5 * (x * (x - 2) - 1);
};
const GLYPHS = Array.from(
  " !#$&%()*+0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_`abcdefghijklmnopqrstuüvwxyz{|}~",
);

let shuffleId = 0;
export function shuffle({ text = "", duration = 1, delay = 0, delayResolve = 0.2, fps = 30, onUpdate }) {
  const my = ++shuffleId;
  const chars = text.split("");
  const frame = 1000 / fps;
  const start = Date.now();
  let last = Date.now();

  const tick = () => {
    if (my !== shuffleId) return;
    if (Date.now() - last < frame) {
      requestAnimationFrame(tick);
      return;
    }
    last = Date.now();
    const D = (last - start) * 0.001 / duration;
    const O = quartOut(clamp01(D - delay));
    let k = clamp01(D - delay - delayResolve) / (1 - delayResolve);
    k = quadInOut(k);
    const shown = Math.round(O * text.length);
    const resolved = Math.round(k * text.length);
    let out = "";
    for (let i = 0; i < text.length; i++) {
      let c = chars[i];
      if (c === "\n") {
        out += c;
        continue;
      }
      if (i >= shown) c = " ";
      if (c !== " " && i >= resolved) {
        c = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      out += c;
    }
    const done = O >= 1;
    if (done) out = text;
    if (onUpdate) onUpdate(out);
    if (!done) requestAnimationFrame(tick);
  };

  tick();
}