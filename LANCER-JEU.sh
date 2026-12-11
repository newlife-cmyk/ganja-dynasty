#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
node tools/check-environment.mjs
if [ ! -x node_modules/.bin/vite ]; then npm install --no-audit --no-fund; fi
printf '\nGanja Dynasty demarre sur http://localhost:5173\n'
npm run dev -- --open
