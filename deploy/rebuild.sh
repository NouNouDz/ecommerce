#!/usr/bin/env bash
set -Eeuo pipefail

# Safe sequential Docker rebuild script for low-memory VPS hosts.
# Ensures 2 GB swap exists, builds backend and web one at a time, and restarts services.

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$SCRIPT_DIR/.env"
COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"

if [[ ${EUID} -ne 0 ]]; then
  echo "ERROR: Run with sudo (e.g. sudo bash deploy/rebuild.sh)" >&2
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: Missing $ENV_FILE" >&2
  exit 1
fi

# Create 2G swap if none is currently active to avoid OOM crashes during Next.js build
if [[ -z "$(swapon --show --noheadings 2>/dev/null || true)" ]]; then
  echo "No active swap detected; creating 2 GB /swapfile..."
  if [[ ! -f /swapfile ]]; then
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile
    mkswap /swapfile
  fi
  swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab 2>/dev/null; then
    printf '/swapfile none swap sw 0 0\n' >> /etc/fstab
  fi
fi

export COMPOSE_PARALLEL_LIMIT=1
export DOCKER_BUILDKIT=1

compose=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")

# Ensure Mongo is running with bounded WiredTiger cache
"${compose[@]}" up -d mongo

echo "[1/4] Building backend image sequentially..."
"${compose[@]}" build backend

echo "[2/4] Temporarily stopping running web container to free RAM for Next.js build..."
"${compose[@]}" stop web >/dev/null 2>&1 || true

echo "[3/4] Building web image sequentially..."
"${compose[@]}" build web

echo "[4/4] Starting updated containers..."
if systemctl is-active --quiet nginx; then
  "${compose[@]}" up -d
else
  "${compose[@]}" --profile standalone up -d
fi

docker image prune -f >/dev/null 2>&1 || true
echo "VPS rebuild complete."
