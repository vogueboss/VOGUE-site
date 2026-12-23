// Shared scramble helper: returns the text with the characters after `lock`
// replaced by random glyphs. Spaces stay in place. Used by the ERROR title
// and by the track plate glitch.
export const SCRAMBLE_GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#$%&@/\\<>";

export function scrambleString(text, { lock = 0, glyphs = SCRAMBLE_GLYPHS } = {}) {
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === " " || i < lock) {
      out += ch;
    } else {
      out += glyphs[Math.floor(Math.random() * glyphs.length)];
    }
  }
  return out;
}
