# birthday-secret-room

完整前端、音乐、视频、照片和两个小游戏由 GitHub Pages 托管，发布目录为 site/。网站路径兼容项目目录和自定义域名根目录，蛋糕制作到生日页的返回在同源内完成。

共享纸船留言后端已部署在用户自己的 Cloudflare Workers + D1，前端通过 backend-config.js 和 pages-api.js 连接。访客可以阅读大家的留言，只能修改或收回当前浏览器自己的纸船；每个浏览器一封信，容量为 10 页各 24 封。清除网站存储或换浏览器不会继承作者身份。账号部署 Token 不进入网页或 GitHub；无需 Supabase。

原有制作蛋糕小游戏和寻找钥匙小游戏保持原样。历史粉笔画代码没有当前页面入口，本次不新增画蛋糕入口。旧 Sites 的留言数据没有迁移，新 D1 数据库从空数据开始。

对外域名目标为 https://cfmcomjq.com/，尚未完成阿里云 DNS 与 GitHub 自定义域名绑定，详见 deployment/custom-domain/README.md。Workers 默认域名在本机网络中解析异常；GitHub 托管环境执行真实接口与浏览器检查，不承诺中国大陆稳定访问。

本地预览：node scripts/preview.mjs。backend/README.md 记录后端资源及本机授权方法；scripts/backend-files.mjs 统一生成前端连接文件，构建脚本同步使用该模块。只有验证后将 backend/frontend-config.json 的 connected 设为 true，构建才允许接入。

GitHub Actions 的 backend-check.yml 检查真实 Worker/D1 和两位独立浏览器访客；已连接模式等待 Pages 发布后直接检查公开网页。pages.yml 发布 site/。容量测试仅对本地 D1 运行，生产检查只创建少量临时留言并立即收回。
