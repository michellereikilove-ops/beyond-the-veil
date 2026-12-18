#!/usr/bin/env bash
# Starts the chart engine (private, 127.0.0.1:8000) and the web app (public, $PORT).
# The web app starts once the engine answers. If either stops, the container stops and Docker restarts it.
set -euo pipefail
mkdir -p "$BV_CACHE_DIR" "$BV_PEOPLE_DIR" "$BV_PROFILE_DIR"
cd /app/engine
/venv/bin/uvicorn bv_engine.api:app --host 127.0.0.1 --port 8000 &
engine=$!
for i in $(seq 1 60); do
  if /venv/bin/python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/profile', timeout=2)" 2>/dev/null; then
    echo "Chart engine is ready"; break
  fi
  if ! kill -0 "$engine" 2>/dev/null; then echo "Chart engine stopped while starting (see the lines above)"; exit 1; fi
  sleep 1
done
cd /app/web
HOSTNAME=0.0.0.0 node server.js &
wait -n
exit 1
