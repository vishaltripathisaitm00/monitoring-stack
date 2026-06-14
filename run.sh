#!/usr/bin/env bash
# Meghadoot Observability Hub — local launcher
# Usage:
#   ./run.sh            # Start everything: MOH on :8080 + ACS panel on :8081
#   MOH_MODE=live ./run.sh   # Same, but federate real OCP/Prometheus/Loki/Alertmanager
#   ./run.sh backend    # MOH backend only
#   ./run.sh acs        # ACS dashboard only on :8081
#   ./run.sh pf-dev     # PatternFly GUI dev server on :5174 (proxies /api -> :8080)
#   ./run.sh stop       # Stop all running Meghadoot processes
#   ./run.sh status     # Check status of all running components

set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"

# Ports used by MOH and its mock/federated services
PORTS=(8080 8081 8082 3000 3001 3002 3003 3004 3005 5174)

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
      sleep 0.2
      i=$((i+1))
      [ $i -ge 15 ] && { echo "  WARNING: port $port still busy after 3s"; break; }
    done
    echo "  port $port free"
  fi
}

# Ensure virtual environment is set up and activated
setup_venv() {
  if [ ! -d ".venv" ]; then
    echo "Creating python virtual environment in .venv..."
    python3 -m venv .venv
  fi
  . .venv/bin/activate
  echo "Installing/verifying backend dependencies..."
  pip install -q -r mos_hub/requirements.txt
}

# Ensure frontend is built
build_frontend() {
  if [ ! -d "frontend-pf/dist" ] || [ ! -f "frontend-pf/dist/index.html" ]; then
    echo "frontend-pf/dist not found. Installing npm dependencies and building frontend..."
    cd frontend-pf
    [ -d node_modules ] || npm install
    npm run build
    cd "$ROOT"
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

start_grafana() {
  free_port 3000
  echo "Meghadoot Grafana       -> http://localhost:3000  (log: /tmp/moh_grafana.log)"
  python "$ROOT/deployments/grafana_server.py" &> /tmp/moh_grafana.log &
}

start_quay() {
  free_port 3001
  echo "Meghadoot Quay          -> http://localhost:3001  (log: /tmp/moh_quay.log)"
  python "$ROOT/deployments/quay_server.py" &> /tmp/moh_quay.log &
}

start_kiali() {
  free_port 3002
  echo "Meghadoot Kiali         -> http://localhost:3002  (log: /tmp/moh_kiali.log)"
  python "$ROOT/deployments/kiali_server.py" &> /tmp/moh_kiali.log &
}

start_perses() {
  free_port 3003
  echo "Meghadoot Perses        -> http://localhost:3003  (log: /tmp/moh_perses.log)"
  python "$ROOT/deployments/perses_server.py" &> /tmp/moh_perses.log &
}

start_loki_tempo() {
  free_port 3004
  echo "Meghadoot Loki/Tempo    -> http://localhost:3004  (log: /tmp/moh_loki_tempo.log)"
  python "$ROOT/deployments/loki_tempo_server.py" &> /tmp/moh_loki_tempo.log &
}

start_openshift() {
  free_port 3005
  echo "OpenShift Web Console   -> http://localhost:3005  (log: /tmp/moh_openshift.log)"
  python "$ROOT/deployments/openshift_server.py" &> /tmp/moh_openshift.log &
}

start_moh() {
  free_port 8080
  echo "MOH hub (MOH_MODE=${MOH_MODE:-mock}) -> http://localhost:8080"
}

stop_all() {
  echo "Stopping all Meghadoot processes..."
  for port in "${PORTS[@]}"; do
    local pids
    pids=$(lsof -ti :"$port" 2>/dev/null || true)
    if [ -n "$pids" ]; then
      echo "  Stopping process on port $port (PID $pids)..."
      kill -9 $pids 2>/dev/null || true
    fi
  done
  echo "All processes stopped."
}

show_status() {
  echo "Meghadoot Component Status:"
  echo "---------------------------"
  printf "%-25s %-10s %-10s %-30s\n" "Component" "Port" "Status" "URL"
  
  local names=(
    "MOH backend/app" "Meghadoot Shield" "Meghadoot Fleet" "Meghadoot Grafana" 
    "Meghadoot Quay" "Meghadoot Kiali" "Meghadoot Perses" "Meghadoot Loki/Tempo"
    "OpenShift Console" "PatternFly Dev Server"
  )
  
  for i in "${!PORTS[@]}"; do
    local port="${PORTS[$i]}"
    local name="${names[$i]}"
    local pids
    pids=$(lsof -ti :"$port" 2>/dev/null || true)
    if [ -n "$pids" ]; then
      local url="http://localhost:$port"
      if [ "$port" -eq 8081 ]; then url="$url/main/dashboard"; fi
      if [ "$port" -eq 8082 ]; then url="$url/overview"; fi
      printf "%-25s %-10s \e[32m%-10s\e[0m %-30s\n" "$name" "$port" "RUNNING" "$url"
    else
      printf "%-25s %-10s \e[31m%-10s\e[0m %-30s\n" "$name" "$port" "DOWN" "-"
    fi
  done
}

case "${1:-all}" in
  all)
    setup_venv
    build_frontend
    start_acs
    start_fleet
    start_grafana
    start_quay
    start_kiali
    start_perses
    start_loki_tempo
    start_openshift
    start_moh
    cd mos_hub && exec python app.py
    ;;
  backend)
    setup_venv
    build_frontend
    start_moh
    cd mos_hub && exec python app.py
    ;;
  acs|shield)
    setup_venv
    start_acs
    wait
    ;;
  fleet|acm)
    setup_venv
    start_fleet
    wait
    ;;
  openshift|ocp)
    start_openshift
    wait
    ;;
  pf-dev)
    free_port 5174
    cd frontend-pf
    [ -d node_modules ] || npm install
    exec npm run dev
    ;;
  stop)
    stop_all
    ;;
  status)
    show_status
    ;;
  *)
    echo "unknown command: $1  (use: all | backend | shield | fleet | openshift | pf-dev | stop | status)"; exit 1;;
esac
