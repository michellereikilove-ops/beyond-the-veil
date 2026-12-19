#!/usr/bin/env bash
# Downloads the narrator voice model (Kokoro v1.0, Apache-2.0, ~350 MB) into engine/voice/.
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)/voice"
mkdir -p "$DIR"
BASE="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0"
for f in kokoro-v1.0.onnx voices-v1.0.bin; do
  if [ ! -s "$DIR/$f" ]; then
    echo "Fetching $f"
    curl -sSfL "$BASE/$f" -o "$DIR/$f.part" && mv "$DIR/$f.part" "$DIR/$f"
  fi
done
echo "Narrator voice ready in $DIR"
