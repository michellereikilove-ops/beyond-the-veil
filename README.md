# BEYONDtheVEIL

A private astrology companion: your natal chart, today's sky over it, and a daily
reading of the day's energy. Western (tropical, Placidus) by default, with a Vedic
toggle (sidereal Lahiri, whole-sign houses, nakshatras, Vimshottari dasha).

Built so far:
- **Milestone 1**: the chart engine and the **Today** screen.
- **Milestone 2**: the **Chart** screen (Western wheel or Vedic North Indian chart, placements,
  current dasha, today's sky as an overlay) and **Synastry** (add people, inter-aspects, their
  planets in your houses, Vedic Ashtakoota score, and a reading for the two of you).
- **Milestone 3**: the **Calendar** (Week rows with a "Plan this week" summary, Month grid with
  colored event dots and retrograde bars) and the **Forecast** (Month overview with a theme word,
  and your personal year from birthday to birthday on a timeline).
- **Milestone 4**: the **Guide** (what each planet and house means, with Western and Vedic notes,
  and an "In your chart" line computed from your natal chart: sign, house, nakshatra, dignity,
  planets in each house and where its ruler sits).

```
engine/   Python chart engine (Swiss Ephemeris via pyswisseph) + FastAPI + daily reading writer
web/      Next.js app (Today, Chart, Synastry, Calendar, Forecast, Guide)
```

## Run it

You need Python 3.11+ and Node 20+.

```bash
# 1. Engine
python3 -m venv .venv && . .venv/bin/activate
pip install "setuptools<70" wheel
pip install --no-build-isolation pyswisseph==2.10.3.2
pip install -r engine/requirements.txt
engine/scripts/fetch_ephe.sh          # Swiss Ephemeris data files (1800-2400 AD)
cd engine && uvicorn bv_engine.api:app --port 8000

# 2. Web app (second terminal)
cd web && npm install && npm run dev  # http://localhost:3000
```

Add `?date=2026-12-17` to the address to read any day.

### Claude-written readings

Without credentials the engine writes the reading from a built-in template, so
everything works offline. To have Claude (`claude-opus-5-5`) write the Word,
Today's summary, Story, aspect notes and practice, sign in once with
`ant auth login` (or set `ANTHROPIC_API_KEY` in the engine's environment) and
restart the engine. Each day's reading is cached in `engine/cache/`, so Claude
is called once per day and tradition.

Rules the code enforces on every reading (Claude or template):
- the **Word** is one capitalized word;
- the **Quote** is picked by id from the verified library in
  `engine/bv_engine/reading/quotes.json` and is never written by the model;
- the **Story** has no digits, degrees or orbs;
- no "for entertainment" or "not advice" disclaimers;
- aspect notes only for aspects the engine actually computed.

## People for synastry

People you add are stored as JSON files in `engine/people/` on the engine's machine (not in
git). Birth places are searched offline in the bundled GeoNames list of towns with 5,000+
people; for smaller places, enter latitude, longitude and time zone. With an unknown birth
time the engine uses noon and leaves out that person's Ascendant and houses.

The Ashtakoota tables are traditionally read with one person as groom and one as bride. The
app doesn't assume anyone's gender, so the directional kootas (Varna, Vashya, Gana) are
scored both ways and averaged.

## Birth data

`engine/profiles/kat.json`. The birth time is local clock time and converted to
UTC with the IANA time zone database. On 25 Sept 1990 Missouri was on Central
Daylight Time, so 5:20 PM = 22:20 UTC (Aquarius rising). If the time was really
Central Standard Time, pick "Standard" under "The clock at birth showed" on the
birth-data screen (`/welcome/setup`), which saves `"utc_offset": "-06:00"`
(Pisces rising).

The birth-data screen saves to `engine/profiles/<name>.local.json`, which is
gitignored and wins over the committed file.

Times on the Today screen are shown in the profile's time zone; set
`BV_DISPLAY_TZ` (for example `America/New_York`) to change it.

## How a day is computed

