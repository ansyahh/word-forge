// Boot and the one loop: input is read every frame, the forge's clock advances
// with real time, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and game over.
//
// ?seed=N fixes the dealt letters. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LAYOUT, ROUND } from './config.js';
import { createRandom } from './random.js';
import { createForge, EVENT_FORGED, EVENT_INVALID, EVENT_OVER, EVENT_WIN } from './forge.js';
import {
  ACTION_CLEAR,
  ACTION_CONFIRM,
  ACTION_PAUSE,
  ACTION_SHUFFLE,
  createInput,
} from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const forge = createForge(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Which rack tile, if any, sits under playfield point (x, y). */
function tileAt(x, y) {
  const { x: rx, y: ry, tile, gap } = LAYOUT.rack;
  if (y < ry - 14 || y > ry + tile) return -1;
  for (let i = 0; i < forge.state.tiles.length; i += 1) {
    const tx = rx + i * (tile + gap);
    if (x >= tx && x < tx + tile) return i;
  }
  return -1;
}

/** Which button, if any, sits under playfield point (x, y): 0 forge, 1 clear, 2 shuffle. */
function buttonAt(x, y) {
  const { x: bx, y: by, width, height, gap } = LAYOUT.buttons;
  if (y < by || y > by + height) return -1;
  for (let i = 0; i < 3; i += 1) {
    const x0 = bx + i * (width + gap);
    if (x >= x0 && x < x0 + width) return i;
  }
  return -1;
}

function runShot(name) {
  const scene = stageShot(name, forge);
  let painted = 0;
  function paint() {
    renderer.draw(forge.state, scene.screen, scene.best, forge.state.elapsed);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    forge.reset();
    screen = SCREEN_PLAY;
    announce(`Playing. Forge ${ROUND.towerWords} words in ${ROUND.seconds} seconds.`);
  }

  function endGame(won) {
    screen = SCREEN_OVER;
    if (forge.state.score > best) {
      best = forge.state.score;
      saveBest(best);
    }
    sfx(won ? 'win' : 'over');
    announce(won ? `Tower complete! Score ${forge.state.score}.` : `Time up. Score ${forge.state.score}.`);
  }

  /** Forge the crucible's word and react to what the forge says happened. */
  function doForge() {
    const events = forge.forge();
    if (events & EVENT_FORGED) {
      const last = forge.state.forged[forge.state.forged.length - 1];
      sfx(last.molten ? 'molten' : 'forge');
      announce(forge.state.message);
    } else if (events & EVENT_INVALID) {
      sfx('wrong');
      announce(forge.state.message);
    }
    if (events & EVENT_WIN) endGame(true);
  }

  function handleClicks() {
    for (const click of input.takeClicks()) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
        startGame();
        return;
      }
      if (screen !== SCREEN_PLAY) return;
      const tile = tileAt(click.x, click.y);
      if (tile >= 0) {
        if (forge.pickTile(tile)) sfx('pick');
        continue;
      }
      const button = buttonAt(click.x, click.y);
      if (button === 0) doForge();
      else if (button === 1) forge.clearCurrent();
      else if (button === 2) {
        forge.shuffleRack();
        sfx('shuffle');
      }
    }
  }

  function handleKeys() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY) doForge();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_CLEAR) {
      forge.clearCurrent();
      announce('Cleared.');
    }
    if (actions & ACTION_SHUFFLE) {
      forge.shuffleRack();
      sfx('shuffle');
      announce(forge.state.message);
    }
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
    for (const letter of input.takeLetters()) {
      if (forge.pickLetter(letter)) sfx('pick');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleClicks();
    handleKeys();
    if (screen === SCREEN_PLAY) {
      const events = forge.step(dt);
      if (events & EVENT_OVER) endGame(false);
    }
    renderer.draw(forge.state, screen, best, forge.state.elapsed);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Word Forge. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
