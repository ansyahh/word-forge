// Drawing only: the forge's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Flat shapes, canvas text for the HUD and panels,
// and one warm glow around the molten tile.
import { FIELD, FONT, LAYOUT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL_LINE = 32;

/** A few fixed embers drifting in the backdrop, so the forge feels alive. */
const EMBERS = [
  [70, 690, 3], [150, 120, 2], [300, 660, 2], [520, 90, 3], [700, 680, 2],
  [880, 110, 2], [960, 700, 3], [1120, 140, 2], [1220, 500, 3], [40, 380, 2],
];

function roundRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.arcTo(x + width, y, x + width, y + r, r);
  context.lineTo(x + width, y + height - r);
  context.arcTo(x + width, y + height, x + width - r, y + height, r);
  context.lineTo(x + r, y + height);
  context.arcTo(x, y + height, x, y + height - r, r);
  context.lineTo(x, y + r);
  context.arcTo(x, y, x + r, y, r);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, bold) {
    const key = `${size}:${bold ? 'b' : 'n'}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawBackdrop(elapsed) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (let i = 0; i < EMBERS.length; i += 1) {
      const [x, y, r] = EMBERS[i];
      const glow = 0.35 + 0.25 * Math.sin(elapsed * 1.6 + i * 1.7);
      context.fillStyle = `rgba(255, 122, 26, ${glow.toFixed(3)})`;
      context.beginPath();
      context.arc(x, y, r, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawHeader(state) {
    const minutes = Math.floor(state.timeLeft / 60);
    const seconds = Math.floor(state.timeLeft % 60);
    const clock = `${minutes}:${String(seconds).padStart(2, '0')}`;
    context.textBaseline = 'top';
    text('WORD FORGE', 48, 18, 30, PALETTE.gold, 'left', true);
    text(`Score ${state.score}`, 330, 24, 26, PALETTE.text, 'left');
    text(`Words ${state.forged.length}/10`, 560, 24, 26, PALETTE.text, 'left');
    if (state.streak >= 2) {
      text(`Streak x${state.streak}`, 760, 24, 26, PALETTE.molten, 'left', true);
    }
    // Timer bar under the clock, draining as the round runs out.
    const barX = 940;
    const barW = 180;
    context.fillStyle = PALETTE.panel;
    roundRectPath(context, barX, 22, barW, 18, 9);
    context.fill();
    const frac = Math.max(0, state.timeLeft / 120);
    context.fillStyle = frac < 0.2 ? PALETTE.bad : PALETTE.gold;
    if (frac > 0) {
      roundRectPath(context, barX, 22, barW * frac, 18, 9);
      context.fill();
    }
    text(clock, barX + barW + 10, 20, 26, PALETTE.text, 'left');
  }

  function drawLog(state) {
    const { x, y, width, height, rows } = LAYOUT.log;
    context.fillStyle = PALETTE.panel;
    roundRectPath(context, x, y, width, height, 12);
    context.fill();
    context.textBaseline = 'top';
    text('FORGED WORDS', x + 16, y + 12, 18, PALETTE.muted, 'left', true);
    const shown = state.forged.slice(-rows);
    for (let i = 0; i < shown.length; i += 1) {
      const entry = shown[i];
      const rowY = y + 44 + i * 28;
      text(entry.word, x + 16, rowY, 20, PALETTE.text, 'left', true);
      text(`+${entry.points}`, x + width - 16, rowY, 20, entry.molten ? PALETTE.molten : PALETTE.gold, 'right');
    }
    if (shown.length === 0) {
      text('Nothing forged yet —', x + 16, y + 44, 20, PALETTE.muted, 'left');
      text('the tower waits for its first brick.', x + 16, y + 72, 20, PALETTE.muted, 'left');
    }
  }

  function drawCrucible(state) {
    const { x, y, width, height } = LAYOUT.crucible;
    context.fillStyle = PALETTE.felt;
    roundRectPath(context, x, y, width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRectPath(context, x, y, width, height, 14);
    context.stroke();
    const word = state.current.map((i) => state.tiles[i].letter).join('');
    context.textBaseline = 'middle';
    if (word === '') {
      text('Spell a word with the tiles below…', x + width / 2, y + height / 2, 26, PALETTE.muted, 'center');
    } else {
      text(word, x + width / 2, y + height / 2, 52, PALETTE.text, 'center', true);
    }
    // Feedback line under the crucible, coloured by how the last forge went.
    const tone = state.messageTone === 'good' ? PALETTE.good : state.messageTone === 'bad' ? PALETTE.bad : PALETTE.muted;
    context.textBaseline = 'top';
    text(state.message, x, y + height + 12, 22, tone, 'left');
  }

  function drawRack(state, elapsed) {
    const { x, y, tile, gap } = LAYOUT.rack;
    for (let i = 0; i < state.tiles.length; i += 1) {
      const tileState = state.tiles[i];
      const tx = x + i * (tile + gap);
      const ty = tileState.used ? y - 14 : y;
      if (tileState.molten) {
        const pulse = 0.35 + 0.2 * Math.sin(elapsed * 4);
        context.fillStyle = `rgba(255, 122, 26, ${pulse.toFixed(3)})`;
        roundRectPath(context, tx - 6, ty - 6, tile + 12, tile + 12, 14);
        context.fill();
      }
      context.fillStyle = tileState.used ? PALETTE.used : PALETTE.tile;
      roundRectPath(context, tx, ty, tile, tile, 10);
      context.fill();
      context.strokeStyle = tileState.molten ? PALETTE.molten : PALETTE.tileEdge;
      context.lineWidth = tileState.molten ? 3 : 2;
      roundRectPath(context, tx, ty, tile, tile, 10);
      context.stroke();
      context.textBaseline = 'middle';
      text(tileState.letter, tx + tile / 2, ty + tile / 2 + 2, 44, tileState.used ? PALETTE.muted : PALETTE.tileText, 'center', true);
      if (tileState.molten) {
        text('x2', tx + tile / 2, ty + tile - 14, 15, PALETTE.molten, 'center', true);
      }
    }
  }

  function drawButtons() {
    const { x, y, width, height, gap } = LAYOUT.buttons;
    const labels = [
      ['FORGE  [Enter]', PALETTE.button, PALETTE.buttonText],
      ['CLEAR  [Bksp]', PALETTE.panel, PALETTE.text],
      ['SHUFFLE  [R]', PALETTE.panel, PALETTE.text],
    ];
    for (let i = 0; i < labels.length; i += 1) {
      const [label, fill, fg] = labels[i];
      const bx = x + i * (width + gap);
      context.fillStyle = fill;
      roundRectPath(context, bx, y, width, height, 12);
      context.fill();
      context.textBaseline = 'middle';
      text(label, bx + width / 2, y + height / 2 + 1, 22, fg, 'center', true);
    }
  }

  function drawTower(state) {
    const { x, y, width, brickHeight, gap } = LAYOUT.tower;
    // Stone foundation the bricks stand on.
    context.fillStyle = PALETTE.panel;
    roundRectPath(context, x - 12, y, width + 24, 18, 6);
    context.fill();
    text('THE TOWER', x + width / 2, 64, 20, PALETTE.muted, 'center', true);
    text(`${state.forged.length} / 10 bricks`, x + width / 2, 88, 20, PALETTE.text, 'center');
    for (let i = 0; i < state.forged.length; i += 1) {
      const entry = state.forged[i];
      const by = y - (i + 1) * (brickHeight + gap) - 18;
      context.fillStyle = entry.molten ? PALETTE.brickTop : PALETTE.brick;
      roundRectPath(context, x, by, width, brickHeight, 8);
      context.fill();
      context.textBaseline = 'middle';
      text(entry.word, x + 16, by + brickHeight / 2 + 1, 22, PALETTE.text, 'left', true);
      text(`+${entry.points}`, x + width - 16, by + brickHeight / 2 + 1, 22, PALETTE.gold, 'right');
    }
    if (state.forged.length >= 10) {
      // A little flag on a finished tower, on its left edge so it never
      // covers the tower's own heading.
      const topY = y - 10 * (brickHeight + gap) - 18;
      const poleX = x + 20;
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(poleX, topY);
      context.lineTo(poleX, topY - 34);
      context.stroke();
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(poleX, topY - 34);
      context.lineTo(poleX + 34, topY - 26);
      context.lineTo(poleX, topY - 18);
      context.closePath();
      context.fill();
    }
  }

  function drawPanel(title, lines, prompt, accent, panelWidth) {
    const width = panelWidth || LAYOUT.panel.width;
    const height = 120 + lines.length * PANEL_LINE + 64;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRectPath(context, x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    roundRectPath(context, x, y, width, height, 16);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 62, 44, accent || PALETTE.gold, 'center', true);
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, y + 116 + i * PANEL_LINE, 21, PALETTE.text, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 23, PALETTE.gold, 'center', true);
  }

  const TITLE_LINES = [
    'Melt letters, forge words, raise the tower.',
    'Click tiles (or type) to spell a word of 3+ letters,',
    'then FORGE it. Real words only — the forge checks.',
    'Each forged word becomes a brick. Ten bricks finish the tower.',
    'A glowing MOLTEN tile doubles its word. Streaks add bonus points.',
    'Beat the 2-minute clock.  Shuffle re-deals your tiles, free.',
    'Controls: type letters · Enter forges · Backspace clears · R shuffles · Esc pauses',
  ];

  /** Paint one frame: the forge, then the HUD or a panel for the screen. */
  function draw(state, screen, best, elapsed) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop(elapsed);
    if (screen === SCREEN_TITLE) {
      const lines = [...TITLE_LINES, `Best score: ${best}`];
      drawPanel('WORD FORGE', lines, 'Press Space or click to start', PALETTE.gold);
      return;
    }
    drawHeader(state);
    if (screen === SCREEN_OVER) {
      // The end screen shows the header, the finished tower and the results
      // panel only, so nothing hides the tower or the panel.
      drawTower(state);
    } else {
      drawLog(state);
      drawCrucible(state);
      drawRack(state, elapsed);
      drawButtons();
      drawTower(state);
    }
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The forge keeps its heat. The clock waits.'], 'Press Space to resume', PALETTE.text);
    } else if (screen === SCREEN_OVER) {
      const accuracy = state.tries === 0 ? 0 : Math.round((100 * state.hits) / state.tries);
      const title = state.won ? 'Tower complete!' : "Time's up!";
      const lines = [
        `Score ${state.score}   ·   Best ${Math.max(best, state.score)}`,
        `Words forged: ${state.forged.length} of 10`,
        `Best word: ${state.bestWord === '' ? '—' : `${state.bestWord} (+${state.bestPoints})`}`,
        `Accuracy: ${accuracy}%  (${state.hits} good of ${state.tries} tries)`,
      ];
      drawPanel(title, lines, 'Press Space or click to forge again', state.won ? PALETTE.gold : PALETTE.text, 560);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
