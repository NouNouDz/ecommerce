#!/usr/bin/env bash
set -Eeuo pipefail

readonly INSTALL_DIR=/opt/ecommerce
readonly DEPLOY_DIR="$INSTALL_DIR/deploy"
readonly ENV_FILE="$DEPLOY_DIR/.env"
readonly TEMPLATE="$DEPLOY_DIR/nginx-host.conf"

fail() {
  printf 'ERROR: %s\n' "$*" >&2
  exit 1
}

[[ ${EUID} -eq 0 ]] || fail "Run this script as root (for example, with sudo)."
[[ -r "$ENV_FILE" && -r "$TEMPLATE" ]] || fail "Missing deploy/.env or deploy/nginx-host.conf."
systemctl is-active --quiet nginx || fail "The host Nginx service is not active."

DOMAIN="$(awk -F= '$1 == "DOMAIN" { print substr($0, index($0, "=") + 1); exit }' "$ENV_FILE")"
[[ "$DOMAIN" =~ ^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$ ]] \
  || fail "deploy/.env does not contain a valid DOMAIN."
DOMAIN="${DOMAIN,,}"

readonly ACTIVE_SITE="/etc/nginx/sites-enabled/$DOMAIN"
readonly AVAILABLE_SITE="/etc/nginx/sites-available/$DOMAIN"
readonly CONFIG_FILE="/etc/nginx/sites-available/ecommerce-$DOMAIN"
readonly BACKUP_DIR="/root/ecommerce-nginx-backups"
readonly CERT="/etc/letsencrypt/live/$DOMAIN/fullchain.pem"
readonly KEY="/etc/letsencrypt/live/$DOMAIN/privkey.pem"

[[ -s "$CERT" && -s "$KEY" ]] || fail "A certificate for $DOMAIN is missing; obtain it before switching the site."
web_ready=false
for _ in {1..60}; do
  if curl --fail --silent --max-time 2 -o /dev/null http://127.0.0.1:13000/; then
    web_ready=true
    break
  fi
  sleep 2
done
[[ "$web_ready" == true ]] \
  || fail "The web container did not become ready on 127.0.0.1:13000 within 120 seconds."

install -d -m 0700 "$BACKUP_DIR"
stamp="$(date +%Y%m%d%H%M%S)"
backup_file="$BACKUP_DIR/$DOMAIN-$stamp.conf"
disabled_entry="$BACKUP_DIR/$DOMAIN-enabled-entry-$stamp"
already_managed=false
active_site_was_present=false
if [[ -e "$ACTIVE_SITE" || -L "$ACTIVE_SITE" ]]; then
  [[ -e "$ACTIVE_SITE" ]] || fail "The enabled site link $ACTIVE_SITE is broken."
  active_site_was_present=true
  cp --dereference "$ACTIVE_SITE" "$backup_file"
  if grep -Fq '# Managed by ecommerce host proxy setup' "$ACTIVE_SITE"; then
    already_managed=true
  else
    printf 'This will replace only the active Nginx site for %s. Other sites are untouched.\n' "$DOMAIN"
    read -r -p "Type 'replace' to continue: " confirmation < /dev/tty
    [[ "$confirmation" == replace ]] || fail "No Nginx changes were made."
    mv "$ACTIVE_SITE" "$disabled_entry"
  fi
elif [[ -f "$CONFIG_FILE" ]] && grep -Fq '# Managed by ecommerce host proxy setup' "$CONFIG_FILE"; then
  cp "$CONFIG_FILE" "$backup_file"
  already_managed=true
else
  [[ -f "$AVAILABLE_SITE" ]] || fail "No existing Nginx site config for $DOMAIN was found."
  cp --dereference "$AVAILABLE_SITE" "$backup_file"
  printf 'An existing but disabled Nginx config for %s will be preserved. Other sites are untouched.\n' "$DOMAIN"
  read -r -p "Type 'replace' to enable the ecommerce site: " confirmation < /dev/tty
  [[ "$confirmation" == replace ]] || fail "No Nginx changes were made."
fi

temporary_config="$(mktemp /etc/nginx/sites-available/.ecommerce-$DOMAIN.XXXXXX)"
sed "s/__DOMAIN__/$DOMAIN/g" "$TEMPLATE" > "$temporary_config"
install -m 0644 "$temporary_config" "$CONFIG_FILE"
rm -f "$temporary_config"
if [[ ! -e "$ACTIVE_SITE" ]]; then
  ln -s "$CONFIG_FILE" "$ACTIVE_SITE"
fi

restore_site() {
  if [[ "$already_managed" == true ]]; then
    install -m 0644 "$backup_file" "$CONFIG_FILE"
    if [[ "$active_site_was_present" != true ]]; then
      rm -f "$ACTIVE_SITE"
    fi
  else
    rm -f "$ACTIVE_SITE" "$CONFIG_FILE"
    if [[ -e "$disabled_entry" || -L "$disabled_entry" ]]; then
      mv "$disabled_entry" "$ACTIVE_SITE"
    fi
  fi
}

if ! nginx -t; then
  restore_site
  fail "Nginx validation failed; the prior site config was restored from $backup_file."
fi

if ! systemctl reload nginx; then
  restore_site
  fail "Nginx reload failed; the prior site config was restored from $backup_file."
fi

printf 'Nginx now routes %s to the ecommerce containers. Previous config backup: %s\n' \
  "$DOMAIN" "$backup_file"
