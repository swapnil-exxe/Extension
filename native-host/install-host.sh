#!/bin/bash
set -e

DIR="$(cd "$(dirname "$0")" && pwd)"
HOST_NAME="com.adblockersan.ocr"
HOST_SCRIPT="$DIR/ocr_host.sh"
chmod +x "$HOST_SCRIPT" "$DIR/ocr_host.js"

# Collect allowed extension origins:
# 1) Optional extension ID passed as $1
# 2) Published Microsoft Edge Store CRX ID
# 3) Any unpacked "Ad Blocker San" extension IDs found in local Chrome/Edge/Brave Preferences
ORIGINS=('"chrome-extension://bgcclghofegdfifebekhcnnkajoobddf/"')

if [ -n "$1" ]; then
  ORIGINS+=("\"chrome-extension://$1/\"")
fi

# Auto-discover local unpacked extension IDs matching this repo's extension path
EXT_PATH="$(cd "$DIR/../extension" && pwd)"
DISCOVERED_IDS=$(python3 - <<PYEOF 2>/dev/null || true
import glob, json, os
ext_path = os.path.realpath("$EXT_PATH")
patterns = [
    os.path.expanduser("~/Library/Application Support/Google/Chrome/*/Preferences"),
    os.path.expanduser("~/Library/Application Support/Microsoft Edge/*/Preferences"),
    os.path.expanduser("~/Library/Application Support/BraveSoftware/Brave-Browser/*/Preferences"),
]
ids = set()
for pat in patterns:
    for pref_file in glob.glob(pat):
        try:
            with open(pref_file, "r", encoding="utf-8") as f:
                data = json.load(f)
            settings = data.get("extensions", {}).get("settings", {})
            for ext_id, info in settings.items():
                if isinstance(info, dict):
                    p = info.get("path", "")
                    if p and os.path.realpath(p) == ext_path:
                        ids.add(ext_id)
        except Exception:
            pass
for eid in sorted(ids):
    print(eid)
PYEOF
)

for eid in $DISCOVERED_IDS; do
  ORIGINS+=("\"chrome-extension://$eid/\"")
done

# Deduplicate origins
UNIQUE_ORIGINS=$(printf '%s\n' "${ORIGINS[@]}" | awk '!seen[$0]++' | paste -sd ',' -)

MANIFEST_JSON=$(cat <<EOF
{
  "name": "$HOST_NAME",
  "description": "Ad Blocker San Local Tesseract 5.5.5 OCR Native Host",
  "path": "$HOST_SCRIPT",
  "type": "stdio",
  "allowed_origins": [$UNIQUE_ORIGINS]
}
EOF
)

TARGET_DIRS=(
  "$HOME/Library/Application Support/Google/Chrome/NativeMessagingHosts"
  "$HOME/Library/Application Support/Microsoft Edge/NativeMessagingHosts"
  "$HOME/Library/Application Support/BraveSoftware/Brave-Browser/NativeMessagingHosts"
)

for tdir in "${TARGET_DIRS[@]}"; do
  mkdir -p "$tdir"
  printf '%s\n' "$MANIFEST_JSON" > "$tdir/$HOST_NAME.json"
  echo "Installed native host manifest: $tdir/$HOST_NAME.json"
done

echo "Done! Allowed origins: [$UNIQUE_ORIGINS]"
