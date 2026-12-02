// Neon Courier — hand-in program. Copies game/ and screenshots/ into the
// output directory and writes dossier.json with the kit's buildDossier.
// Standard library only; deterministic: two runs write identical bytes.
import { copyFileSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// Recursive copy that refuses symlinks, so the output is always plain
// files and directories, exactly what the gate allows.
function copyTree(src, dst) {
  let files = 0;
  mkdirSync(dst, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (lstatSync(from).isSymbolicLink()) {
      throw new Error(`refusing symlink in entry: ${from}`);
    }
    if (entry.isDirectory()) {
      files += copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      files += 1;
    } else {
      throw new Error(`refusing non-regular entry: ${from}`);
    }
  }
  return files;
}

function main() {
  rmSync(join(OUT, 'game'), { recursive: true, force: true });
  rmSync(join(OUT, 'screenshots'), { recursive: true, force: true });
  rmSync(join(OUT, 'dossier.json'), { force: true });
  mkdirSync(OUT, { recursive: true });
  const gameFiles = copyTree(join(REPO, 'game'), join(OUT, 'game'));
  const shotFiles = copyTree(join(REPO, 'screenshots'), join(OUT, 'screenshots'));
  const dossier = buildDossier(OUT, DOSSIER_CAPS);
  writeFileSync(join(OUT, 'dossier.json'), dossier);
  console.log(
    `copied ${gameFiles} game files and ${shotFiles} screenshots to ${OUT}; ` +
      `wrote dossier.json (${dossier.length} bytes)`,
  );
}

main();
