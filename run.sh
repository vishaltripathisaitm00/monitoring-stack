#!/usr/bin/env bash
# Meghadoot Observability Hub — local launcher
# Usage:
#   ./run.sh            # Start everything: MOH on :8080 + ACS panel on :8081
#   MOH_MODE=live ./run.sh   # Same, but federate real OCP/Prometheus/Loki/Alertmanager
#   ./run.sh backend    # MOH backend only
#   ./run.sh acs        # ACS dashboard only on :8081
#   ./run.sh pf-dev     # PatternFly GUI dev server on :5174 (proxies /api -> :8080)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# ── release a port: kill whatever is listening, then wait until free ─────────
free_port() {
  local port="$1"
  local pids
  pids=$(lsof -ti :"$port" 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "  port $port in use (PID $pids) — releasing…"
    kill -9 $pids 2>/dev/null || true
    local i=0
    while lsof -ti :"$port" &>/dev/null; do
      sleep 0.3
      i=$((i+1))
      [ $i -ge 15 ] && { echo "  WARNING: port $port still busy after 4.5s"; break; }
    done
    echo "  port $port free"
  fi
}

start_acs() {
  free_port 8081
  echo "Meghadoot Shield engine -> http://localhost:8081/main/dashboard  (log: /tmp/moh_shield.log)"
  python "$ROOT/deployments/spa_server.py" &> /tmp/moh_shield.log &
  echo "  Shield PID: $!"
}

start_fleet() {
  free_port 8082
  echo "Meghadoot Fleet engine  -> http://localhost:8082/overview  (log: /tmp/moh_fleet.log)"
  python "$ROOT/deployments/acm_server.py" &> /tmp/moh_fleet.log &
  echo "  Fleet PID: $!"
}

start_moh() {
  free_port 8080
  echo "MOH hub (MOH_MODE=${MOH_MODE:-mock}) -> http://localhost:8080"
}

case "${1:-all}" in
  all)
    [ -d .venv ] || python3 -m venv .venv
    . .venv/bin/activate
    pip install -q -r mos_hub/requirements.txt
    start_acs
    start_fleet
    start_moh
    cd mos_hub && exec python app.py
    ;;
  backend)
    [ -d .venv ] || python3 -m venv .venv
    . .venv/bin/activate
    pip install -q -r mos_hub/requirements.txt
    start_moh
    cd mos_hub && exec python app.py
    ;;
  acs|shield)
    start_acs
    wait
    ;;
  fleet|acm)
    start_fleet
    wait
    ;;
  pf-dev)
    cd frontend-pf
    [ -d node_modules ] || npm install
    exec npm run dev
    ;;
  *)
    echo "unknown command: $1  (use: all | backend | shield | fleet | pf-dev)"; exit 1;;
esac
