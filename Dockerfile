# One image with the chart engine (Python, Swiss Ephemeris) and the web app (Next.js).
# The engine listens only inside the container; the web app serves on $PORT and proxies /api to it.

FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build && cp -r public .next/standalone/ && cp -r .next/static .next/standalone/.next/

# The full Python image already has a compiler (for pyswisseph) and curl.
FROM python:3.13-bookworm AS engine
WORKDIR /engine
COPY engine/requirements.txt ./
RUN python -m venv /venv && /venv/bin/pip install --no-cache-dir "setuptools<70" wheel \
 && /venv/bin/pip install --no-cache-dir --no-build-isolation pyswisseph==2.10.3.2 \
 && /venv/bin/pip install --no-cache-dir -r requirements.txt
COPY engine/scripts ./scripts
RUN bash scripts/fetch_ephe.sh && bash scripts/fetch_voice.sh

FROM python:3.13-slim-bookworm
COPY --from=web /usr/local/bin/node /usr/local/bin/node
COPY --from=engine /venv /venv
WORKDIR /app
COPY engine/ ./engine/
COPY --from=engine /engine/ephe ./engine/ephe
COPY --from=engine /engine/voice ./engine/voice
COPY --from=web /web/.next/standalone ./web
COPY scripts/start.sh ./start.sh
ENV PORT=3000 \
    BV_DATA=/data \
    BV_CACHE_DIR=/data/cache \
    BV_PEOPLE_DIR=/data/people \
    BV_PROFILE_DIR=/data/profiles \
    NODE_ENV=production
VOLUME ["/data"]
EXPOSE 3000
CMD ["bash", "start.sh"]
