// Word Forge's entry program (Node 22, standard library only). It hands the
// game in: it copies this directory's game/ and screenshots/ to /output and
// writes /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library. The game itself is plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library and no
// network request), and the screenshots are real renders of that game.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the gate scorer enforces: the dossier text cap shapes the bytes,
// the rest refuse an entry the scorer would refuse outright.
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every plain file under `dir`, as paths relative to it, deepest first. */
function listFiles(dir: string, rel = ''): string[] {
  const found: string[] = [];
  for (const entry of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
    if (entry.isDirectory()) found.push(...listFiles(dir, path));
    else if (entry.isFile()) found.push(path);
  }
  return found.sort();
}

/** A short, human-readable report of every cap this entry breaks, if any. */
function capReport(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const gameFiles = listFiles(gameDir);
  if (gameFiles.length > CAPS.game_max_files) {
    problems.push(`game/ holds ${gameFiles.length} files (max ${CAPS.game_max_files})`);
  }
  const gameBytes = gameFiles.reduce((sum, f) => sum + statSync(join(gameDir, f)).size, 0);
  if (gameBytes > CAPS.game_max_bytes) {
    problems.push(`game/ is ${gameBytes} bytes (max ${CAPS.game_max_bytes})`);
  }
  const index = join(gameDir, 'index.html');
  if (!existsSync(index)) problems.push('game/index.html is missing');
  else if (statSync(index).size > 1048576) problems.push('game/index.html is over 1 MiB');
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = listFiles(shotsDir).filter((name) => !name.startsWith('.'));
    if (shots.length < 3) problems.push(`screenshots/ holds ${shots.length} images (need 3 or 4)`);
    if (shots.length > 4) problems.push(`screenshots/ holds ${shots.length} images (max 4)`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) problems.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
      const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
      const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const isPng = head.equals(png);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, CAPS));
  console.log('dossier.json written.');
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = capReport(out);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry.');
  for (const problem of problems) console.error(`  ${problem}`);
  if (problems.length === 0) console.error(`  ${err.message}`);
  else console.error(`  (buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
