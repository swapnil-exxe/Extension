#!/bin/bash
# Wrapper script for Chrome Native Messaging on macOS (Chrome launches native hosts with minimal PATH)
DIR="$(cd "$(dirname "$0")" && pwd)"

NODE_BIN=""
for candidate in \
  "$(command -v node 2>/dev/null)" \
  "/opt/homebrew/bin/node" \
  "/usr/local/bin/node" \
  "$HOME/.nvm/versions/node/"*/bin/node; do
  if [ -n "$candidate" ] && [ -x "$candidate" ]; then
    NODE_BIN="$candidate"
  fi
done

if [ -z "$NODE_BIN" ]; then
  echo '{"ok":false,"error":"Node.js runtime not found for Native OCR host"}' >&2
  exit 1
fi

export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"
exec "$NODE_BIN" "$DIR/ocr_host.js"
