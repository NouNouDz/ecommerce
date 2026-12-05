#!/usr/bin/env bash
set -Eeuo pipefail

readonly INSTALL_DIR=/opt/ecommerce
readonly REPO_URL="${REPO_URL:-https://github.com/NouNouDz/ecommerce.git}"

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

[[ ${EUID} -eq 0 ]] || fail "Run this installer as root (for example, with sudo)."
[[ -r /dev/tty && -w /dev/tty ]] || fail "Run this command from an interactive terminal."
[[ -r /etc/os-release ]] || fail "Cannot identify this operating system."

source /etc/os-release
case "${ID:-}" in
  ubuntu|debian) ;;
  *) fail "This installer supports Ubuntu and Debian only." ;;
esac
[[ -n "${VERSION_CODENAME:-}" ]] || fail "The OS release codename is unavailable."
HOST_NGINX_ACTIVE=false
if systemctl is-active --quiet nginx; then
  HOST_NGINX_ACTIVE=true
fi

DOMAIN="${DOMAIN:-}"
if [[ -z "$DOMAIN" ]]; then
  read -r -p "Store domain (DNS must point to this VPS): " DOMAIN < /dev/tty
fi
[[ "$DOMAIN" =~ ^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$ ]] \
  || fail "Enter a valid DNS hostname, such as shop.example.com."
DOMAIN="${DOMAIN,,}"

LETSENCRYPT_EMAIL="${LETSENCRYPT_EMAIL:-}"
if [[ -z "$LETSENCRYPT_EMAIL" ]]; then
  read -r -p "Email for TLS certificate expiry notices: " LETSENCRYPT_EMAIL < /dev/tty
