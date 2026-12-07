#!/bin/sh
# End-to-end smoke test through the ardia CLI (macOS).
#
# Reuses a dev server already listening on the test port, or starts one, opens a
# single background tab in a private Ardia browse session, runs
# e2e/ardia/smoke.js there, then closes only that session's tab.
#
# Usage: bun run test:e2e
#   E2E_PORT=5174    dev server port (default 5173)
#   E2E_BASE_URL=…   test an already-running site instead of starting one
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
SMOKE="$ROOT/e2e/ardia/smoke.js"
SESSION="e2e-smoke-$$"

if [ -n "${E2E_BASE_URL:-}" ]; then
  BASE_URL=${E2E_BASE_URL%/}
  MANAGE_SERVER=0
else
  PORT=${E2E_PORT:-5173}
  BASE_URL="http://127.0.0.1:$PORT"
  MANAGE_SERVER=1
fi

SERVER_PID=""
SERVER_LOG=""
TAB_OPEN=0

cleanup() {
  status=$?
  trap - EXIT INT TERM
  if [ "$TAB_OPEN" = 1 ]; then
    ardia browse --session "$SESSION" close >/dev/null 2>&1 || true
  fi
  if [ -n "$SERVER_PID" ]; then
    # `bun run dev` forks `vp dev` -> `node vite`; kill descendants first,
    # then the wrapper, and finally anything still listening on the port.
    pkill -TERM -P "$SERVER_PID" 2>/dev/null || true
    kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
  if [ "$MANAGE_SERVER" = 1 ] && command -v lsof >/dev/null 2>&1; then
    lsof -ti tcp:"$PORT" 2>/dev/null | xargs kill 2>/dev/null || true
  fi
  if [ -n "$SERVER_LOG" ]; then
    rm -f "$SERVER_LOG"
  fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

server_up() {
  curl -fsS --max-time 2 -o /dev/null "$BASE_URL/" 2>/dev/null
}

if ! command -v ardia >/dev/null 2>&1; then
  echo "ardia CLI not found." >&2
  echo 'Install it from Ardia on macOS (Settings > "Let the ardia command control Ardia"), then rerun.' >&2
  exit 2
fi
if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required to wait for the dev server." >&2
  exit 2
fi
if [ ! -f "$SMOKE" ]; then
  echo "Missing $SMOKE." >&2
  exit 1
fi

if server_up; then
  echo "Using the server already at $BASE_URL"
elif [ "$MANAGE_SERVER" = 1 ]; then
  SERVER_LOG=$(mktemp "${TMPDIR:-/tmp}/music-companion-e2e.XXXXXX")
  echo "Starting the dev server at $BASE_URL"
  (
    cd "$ROOT"
    exec bun run dev --port "$PORT" --strictPort --host 127.0.0.1
  ) >"$SERVER_LOG" 2>&1 &
  SERVER_PID=$!

  attempts=0
  while ! server_up; do
    attempts=$((attempts + 1))
    if ! kill -0 "$SERVER_PID" 2>/dev/null; then
      echo "The dev server exited before it was ready:" >&2
      tail -n 40 "$SERVER_LOG" >&2 || true
      exit 1
    fi
    if [ "$attempts" -ge 60 ]; then
      echo "The dev server was not ready after 60s:" >&2
      tail -n 40 "$SERVER_LOG" >&2 || true
      exit 1
    fi
    sleep 1
  done
  echo "Dev server ready"
else
  echo "Nothing is listening at $BASE_URL." >&2
  echo "Start the site there first, or unset E2E_BASE_URL to let this script start it." >&2
  exit 1
fi

echo "Opening $BASE_URL/ in Ardia (session $SESSION)"
TAB_OPEN=1
ardia browse --session "$SESSION" open "$BASE_URL/"

# `open` resolves on load; this waits for the first render before asserting.
ardia browse --session "$SESSION" wait --fn "Boolean(document.querySelector('main .hero h1'))" --timeout 15000

echo "Running e2e/ardia/smoke.js"
ardia browse --session "$SESSION" eval --stdin <"$SMOKE"

echo "Closing the test tab"
ardia browse --session "$SESSION" close
TAB_OPEN=0

echo "E2E smoke passed"
