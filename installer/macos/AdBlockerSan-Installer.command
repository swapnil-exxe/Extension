#!/bin/bash
set -e

echo "=================================================="
echo "  Ad Blocker San — macOS Desktop Installer v1.0.3"
echo "=================================================="
echo ""
echo "Detecting installed browsers on macOS..."
for app in \
  "/Applications/Google Chrome.app" \
  "/Applications/Microsoft Edge.app" \
  "/Applications/Brave Browser.app" \
  "/Applications/Opera.app" \
  "/Applications/Firefox.app" \
  "/Applications/Safari.app"; do
  if [ -d "$app" ]; then
    echo "  [FOUND] $app"
  fi
done

echo ""
echo "Starting local Ad Blocker San Desktop Installer agent on http://127.0.0.1:47821..."
echo "Keep this window open while clicking 'Install Automatically' on the website."
echo ""

DIR="$(cd "$(dirname "$0")/.." && pwd)"
NODE_BIN="$(command -v node || echo /opt/homebrew/bin/node)"
if [ ! -x "$NODE_BIN" ]; then
  echo "Error: Node.js is required to run the local installer agent."
  exit 1
fi

exec "$NODE_BIN" "$DIR/src/local-agent.mjs"
