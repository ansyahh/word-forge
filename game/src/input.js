// Keyboard and pointer input for Word Forge. Letter keys spell, one-shot keys
// (forge, clear, shuffle, start, pause) are queued as bit flags and taken once
// by the loop, so a press between two frames is never lost and never counted
// twice. Clicks come back as logical playfield coordinates the loop maps to
// tiles and buttons.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_FORGE = 2;
export const ACTION_CLEAR = 4;
export const ACTION_SHUFFLE = 8;
export const ACTION_PAUSE = 16;

export function createInput(canvas) {
  let actions = 0;
  const letters = [];
  const clicks = [];

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const offsetX = (rect.width - FIELD.width * scale) / 2;
    const offsetY = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - offsetX) / scale,
      y: (event.clientY - rect.top - offsetY) / scale,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const code = event.code;
    if (code === 'Space' || code === 'Enter') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (code === 'Backspace') {
      actions |= ACTION_CLEAR;
      event.preventDefault();
    } else if (code === 'KeyR') {
      // R re-deals the rack. (S stays a letter: it must spell words like
      // CASE, and P stays a letter too, so pause is Escape alone.)
      actions |= ACTION_SHUFFLE;
    } else if (code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (code.startsWith('Key') && code.length === 4) {
      letters.push(code.slice(3));
      event.preventDefault();
    }
  });
  window.addEventListener('blur', () => {
    letters.length = 0;
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
  });

  return {
    /** One-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Letters typed since the last call, in order. */
    takeLetters() {
      return letters.splice(0, letters.length);
    },
    /** Clicks since the last call, as {x, y} in playfield coordinates. */
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
