// Word Forge's rules and state, with no drawing and no browser in it: the rack
// of letter tiles, the word in the crucible, the tower of forged words, the
// score, the streak and the round clock. A forge either adds a brick or it
// doesn't, and every call returns what happened as bit flags so the caller can
// react (and play sounds) without the forge knowing about screens.
import { BAG, RACK, ROUND, SCORE } from './config.js';
import { WORDS, WORD_SET } from './words.js';

export const EVENT_FORGED = 1;
export const EVENT_INVALID = 2;
export const EVENT_OVER = 4;
export const EVENT_WIN = 8;

/** A word the rack can spell, longest first; null when the rack holds none. */
export function findWord(letters) {
  const counts = {};
  for (const letter of letters) counts[letter] = (counts[letter] || 0) + 1;
  let best = null;
  for (const word of WORDS) {
    if (word.length < RACK.minWord || word.length > letters.length) continue;
    const need = {};
    let ok = true;
    for (const letter of word) {
      need[letter] = (need[letter] || 0) + 1;
      if (need[letter] > (counts[letter] || 0)) {
        ok = false;
        break;
      }
    }
    if (ok && (best === null || word.length > best.length)) best = word;
  }
  return best;
}

export function createForge(random) {
  const state = {
    // One tile per rack slot: its letter, whether it is spelled into the
    // crucible right now, and whether it is the molten (double-points) tile.
    tiles: [],
    // Indices into tiles, in the order the player picked them.
    current: [],
    // Forged words, oldest first: each becomes one brick of the tower.
    forged: [],
    score: 0,
    streak: 0,
    bestWord: '',
    bestPoints: 0,
    tries: 0,
    hits: 0,
    timeLeft: ROUND.seconds,
    elapsed: 0,
    over: false,
    won: false,
    message: '',
    messageTone: 'info',
  };

  function drawLetter() {
    return BAG.weights[Math.floor(random() * BAG.weights.length)];
  }

  function dealRack() {
    const letters = [];
    // Guarantee vowels first so the rack can almost always spell a word.
    for (let i = 0; i < BAG.minVowels; i += 1) {
      letters.push(BAG.vowels[Math.floor(random() * BAG.vowels.length)]);
    }
    while (letters.length < RACK.size) letters.push(drawLetter());
    // Shuffle the dealt letters so the vowels are not always in front.
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      const tmp = letters[i];
      letters[i] = letters[j];
      letters[j] = tmp;
    }
    state.tiles = letters.map((letter) => ({ letter, used: false, molten: false }));
    pickMolten();
  }

  /** One unspelled tile glows molten: a word that uses it scores double. */
  function pickMolten() {
    for (const tile of state.tiles) tile.molten = false;
    const free = state.tiles.map((tile, i) => (tile.used ? -1 : i)).filter((i) => i >= 0);
    if (free.length === 0) return;
    state.tiles[free[Math.floor(random() * free.length)]].molten = true;
  }

  function reset() {
    state.current = [];
    state.forged = [];
    state.score = 0;
    state.streak = 0;
    state.bestWord = '';
    state.bestPoints = 0;
    state.tries = 0;
    state.hits = 0;
    state.timeLeft = ROUND.seconds;
    state.elapsed = 0;
    state.over = false;
    state.won = false;
    state.message = 'Spell a word, then FORGE it.';
    state.messageTone = 'info';
    dealRack();
  }

  function currentWord() {
    return state.current.map((i) => state.tiles[i].letter).join('');
  }

  /** Pick the tile at index i into the crucible; false when it is already in. */
  function pickTile(i) {
    if (state.over || i < 0 || i >= state.tiles.length) return false;
    if (state.tiles[i].used) return false;
    state.tiles[i].used = true;
    state.current.push(i);
    return true;
  }

  /** Pick the first free tile carrying `letter`; false when the rack has none. */
  function pickLetter(letter) {
    for (let i = 0; i < state.tiles.length; i += 1) {
      if (!state.tiles[i].used && state.tiles[i].letter === letter) return pickTile(i);
    }
    return false;
  }

  /** Take the last picked tile back out of the crucible. */
  function unpickLast() {
    const i = state.current.pop();
    if (i !== undefined) state.tiles[i].used = false;
  }

  /** Empty the crucible, freeing every picked tile. */
  function clearCurrent() {
    for (const i of state.current) state.tiles[i].used = false;
    state.current = [];
  }

  /** Re-deal every tile that is not spelled into the crucible. */
  function shuffleRack() {
    if (state.over) return;
    for (const tile of state.tiles) {
      if (!tile.used) tile.letter = drawLetter();
    }
    // Keep the vowels coming: a rack with fewer than two vowels is re-dealt.
    let vowels = 0;
    for (const tile of state.tiles) if (BAG.vowels.includes(tile.letter)) vowels += 1;
    if (vowels < 2) {
      for (const tile of state.tiles) {
        if (!tile.used && vowels < 2 && !BAG.vowels.includes(tile.letter)) {
          tile.letter = BAG.vowels[Math.floor(random() * BAG.vowels.length)];
          vowels += 1;
        }
      }
    }
    pickMolten();
    state.message = 'Tiles shuffled. New letters, same forge.';
    state.messageTone = 'info';
  }

  /**
   * Forge the word in the crucible. A real word of 3+ letters becomes a brick:
   * length squared times ten, doubled when it uses the molten tile, plus a
   * streak bonus. Anything else is rejected and breaks the streak.
   */
  function forge() {
    if (state.over) return 0;
    const word = currentWord();
    state.tries += 1;
    if (word.length < RACK.minWord) {
      state.message = `Too short — forge words of ${RACK.minWord} letters or more.`;
      state.messageTone = 'bad';
      state.streak = 0;
      clearCurrent();
      return EVENT_INVALID;
    }
    if (!WORD_SET.has(word)) {
      state.message = `"${word}" is not in the forge's wordbook.`;
      state.messageTone = 'bad';
      state.streak = 0;
      clearCurrent();
      return EVENT_INVALID;
    }
    const usesMolten = state.current.some((i) => state.tiles[i].molten);
    let points = word.length * word.length * SCORE.base;
    if (usesMolten) points *= SCORE.moltenTimes;
    points += SCORE.streakBonus * state.streak;
    state.hits += 1;
    state.streak += 1;
    state.score += points;
    if (points > state.bestPoints) {
      state.bestPoints = points;
      state.bestWord = word;
    }
    state.forged.push({ word, points, molten: usesMolten });
    state.message = usesMolten
      ? `MOLTEN! ${word} forged for ${points} points!`
      : `${word} forged for ${points} points!`;
    state.messageTone = 'good';
    // Melt the spent tiles away and draw fresh letters in their place.
    for (const i of state.current) {
      state.tiles[i].letter = drawLetter();
      state.tiles[i].used = false;
    }
    state.current = [];
    pickMolten();
    if (state.forged.length >= ROUND.towerWords) {
      state.won = true;
      state.over = true;
      state.message = 'The tower stands complete!';
      return EVENT_FORGED | EVENT_WIN;
    }
    return EVENT_FORGED;
  }

  /** Advance the round clock; returns EVENT_OVER the moment time runs out. */
  function step(dt) {
    if (state.over) return 0;
    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.over = true;
      state.message = state.forged.length > 0
        ? `Time! The tower holds ${state.forged.length} bricks.`
        : "Time! No bricks forged this round.";
      return EVENT_OVER;
    }
    return 0;
  }

  reset();
  return {
    state,
    reset,
    currentWord,
    pickTile,
    pickLetter,
    unpickLast,
    clearCurrent,
    shuffleRack,
    forge,
    step,
  };
}
