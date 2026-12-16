#!/usr/bin/env sh
set -eu
if ! docker compose version >/dev/null 2>&1; then echo '请先安装 Docker Engine 和 Compose 插件'; exit 1; fi
if [ ! -f .env ]; then cp .env.example .env; echo '请编辑 .env 设置独立密码、房间码和随机密钥，再次运行'; exit 1; fi
if grep -q 'replace-with-' .env; then echo '请先替换 .env 中的占位值'; exit 1; fi
docker compose up -d --build
echo '应用运行在 127.0.0.1:8080；还需要按 DEPLOY.md 配置公网 HTTPS 反向代理。'
