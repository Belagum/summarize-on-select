# SPDX-License-Identifier: Apache-2.0
# Copyright 2026 Vova Orig
#
# Thin wrapper that builds and packages the extension via the Node toolchain.
# Produces summarize-on-select-chrome.zip and summarize-on-select-firefox.zip.

$ErrorActionPreference = "Stop"

if (!(Test-Path "node_modules")) {
    Write-Host "==> Installing dependencies..." -ForegroundColor Cyan
    npm install
}

Write-Host "==> Building and packaging..." -ForegroundColor Cyan
npm run package

Write-Host "Done." -ForegroundColor Green
