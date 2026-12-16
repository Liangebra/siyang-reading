#!/usr/bin/env bash
# Dedicated fresh Ubuntu 24.04 cloud VM, public IPv4, no domain required.
set -euo pipefail
umask 022
if [[ $EUID != 0 ]]; then echo '请使用 sudo bash scripts/deploy-live.sh'; exit 1; fi
cd "$(dirname "$0")/.."
APP="$(pwd -P)"
if [[ "$APP" != /opt/siyang-reading ]]; then echo '请将仓库克隆到 /opt/siyang-reading 后运行'; exit 1; fi
. /etc/os-release
if [[ "${ID:-}" != ubuntu || "${VERSION_ID:-}" != 24.04 ]]; then echo '此脚本针对 Ubuntu 24.04 LTS'; exit 1; fi
read -rp '输入云服务器控制台显示的公网 IPv4：' IP
python3 - "$IP" <<'PY'
import ipaddress,sys
a=ipaddress.IPv4Address(sys.argv[1])
if not a.is_global: raise SystemExit("必须是公网 IPv4，不能使用内网 IP")
PY
read -rp '输入用于证书到期联系的邮箱：' EMAIL
if [[ ! "$EMAIL" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then echo '邮箱格式不正确'; exit 1; fi
export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y python3-venv nginx curl ca-certificates openssl
id -u siyang >/dev/null 2>&1 || useradd --system --home /var/lib/siyang-reading --shell /usr/sbin/nologin siyang
install -d -m 0750 -o siyang -g siyang /var/lib/siyang-reading
python3 -m venv /opt/siyang-reading/.venv
/opt/siyang-reading/.venv/bin/pip install -r requirements.txt
python3 -m venv /opt/siyang-certbot
/opt/siyang-certbot/bin/pip install 'certbot>=5.4,<6'
ENV=/etc/siyang-reading.env
if [[ ! -e "$ENV" ]]; then
  (umask 077; printf 'HOST_PASSWORD=%s\nROOM_CODE=%s\nSESSION_SECRET=%s\nHTTPS_ONLY=1\nDB_PATH=/var/lib/siyang-reading/event.sqlite3\n' "$(openssl rand -hex 16)" "$(openssl rand -hex 5)" "$(openssl rand -hex 32)" > "$ENV")
fi
chmod 600 "$ENV"
cat > /etc/systemd/system/siyang-reading.service <<'EOF'
[Unit]
Description=Siyang Reading Theatre
After=network.target
[Service]
Type=simple
User=siyang
Group=siyang
WorkingDirectory=/opt/siyang-reading
EnvironmentFile=/etc/siyang-reading.env
ExecStart=/opt/siyang-reading/.venv/bin/waitress-serve --listen=127.0.0.1:8080 --trusted-proxy=127.0.0.1 --trusted-proxy-headers=x-forwarded-proto app:app
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectHome=true
ProtectSystem=strict
ReadWritePaths=/var/lib/siyang-reading
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable siyang-reading
systemctl restart siyang-reading
for i in $(seq 1 20); do curl -fsS http://127.0.0.1:8080/health >/dev/null && break; sleep 1; done
curl -fsS http://127.0.0.1:8080/health >/dev/null
install -d -m 0755 /var/www/siyang-acme
# This script is for a dedicated server; don't use on a server hosting other sites.
rm -f /etc/nginx/sites-enabled/default
cat > /etc/nginx/conf.d/siyang-limits.conf <<'EOF'
limit_req_zone $binary_remote_addr zone=siyang_auth:10m rate=20r/m;
EOF
SITE=/etc/nginx/sites-available/siyang-reading
http_config() {
cat <<EOF
server {
    listen 80;
    server_name $IP;
    location ^~ /.well-known/acme-challenge/ { root /var/www/siyang-acme; }
    location / { return 301 https://$IP\$request_uri; }
}
EOF
}
http_config > "$SITE"
ln -sfn "$SITE" /etc/nginx/sites-enabled/siyang-reading
nginx -t
systemctl enable --now nginx
systemctl reload nginx
echo '申请公网 IP HTTPS 证书。请确保安全组已开放 TCP 80 和 443。'
/opt/siyang-certbot/bin/certbot certonly --non-interactive --agree-tos --email "$EMAIL" --preferred-profile shortlived --webroot --webroot-path /var/www/siyang-acme --ip-address "$IP" --cert-name "$IP" --keep-until-expiring
{
http_config
cat <<EOF
server {
    listen 443 ssl;
    server_name $IP;
    ssl_certificate /etc/letsencrypt/live/$IP/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$IP/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    client_max_body_size 8k;
    access_log off;
    location ~ ^/api/(login|join)$ {
        limit_req zone=siyang_auth burst=12 nodelay;
        limit_req_status 429;
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto https;
    }
    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-Proto https;
    }
}
EOF
} > "$SITE"
nginx -t
systemctl reload nginx
cat > /etc/systemd/system/siyang-cert-renew.service <<'EOF'
[Unit]
Description=Renew Siyang IP certificate
[Service]
Type=oneshot
ExecStart=/opt/siyang-certbot/bin/certbot renew --quiet --deploy-hook "systemctl reload nginx"
EOF
cat > /etc/systemd/system/siyang-cert-renew.timer <<'EOF'
[Unit]
Description=Check short-lived certificate renewal twice daily
[Timer]
OnCalendar=*-*-* 00,12:00:00
Persistent=true
RandomizedDelaySec=10m
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now siyang-cert-renew.timer
curl --fail --silent --show-error --connect-to "$IP:443:127.0.0.1:443" "https://$IP/health"
printf '\n\n本机 HTTPS 验证通过。请从手机网络验证以下入口：\n成员：https://%s/\n主持：https://%s/host\n' "$IP" "$IP"
echo '以下为本机生成的私密口令，请仅保存于自己的设备，不要截图发到公开群：'
grep -E '^(HOST_PASSWORD|ROOM_CODE)=' "$ENV"
echo '不要向任何人发送 SESSION_SECRET。活动结束后清空数据并释放服务器。'
