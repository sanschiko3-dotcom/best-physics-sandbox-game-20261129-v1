// Hand-in for the Girderwright entry.
//
// Copies the playable game and its screenshots into the output directory,
// then writes the dossier the make.fun scorer reads, built from exactly
// the files that were copied. The output directory comes from
// MAKEFUN_OUTPUT_DIR, or /output when the variable is not set.
//
// Run from the repository root: `MAKEFUN_OUTPUT_DIR=out node main.ts`

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(resolve(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(resolve(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);
