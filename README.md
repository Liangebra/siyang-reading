# 思扬读书会 · 帷幕之间

12 月 19 日，14:00–15:30，图书馆二楼。两幕分享，五种阅读身份，一次匿名思想交换。

[进入剧场](https://liangebra.github.io/siyang-reading/)　[主持台演示](https://liangebra.github.io/siyang-reading/host.html)　[视觉研究和素材来源](docs/visual-direction.md)

拉开幕布，点一张牌或向上抽出。目录可以翻书、查看身份、展开议程。「演示」可以跳至投稿、收信、幕间和落幕。Pages 中的角色和来信由当前标签页模拟，刷新保留进度，从演示菜单选「入场」重新体验。演示中不需要口令。

## 线下活动

按 [部署指南](DEPLOY.md) 配置 Docker Compose、环境变量及 HTTPS。成员打开服务根路径，主持人打开 /host。活动数据保存在 SQLite。主持台开放抽卡，下一轮用「开始新一轮」轮换。到达帷幕之间后开放匿名投稿，至少两人投稿才可交换。

正式站点使用 Flask 会话与 SQLite 事务。主持操作携带状态版本，抽卡携带当前轮次。草稿保存在本标签页的 sessionStorage，成功投稿后清除。主持清空现场时生成新的活动代次。演示脚本仅由静态导出器引入。

## 验证和预览

```sh
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
npm install --no-save playwright
npx playwright install chromium
node tests/mobile.cjs
python scripts/build_preview.py
python -m http.server 8080 -d preview-dist
```

浏览器测试自启两个本地服务器，分别运行真实活动和静态演示。覆盖 320、375、390、430 像素宽度。设置 ALL_SHOTS=1 可留存全尺寸组，HD=1 可按两倍像素密度截图。GitHub Actions 在 Event smoke tests 的 mobile-screenshots 中保存截图。推送 main 会触发 Pages 工作流。
