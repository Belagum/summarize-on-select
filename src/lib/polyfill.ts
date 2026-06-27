// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vova Orig

// Single source of the cross-browser `browser.*` promise API. Bundled into every
// entry by esbuild so both Chrome (service_worker) and Firefox (background.scripts) work.
import browser from 'webextension-polyfill';

export { browser };
export default browser;
