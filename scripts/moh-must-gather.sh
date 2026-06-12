#!/usr/bin/env bash
# moh-must-gather.sh — collect a REDACTED diagnostics bundle for the Meghadoot
# Observability Hub itself (for support tickets / post-incident review).
#
# Captures: API health + provider mode, channel/remediation config (booleans only),
# fleet + alerts + events snapshots, and data_store with secrets stripped.
# Never includes tokens, passwords, SMTP/Twilio/AAP credentials.
#
# Usage: ./scripts/moh-must-gather.sh [http://host:8080] [output-dir]
set -euo pipefail
BASE="${1:-http://localhost:8080}"
OUT="${2:-moh-must-gather-$(date +%Y%m%d-%H%M%S)}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$OUT/api" "$OUT/data_store"

echo "[*] MOH must-gather -> $OUT  (target: $BASE)"

# 1. API snapshots (these endpoints are already redaction-aware)
for ep in health notifications/status remediation/status fleet alerts events \
          operators certificates disconnected binaries; do
  fn="${ep//\//_}"
  curl -fsS "$BASE/api/v1/$ep" -o "$OUT/api/$fn.json" 2>/dev/null \
    && echo "    captured /api/v1/$ep" || echo "    (skip /api/v1/$ep — unreachable)"
done

# 2. data_store with secrets stripped (defence in depth even if API redaction is off)
if [ -d "$ROOT/data_store" ]; then
  for f in "$ROOT"/data_store/*.json; do
    [ -e "$f" ] || continue
    python3 - "$f" "$OUT/data_store/$(basename "$f")" <<'PY'
import json, sys
SECRET = ("token", "pass_key", "key", "password", "secret")
def scrub(o):
    if isinstance(o, dict):
        return {k: ("***REDACTED***" if any(s in k.lower() for s in SECRET) and v else scrub(v)) for k, v in o.items()}
    if isinstance(o, list):
        return [scrub(x) for x in o]
    return o
src, dst = sys.argv[1], sys.argv[2]
try:
    json.dump(scrub(json.load(open(src))), open(dst, "w"), indent=2)
except Exception as e:
    open(dst, "w").write(f"// could not parse: {e}")
PY
  done
  echo "    captured data_store (redacted)"
fi

# 3. environment summary (names only — never values)
env | grep -oE '^MOH_[A-Z_]+' | sort > "$OUT/moh-env-keys.txt" || true

# 4. versions
{ echo "date: $(date -u +%FT%TZ)"; echo "python: $(python3 --version 2>&1)"; } > "$OUT/meta.txt"

tar -czf "$OUT.tar.gz" "$OUT" && rm -rf "$OUT"
echo "[*] Done -> $OUT.tar.gz  (review before sharing; secrets are stripped)"
