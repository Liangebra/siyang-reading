# 帷幕之间 · 正式多人部署

GitHub Pages 仅是本地模拟演示；正式活动请使用本仓库 Flask + SQLite 后端。

## 推荐：香港独立 Ubuntu 24.04 LTS 云主机

选择按量计费、2核2GB（或同级别）、公网 IPv4、按流量计费。安全组开放 TCP 80/443；SSH 仅开放可信管理来源或使用云控制台登录。不要开放 8080 或数据库。脚本针对新购专用 Ubuntu 24.04 主机，不要在已有其他网站的服务器上运行。

在控制台终端执行：

```bash
sudo apt-get update && sudo apt-get install -y git
sudo git clone https://github.com/Liangebra/siyang-reading.git /opt/siyang-reading
cd /opt/siyang-reading
sudo bash scripts/deploy-live.sh
```

按照提示填入控制台显示的公网 IPv4 和证书邮箱。脚本安装 Python 虚拟环境、Waitress、Nginx、Certbot（5.4+），配置非 root systemd 服务、私有 SQLite 目录、口令、HTTPS 与证书续期。IP 证书采用 Let's Encrypt shortlived profile，有效期约6天；自动续期已配置。失败则停止，不回退为不安全的 HTTP 登录。80 端口只用于 ACME 验证和 HTTPS 重定向。

执行结束会打印成员与主持 URL、随机生成的房间码及主持密码。请勿把密码或服务器登录凭据发到 GitHub 或公开群。重新运行脚本不会覆盖现有口令及活动数据库。

## 验收

- 用真实手机浏览器访问 https://公网IP/health，应返回 {"ok":true}。
- 成员访问根路径，主持人访问 /host。两个成员分别使用房间码加入；主持人开放抽卡、开启新轮，再进入匿名交换。
- 核实不同手机的共享状态同步、无重复和非自身交换、刷新后状态恢复。
- 在天津校园网、手机流量及微信内置浏览器分别实测；若微信限制 IP 链接，尝试系统浏览器。香港节点访问质量不能保证。
- 彩排完成后在主持端清空测试数据。正式活动结束后清空活动数据，停止服务并释放云实例及独立计费资源。

## 更新

在活动尚未开始、且确定需要更新时：

```bash
cd /opt/siyang-reading
sudo git pull --ff-only
sudo .venv/bin/pip install -r requirements.txt
sudo systemctl restart siyang-reading
```

排查：sudo systemctl status siyang-reading；sudo journalctl -u siyang-reading -n 50 --no-pager；sudo nginx -t。不要公开含口令的日志或配置。

## Docker 备选

原 Docker Compose 路径继续保留。复制 .env.example 为 .env，设置独立随机口令与密钥，执行 sh deploy.sh。只绑定 127.0.0.1:8080，需另配可信 HTTPS 反向代理。不要同时运行两种方式。

## 参考

- https://letsencrypt.org/2026/03/11/shorter-certs-certbot
- https://docs.docker.com/engine/install/ubuntu/