fi
[[ "$LETSENCRYPT_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] \
  || fail "Enter a valid email address."

if [[ -e "$INSTALL_DIR" && ! -d "$INSTALL_DIR/.git" ]]; then
  fail "$INSTALL_DIR already exists and is not a Git checkout; move it aside before continuing."
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl git gnupg openssl certbot python3-certbot-nginx

install -m 0755 -d /etc/apt/keyrings
curl -fsSL "https://download.docker.com/linux/${ID}/gpg" \
  -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
printf 'deb [arch=%s signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/%s %s stable\n' \
  "$(dpkg --print-architecture)" "$ID" "$VERSION_CODENAME" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl daemon-reload
systemctl enable docker.socket docker.service
if ! systemctl is-active --quiet docker.socket || ! systemctl is-active --quiet docker.service; then
  systemctl reset-failed docker.socket docker.service
  systemctl restart docker.socket
  systemctl start docker.service
fi

if [[ -d "$INSTALL_DIR/.git" ]]; then
  git -C "$INSTALL_DIR" pull --ff-only
else
  git clone --depth 1 "$REPO_URL" "$INSTALL_DIR"
fi

readonly DEPLOY_DIR="$INSTALL_DIR/deploy"
[[ -f "$DEPLOY_DIR/docker-compose.yml" && -f "$DEPLOY_DIR/nginx.conf" ]] \
  || fail "The repository does not contain the expected deployment files."

read_config() {
  awk -v key="$1" 'index($0, key "=") == 1 { print substr($0, length(key) + 2); exit }' "$2"
}

if [[ -f "$DEPLOY_DIR/.env" ]]; then
  CONFIG_DOMAIN="$(read_config DOMAIN "$DEPLOY_DIR/.env")"
  [[ "$CONFIG_DOMAIN" == "$DOMAIN" ]] \
    || fail "This checkout is configured for ${CONFIG_DOMAIN}; use that domain or update deploy/.env manually."
  ADMIN_EMAIL="$(read_config ADMIN_EMAIL "$DEPLOY_DIR/.env")"
  JWT_SECRET="$(read_config JWT_SECRET "$DEPLOY_DIR/.env")"
  ADMIN_PASSWORD="$(read_config ADMIN_PASSWORD "$DEPLOY_DIR/.env")"
  [[ "$JWT_SECRET" =~ ^[a-f0-9]{64}$ && "$ADMIN_PASSWORD" =~ ^[a-f0-9]{36}$ ]] \
    || fail "Existing deploy/.env secrets are not in the expected generated format; refusing to replace them."
  [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] \
    || fail "Existing deploy/.env has an invalid admin email."
else
  ADMIN_EMAIL="${ADMIN_EMAIL:-}"
  if [[ -z "$ADMIN_EMAIL" ]]; then
    read -r -p "Store admin login email: " ADMIN_EMAIL < /dev/tty
  fi
  [[ "$ADMIN_EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] \
    || fail "Enter a valid admin email address."

  umask 077
  JWT_SECRET="$(openssl rand -hex 32)"
  ADMIN_PASSWORD="$(openssl rand -hex 18)"
  cat > "$DEPLOY_DIR/.env" <<EOF
DOMAIN=${DOMAIN}
PUBLIC_API_URL=https://${DOMAIN}
CORS_ORIGINS=https://${DOMAIN}
JWT_SECRET=${JWT_SECRET}
ADMIN_EMAIL=${ADMIN_EMAIL}
ADMIN_PASSWORD=${ADMIN_PASSWORD}
SATIM_ENABLED=false
SATIM_API_URL=
SATIM_USERNAME=
SATIM_PASSWORD=
SATIM_TERMINAL_ID=
SATIM_RETURN_URL=
SATIM_FAIL_URL=
EOF
  chmod 600 "$DEPLOY_DIR/.env"
fi

if command -v ufw >/dev/null 2>&1 && ufw status | grep -q '^Status: active'; then
  ufw allow 80/tcp
  ufw allow 443/tcp
fi

if [[ "$HOST_NGINX_ACTIVE" == true ]]; then
  if [[ ! -s "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" || ! -s "/etc/letsencrypt/live/$DOMAIN/privkey.pem" ]]; then
    certbot --nginx --non-interactive --agree-tos --keep-until-expiring \
      --email "$LETSENCRYPT_EMAIL" --domain "$DOMAIN" --domain "www.$DOMAIN"
  fi
else
  certbot certonly --standalone --non-interactive --agree-tos --keep-until-expiring \
    --email "$LETSENCRYPT_EMAIL" --domain "$DOMAIN"
fi

ensure_swap() {
  if [[ -n "$(swapon --show --noheadings 2>/dev/null || true)" ]]; then
    return 0
  fi
  if [[ ! -f /swapfile ]]; then
    fallocate -l 2G /swapfile 2>/dev/null || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
    chmod 600 /swapfile
    mkswap /swapfile
  fi
  swapon /swapfile || true
  if ! grep -q '^/swapfile ' /etc/fstab 2>/dev/null; then
    printf '/swapfile none swap sw 0 0\n' >> /etc/fstab
  fi
}

ensure_swap

export COMPOSE_PARALLEL_LIMIT=1
compose=(docker compose --env-file "$DEPLOY_DIR/.env" -f "$DEPLOY_DIR/docker-compose.yml")
"${compose[@]}" up -d mongo
"${compose[@]}" up -d --wait --wait-timeout 120 mongo
"${compose[@]}" build backend
if [[ ! -f "$INSTALL_DIR/.setup-seeded" ]]; then
  "${compose[@]}" run --rm backend node dist/scripts/seed.js
  touch "$INSTALL_DIR/.setup-seeded"
fi
"${compose[@]}" build web
if [[ "$HOST_NGINX_ACTIVE" == true ]]; then
  "${compose[@]}" up -d
  "$DEPLOY_DIR/configure-host-nginx.sh"
else
  "${compose[@]}" --profile standalone up -d
fi

install -m 0755 -d /etc/letsencrypt/renewal-hooks/deploy
cat > /etc/letsencrypt/renewal-hooks/deploy/ecommerce-nginx-reload <<'HOOK'
#!/bin/sh
set -eu
if systemctl is-active --quiet nginx; then
  systemctl reload nginx
else
  /usr/bin/docker compose --env-file /opt/ecommerce/deploy/.env -f /opt/ecommerce/deploy/docker-compose.yml exec -T nginx nginx -s reload
fi
HOOK
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/ecommerce-nginx-reload
systemctl enable --now certbot.timer

printf '\nDeployment complete: https://%s\n' "$DOMAIN"
printf 'Admin email: %s\n' "$ADMIN_EMAIL"
printf 'Generated admin password (save it now): %s\n' "$ADMIN_PASSWORD"
printf 'Deployment directory: %s\n' "$INSTALL_DIR"
