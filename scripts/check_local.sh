#!/bin/bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_PORT=8011
HEALTH_URL="http://127.0.0.1:${BACKEND_PORT}/health"
BUNDLED_NODE_BIN="/Users/rniranjan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"

pass() {
  echo "[PASS] $1"
}

warn() {
  echo "[WARN] $1"
}

if [ -x "${BACKEND_DIR}/.venv/bin/python" ]; then
  PYTHON_VERSION="$(${BACKEND_DIR}/.venv/bin/python --version 2>&1)"
  pass "Backend venv found (${PYTHON_VERSION})"
else
  warn "Backend venv missing at backend/.venv"
fi

if [ -f "${BACKEND_DIR}/.env" ]; then
  pass "backend/.env exists"
else
  warn "backend/.env is missing"
fi

if [ -d "${FRONTEND_DIR}/node_modules" ]; then
  pass "frontend/node_modules exists"
else
  warn "frontend/node_modules is missing. Run npm install in frontend/."
fi

if [ -x "${BUNDLED_NODE_BIN}" ]; then
  pass "Bundled Node.js runtime is available"
elif command -v node >/dev/null 2>&1 && node --version >/dev/null 2>&1; then
  pass "System Node.js runtime is available"
else
  warn "No working Node.js runtime found"
fi

if command -v curl >/dev/null 2>&1; then
  if curl -fsS "${HEALTH_URL}" >/dev/null 2>&1; then
    pass "Backend health is reachable at ${HEALTH_URL}"
  else
    warn "Backend health is not reachable at ${HEALTH_URL}"
  fi
else
  warn "curl is not available, so backend health could not be checked"
fi
