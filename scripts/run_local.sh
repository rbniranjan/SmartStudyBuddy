#!/bin/bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
BACKEND_PORT=8011
FRONTEND_PORT=5173
BUNDLED_NODE_BIN="/Users/rniranjan/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node"

BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  local exit_code=$?

  echo
  echo "Stopping Smart Study Buddy local services..."

  if [ -n "${BACKEND_PID}" ] && kill -0 "${BACKEND_PID}" 2>/dev/null; then
    kill "${BACKEND_PID}" 2>/dev/null || true
    wait "${BACKEND_PID}" 2>/dev/null || true
  fi

  if [ -n "${FRONTEND_PID}" ] && kill -0 "${FRONTEND_PID}" 2>/dev/null; then
    kill "${FRONTEND_PID}" 2>/dev/null || true
    wait "${FRONTEND_PID}" 2>/dev/null || true
  fi

  exit "${exit_code}"
}

require_path() {
  local target_path="$1"
  local label="$2"

  if [ ! -e "${target_path}" ]; then
    echo "Missing ${label}: ${target_path}"
    exit 1
  fi
}

resolve_node_bin() {
  if [ -x "${BUNDLED_NODE_BIN}" ]; then
    echo "${BUNDLED_NODE_BIN}"
    return 0
  fi

  if command -v node >/dev/null 2>&1 && node --version >/dev/null 2>&1; then
    command -v node
    return 0
  fi

  echo "No working Node.js runtime found. Install Node.js or use the bundled Codex runtime." >&2
  exit 1
}

trap cleanup INT TERM EXIT

require_path "${BACKEND_DIR}/.venv" "backend virtual environment"
require_path "${BACKEND_DIR}/.env" "backend .env file"
require_path "${FRONTEND_DIR}/node_modules" "frontend node_modules"
require_path "${FRONTEND_DIR}/node_modules/vite/bin/vite.js" "frontend Vite runtime"

FRONTEND_NODE_BIN="$(resolve_node_bin)"

echo "Starting Smart Study Buddy locally..."
echo "Backend:  http://127.0.0.1:${BACKEND_PORT}"
echo "Health:   http://127.0.0.1:${BACKEND_PORT}/health"
echo "Frontend: http://localhost:${FRONTEND_PORT}"
echo

(
  cd "${BACKEND_DIR}"
  source .venv/bin/activate
  uvicorn app.main:app --port "${BACKEND_PORT}"
) &
BACKEND_PID=$!

(
  cd "${FRONTEND_DIR}"
  "${FRONTEND_NODE_BIN}" ./node_modules/vite/bin/vite.js --host localhost --port "${FRONTEND_PORT}"
) &
FRONTEND_PID=$!

wait "${BACKEND_PID}" "${FRONTEND_PID}"
