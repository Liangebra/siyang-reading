# 帷幕之间 · 部署指南
## 本地测试
Python 3.12，安装 requirements.txt。复制 .env.example 并设置强密码、房间码和随机 session secret；将环境变量加载到 shell。本地 HTTP 测试设置 HTTPS_ONLY=0。
运行 `waitress-serve --listen=127.0.0.1:8080 app:app`。
## 云服务器
购买香港 Linux 实例、开通公网地址，安装 Docker Engine 与 Compose 插件。clone 本仓库，复制 .env.example 为 .env，设置独立随机密码和密钥，执行 `docker compose up -d --build`。
Compose 仅绑定本机 8080，需设置 Nginx/Caddy HTTPS 反向代理到 127.0.0.1:8080；不要直接暴露数据库或应用端口。证书须与真实域名或受信任的 IP 证书匹配。HTTPS_ONLY=1 保持开启。公网安全组允许 HTTPS，SSH 限定管理来源。
活动结束后在主持人端清空活动数据，随后释放不再需要的资源。活动页面不会自动定时删除，须主持人主动落幕及清空。
## 验收
两部以上真实手机分别加入；在 /host 登录并开放抽取，确认重复抽卡不改变身份；开启新轮；切换帷幕之间、开放投稿，至少两位提交并交换，确认不收到自己的内容。测试微信内置浏览器、校园网及手机流量。
