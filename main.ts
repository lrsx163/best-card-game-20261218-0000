// Hand-in program: copy game/ + screenshots/ to the output dir and write the dossier.
import { cpSync, mkdirSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });
cpSync('game', join(outDir, 'game'), { recursive: true });
cpSync('screenshots', join(outDir, 'screenshots'), { recursive: true });
// Scorer caps from RULES.txt: dossier text 160 KiB, 4 screenshots of 256 KiB,
// game/ at most 993 entries / 48 MiB, paths at most 1000 bytes.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, 'dossier.json'), dossier);
chmodSync(join(outDir, 'dossier.json'), 0o644);
console.log('emberfall-duel dossier bytes', dossier.length);
