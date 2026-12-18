#!/usr/bin/env bash
# Downloads the Swiss Ephemeris data files (planets, Moon, asteroids, 1800-2400 AD)
# from the official Swiss Ephemeris repository into engine/ephe/.
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)/ephe"
mkdir -p "$DIR"
BASE="https://raw.githubusercontent.com/aloistr/swisseph/master/ephe"
for f in sepl_18.se1 semo_18.se1 seas_18.se1; do
  if [ ! -s "$DIR/$f" ]; then
    echo "Fetching $f"
    curl -sSfL "$BASE/$f" -o "$DIR/$f"
  fi
done
echo "Ephemeris files ready in $DIR"
