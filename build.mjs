// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig
//
// esbuild driver: bundles every extension entry to dist/ as self-contained IIFE
// (safest for MV3 service workers + content scripts across Chrome and Firefox).
// The webextension-polyfill is bundled into every entry — never external.

import esbuild from 'esbuild';
import { rm, mkdir, cp, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const outdir = path.join(root, 'dist');
const watch = process.argv.includes('--watch');
const dev = watch || process.argv.includes('--dev');

const entryPoints = {
  background: 'src/background/index.ts',
  content: 'src/content/index.ts',
  options: 'src/options/options.ts',
  popup: 'src/popup/popup.ts',
};

/** Static files copied verbatim into dist/. */
const staticFiles = [
  ['src/options/options.html', 'options.html'],
  ['src/options/options.css', 'options.css'],
  ['src/popup/popup.html', 'popup.html'],
  ['src/popup/popup.css', 'popup.css'],
  // Chrome manifest so dist/ is directly loadable via "Load unpacked" for dev.
  // Packaging overwrites this per target when building the zips.
  ['manifest.chrome.json', 'manifest.json'],
];

async function copyStatic() {
  for (const [from, to] of staticFiles) {
    if (existsSync(path.join(root, from))) {
      await cp(path.join(root, from), path.join(outdir, to));
    }
  }
  // Icons → dist/icons/
  const iconsSrc = path.join(root, 'src/icons');
  if (existsSync(iconsSrc)) {
    await mkdir(path.join(outdir, 'icons'), { recursive: true });
    for (const file of await readdir(iconsSrc)) {
      await cp(path.join(iconsSrc, file), path.join(outdir, 'icons', file));
    }
  }
}

/** @type {import('esbuild').BuildOptions} */
const buildOptions = {
  entryPoints,
  outdir,
  bundle: true,
  format: 'iife',
  target: ['chrome110', 'firefox115'],
  platform: 'browser',
  sourcemap: dev ? 'inline' : false,
  minify: !dev,
  legalComments: 'none',
  logLevel: 'info',
  define: { 'process.env.NODE_ENV': JSON.stringify(dev ? 'development' : 'production') },
};

async function run() {
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });

  if (watch) {
    const ctx = await esbuild.context(buildOptions);
    await ctx.rebuild();
    await copyStatic();
    await ctx.watch();
    // Re-copy static assets on a simple interval while watching.
    setInterval(copyStatic, 1000);
    console.log('[build] watching for changes…');
  } else {
    await esbuild.build(buildOptions);
    await copyStatic();
    console.log('[build] done → dist/');
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
