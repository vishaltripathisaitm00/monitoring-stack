# ==============================================================================
# 🛡️ MEGHADOOT OBSERVABILITY HUB - ENTERPRISE CONTAINER SPECIFICATION (Phase 2/3)
# Stage 1: build the PatternFly GUI.  Stage 2: FastAPI backend serving API + both GUIs.
# ==============================================================================
FROM node:22-slim AS gui
WORKDIR /gui
COPY frontend-pf/package.json frontend-pf/package-lock.json* ./
RUN npm install --no-audit --no-fund
COPY frontend-pf/ ./
RUN npm run build

FROM python:3.11-slim

LABEL maintainer="Vishal Tripathi <vishal.tripathi@sbi.co.in>" \
      description="State Bank of India — Meghadoot Observability Hub" \
      version="2.0.0"

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080 \
    MOH_MODE=mock

WORKDIR /app

# Install backend deps first (better layer caching)
COPY mos_hub/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir -r /app/requirements.txt

# Application code
COPY mos_hub/app.py /app/app.py
COPY mos_hub/notifications.py /app/notifications.py
COPY mos_hub/diagnostics.py /app/diagnostics.py
COPY mos_hub/ocp_facts.py /app/ocp_facts.py
COPY mos_hub/remediation.py /app/remediation.py
COPY mos_hub/connectors /app/connectors
COPY data_store /app/data_store

# Single enterprise PatternFly GUI (served at /) from the build stage
COPY --from=gui /gui/dist /app/frontend-pf/dist

# Non-root (OCP restricted SCC compatible)
RUN chmod -R 755 /app && chown -R 1001:0 /app
USER 1001

EXPOSE 8080

# Production server (uvicorn). Override MOH_MODE=live + backend env to federate real clusters.
ENTRYPOINT ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
