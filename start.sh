#!/usr/bin/env bash
# Pool & Waterfall platform – start script (macOS / Linux)
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  if [ ! -d node_modules ]; then
    echo "First run: installing dependencies (needs internet once)…"
    npm install || exit 1
  fi
  echo "Starting on http://localhost:5173 …"
  npm run dev -- --open
elif command -v python3 >/dev/null 2>&1 && [ -f dist/index.html ]; then
  echo "Node.js not found – serving the pre-built app with Python on http://localhost:8080"
  ( sleep 1; (xdg-open http://localhost:8080 || open http://localhost:8080) >/dev/null 2>&1 ) &
  python3 -m http.server 8080 --directory dist
else
  echo "Please install Node.js 18+ from https://nodejs.org (or Python 3) and run this script again."
  exit 1
fi