1. Natal chart: planets, Ascendant, MC, house cusps (Placidus or whole sign).
2. Today's planets (at local noon) placed in your natal houses.
3. Aspects (conjunction, sextile, square, trine, opposition) from today's planets
   to natal planets and angles, plus sky-to-sky aspects. For each, the engine
   finds when it comes into orb, when it is exact (every pass, retrogrades
   included) and when it ends, and labels the span Hours / Days / Weeks / Months.
4. Scoring picks the key aspects (always including the Moon's strongest contact).
5. The Moon: phase, sign, ingress, void of course; nakshatra in Vedic mode.
6. The writer turns the facts into the reading, and code checks it.

Vedic mode uses the seven classical grahas plus Rahu and Ketu (true node).

## How the Calendar and Forecast are computed

Every event is timed to the minute by bisection on Swiss Ephemeris positions
(`engine/bv_engine/events.py`):

- **Stations** (speed changes sign) and retrograde periods with their full start and end.
- **Lunations** (New, First Quarter, Full, Last Quarter) with the natal house they fall in;
  **eclipses** from Swiss Ephemeris' eclipse search, matched to their lunation.
- **Ingresses** of Sun to Pluto (Vedic: Sun to Saturn plus Rahu/Ketu, with Sankranti names).
- **Void-of-course Moon** windows of two hours or more (Western only).
- **Exact transits** to natal Sun, Moon, angles and personal planets, and major aspects in the sky.

The month forecast adds slow transits in orb during the month. The personal year runs
from one solar return to the next (return Ascendant cast for the birthplace) and lists
outer-planet transits (grouped across retrograde passes), eclipses, Jupiter and Saturn
stations and ingresses, Mercury retrograde periods, and in Vedic mode the dasha periods
that begin. The theme word and overview paragraph are written by Claude when a key is set,
otherwise by the template writer. Forecasts are cached in `engine/cache/`.

## Run it on your own computer (Windows, Mac or Linux)

Needs Docker Desktop and Git. The repository is private, so Git signs you in
to GitHub in the browser the first time. In PowerShell:

```powershell
winget install --id Git.Git -e     # skip if Git is already installed; then reopen PowerShell
cd $HOME
git clone https://github.com/michellereikilove-ops/beyond-the-veil.git
cd beyond-the-veil
copy .env.example .env
notepad .env      # add your ANTHROPIC_API_KEY and a password, then save
docker compose up -d --build
```

Open http://localhost:3000. The first build takes several minutes. To update
later: `git pull` then `docker compose up -d --build` in that folder.
Birth-data changes, people and cached readings live in a Docker volume, so
they survive updates. `.env` is gitignored and stays on your computer.

The app only listens on this computer (`127.0.0.1`). With `BV_PASSWORD` set,
every page asks for the password once per browser.

(`home/docker-compose.yml` builds straight from GitHub without a clone; it
only works while the repository is public.)

## Journal, notifications, widgets, narrator

- **Journal** (`/journal`): reflections written on Today are saved in this
  browser (localStorage) with the day's Word and its main transits, and can be
  filtered (New Moons, Full Moons, retrogrades, planet days) or exported as JSON.
- **Notifications** (`/settings`): `GET /api/alerts` lists the day's possible
  alerts (morning Word, station tomorrow, void Moon, exact personal transit,
  New/Full Moon). The app keeps at most 3 a day, moves anything before 7 AM to
  7 AM and skips 10 PM to 7 AM. They are shown by the browser while the app is
  open or installed; true push when the app is closed needs a hosted push
  server or the app-store build.
- **Widgets**: `GET /api/widget` feeds the small and medium widget previews.
  Real home and lock screen widgets come with the app-store packaging.
- **Narrator**: Selene, Aurora and Nyx are pace and pitch settings on the
  device's own speech voices (pick the exact voice in Settings), until a cloud
  voice is chosen.

## Tests

```bash
cd engine && python -m pytest -q
```

## License

AGPL-3.0-or-later, because Swiss Ephemeris is used under its AGPL option.
A Swiss Ephemeris professional license can replace this before any public,
closed-source release.
