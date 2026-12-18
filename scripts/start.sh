#!/usr/bin/env bash
# Starts the chart engine (private, port 8000) and the web app (public, $PORT). If either stops, the container stops.
set -euo pipefail
mkdir -p "$BV_CACHE_DIR" "$BV_PEOPLE_DIR" "$BV_PROFILE_DIR"
cd /app/engine
/venv/bin/uvicorn bv_engine.api:app --host 127.0.0.1 --port 8000 &
cd /app/web
HOSTNAME=0.0.0.0 node server.js &
wait -n
exit 1
