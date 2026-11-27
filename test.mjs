// Local test: run main.ts on the kit practice set, verify every output
// decodes pixel-identical (all channels, including alpha) with the kit
// checker, and print sizes + practice scores from the manifest.
// Usage: MAKEFUN_KIT_DIR=<kit dir> node test.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const KIT = process.env.MAKEFUN_KIT_DIR
  ?? '/home/hatch/workspace/makefun/kits-unpacked/png-squeeze-01-run-20261127/png-squeeze-01-run-20261127-kit';
const { decodePng } = await import(join(KIT, 'program/generator/subject/png.mjs'));
const manifest = JSON.parse(readFileSync(join(KIT, 'practice/reference/manifest.json'), 'utf8'));

const out = mkdtempSync(join(tmpdir(), 'png-squeeze-test-'));
try {
  const t0 = Date.now();
  execFileSync(process.execPath, ['main.ts'], {
    cwd: new URL('.', import.meta.url).pathname,
    env: { ...process.env, MAKEFUN_INPUT_DIR: join(KIT, 'practice/input'), MAKEFUN_OUTPUT_DIR: out },
    stdio: 'inherit',
  });
  console.log(`run took ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  let total = 0;
  for (const inst of manifest.instances) {
    const { key } = inst;
    const src = decodePng(new Uint8Array(readFileSync(join(KIT, 'practice/input', inst.id, 'image.png'))));
    const ans = decodePng(new Uint8Array(readFileSync(join(out, inst.id, 'image.png'))), { width: 1280, height: 720 });
    if (!ans.ok) throw new Error(`${inst.id}: output does not decode: ${ans.why}`);
    const same = ans.rgba.length === src.rgba.length && ans.rgba.every((v, i) => v === src.rgba[i]);
    if (!same) throw new Error(`${inst.id}: pixels differ from input`);
    const size = readFileSync(join(out, inst.id, 'image.png')).length;
    const points = 1000 * (key.floor_bytes - size) / (key.floor_bytes - key.target_bytes);
    total += points;
    console.log(`${inst.id} theme=${key.theme} bytes=${size} scale=${key.scale_bytes} points=${Math.round(points)} pixel-identical=${same}`);
  }
  console.log(`TOTAL practice score: ${Math.round(1000 * (total / 8))} (mean points ${(total / 8).toFixed(3)})`);
} finally {
  rmSync(out, { recursive: true, force: true });
}
