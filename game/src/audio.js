// Tiny WebAudio sound effects for Word Forge, generated in code. No audio
// files, no network. Every function is a no-op outside a browser (or before
// the first user gesture), so importing this module in Node is safe.
let ctx = null;

function audioCtx() {
  if (typeof window === 'undefined') return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch (_e) {
    return null;
  }
}

function tone(freq, dur, type, vol, when) {
  const ac = audioCtx();
  if (!ac) return;
  const t0 = ac.currentTime + (when || 0);
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// One named sound per game event. Keep the names in sync with main.js.
export function sfx(name) {
  if (typeof window === 'undefined') return;
  switch (name) {
    case 'pick': // short wooden tick as a tile joins the crucible
      tone(520, 0.07, 'triangle', 0.12, 0);
      break;
    case 'forge': // hammer strike: low thud then a bright ring
      tone(180, 0.16, 'sine', 0.18, 0);
      tone(880, 0.2, 'triangle', 0.12, 0.05);
      tone(1318, 0.22, 'triangle', 0.1, 0.1);
      break;
    case 'molten': // hotter arpeggio for a double-points word
      [659, 880, 1174, 1568].forEach((f, i) => tone(f, 0.14, 'triangle', 0.13, i * 0.07));
      break;
    case 'wrong': // dull low buzz for a word the forge refuses
      tone(170, 0.2, 'sawtooth', 0.07, 0);
      tone(120, 0.26, 'sawtooth', 0.07, 0.08);
      break;
    case 'shuffle': // quick shuffle of tiles
      [440, 520, 610].forEach((f, i) => tone(f, 0.06, 'sine', 0.09, i * 0.05));
      break;
    case 'win': // the tower stands: a rising fanfare
      [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.12));
      break;
    case 'over': // slow falling notes when the clock runs out
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.11, i * 0.18));
      break;
    default:
      break;
  }
}
