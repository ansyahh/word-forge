// Word Forge: every tuning number, colour and layout constant in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** Seconds of play in one round, and how many forged words complete the tower. */
export const ROUND = { seconds: 120, towerWords: 10 };

/** Tiles in the rack, and the shortest word the forge accepts. */
export const RACK = { size: 9, minWord: 3 };

/** Score: a word of length L is worth L*L*BASE; a word that uses the molten
 *  tile doubles; every forged word after the first in a row adds STREAK_BONUS
 *  per step of the streak. */
export const SCORE = { base: 10, moltenTimes: 2, streakBonus: 20 };

/** Letter bag weights, Scrabble-style: common letters come up more often, and
 *  the rack is always dealt with at least three vowels so a word is in reach. */
export const BAG = {
  vowels: 'AEIOU',
  minVowels: 3,
  weights:
    'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ',
};

export const PALETTE = {
  backdrop: '#14100c',
  panel: '#241b12',
  panelEdge: '#4a3418',
  felt: '#1d150d',
  text: '#fdf3d8',
  muted: '#c9a98a',
  gold: '#f5b942',
  molten: '#ff7a1a',
  ember: '#ff4d2e',
  brick: '#b4552d',
  brickTop: '#d97b45',
  tile: '#f3e3c0',
  tileEdge: '#a8874f',
  tileText: '#2a1c0c',
  used: '#5c4a33',
  good: '#7ec850',
  bad: '#ff5a4e',
  button: '#c97b1e',
  buttonText: '#241505',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'word-forge.best';

/** Fixed layout of the playfield, in logical pixels. */
export const LAYOUT = {
  header: { y: 18, height: 44 },
  // The crucible: the word being spelled, centre-left.
  crucible: { x: 48, y: 300, width: 818, height: 96 },
  // The rack of letter tiles, under the crucible.
  rack: { x: 48, y: 440, tile: 82, gap: 10 },
  // Buttons under the rack.
  buttons: { x: 48, y: 556, width: 180, height: 56, gap: 16 },
  // The forged-words log, top-left under the header.
  log: { x: 48, y: 92, width: 380, height: 190, rows: 5 },
  // The tower, right side: bricks stack upward from this baseline.
  tower: { x: 920, y: 648, width: 312, brickHeight: 46, gap: 6 },
  // Panels for the title and end screens.
  panel: { width: 780, line: 32 },
};
