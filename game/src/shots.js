// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh forge: the play scene forges four words through
// the same forge() a player uses, then spells part of a fifth; the end scene
// forges all ten bricks. The same seed always gives the same frame, because
// every letter comes from the seeded random.
import { findWord } from './forge.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Forge one word the rack can spell; false when the rack holds no word. */
function forgeOne(forge) {
  const letters = forge.state.tiles.filter((t) => !t.used).map((t) => t.letter);
  const word = findWord(letters);
  if (word === null) return false;
  for (const letter of word) forge.pickLetter(letter);
  forge.forge();
  return true;
}

/** Forge `count` words, shuffling the rack whenever it holds no word. */
function forgeMany(forge, count) {
  let forged = 0;
  let guard = 0;
  while (forged < count && guard < 200) {
    guard += 1;
    if (forgeOne(forge)) forged += 1;
    else forge.shuffleRack();
  }
  return forged;
}

/**
 * Set `forge` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, forge) {
  forge.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    forgeMany(forge, 4);
    // Spell the first three letters of a fifth word, so the crucible shows a
    // word in progress and the molten tile's glow is visible.
    const letters = forge.state.tiles.filter((t) => !t.used).map((t) => t.letter);
    const word = findWord(letters);
    if (word !== null) {
      for (const letter of word.slice(0, 3)) forge.pickLetter(letter);
    }
    forge.state.timeLeft = 74;
    return { screen: SCREEN_PLAY, best: forge.state.score };
  }
  forgeMany(forge, 10);
  forge.state.timeLeft = 0;
  return { screen: SCREEN_OVER, best: forge.state.score };
}
