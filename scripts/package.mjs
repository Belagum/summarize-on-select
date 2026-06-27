// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// Packages dist/ into per-browser zips, injecting the correct manifest as
// manifest.json: manifest.chrome.json -> chrome zip, manifest.firefox.json -> firefox zip.

import archiver from 'archiver';
import { createWriteStream } from 'node:fs';
import { rm, mkdir, cp, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dist = path.join(root, 'dist');
const buildDir = path.join(root, 'build');

const targets = [
  { name: 'chrome', manifest: 'manifest.chrome.json', zip: 'summarize-on-select-chrome.zip' },
  { name: 'firefox', manifest: 'manifest.firefox.json', zip: 'summarize-on-select-firefox.zip' },
];

function zipDir(srcDir, outZip) {
  return new Promise((resolve, reject) => {
    const output = createWriteStream(outZip);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', () => resolve(archive.pointer()));
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(srcDir, false);
    archive.finalize();
  });
}

async function run() {
  if (!existsSync(dist)) {
    throw new Error('dist/ not found — run `npm run build` first.');
  }
  await rm(buildDir, { recursive: true, force: true });

  for (const t of targets) {
    const manifestPath = path.join(root, t.manifest);
    if (!existsSync(manifestPath)) throw new Error(`Missing ${t.manifest}`);

    const stage = path.join(buildDir, t.name);
    await mkdir(stage, { recursive: true });
    await cp(dist, stage, { recursive: true });

    // Validate + inject manifest.
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    await writeFile(path.join(stage, 'manifest.json'), JSON.stringify(manifest, null, 2));

    const zipPath = path.join(root, t.zip);
    await rm(zipPath, { force: true });
    const bytes = await zipDir(stage, zipPath);
    console.log(`[package] ${t.zip} (${(bytes / 1024).toFixed(1)} KB)`);
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
