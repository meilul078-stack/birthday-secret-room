# birthday-secret-room

完整前端、音乐、视频、照片和两个小游戏由 GitHub Pages 托管，发布目录为 site/。网站路径兼容项目目录和自定义域名根目录，蛋糕制作到生日页的返回在同源内完成。

共享纸船留言后端已部署在用户自己的 Cloudflare Workers + D1，前端通过 backend-config.js 和 pages-api.js 连接。访客可以阅读大家的留言，只能修改或收回当前浏览器自己的纸船；每个浏览器一封信，容量为 10 页各 24 封。清除网站存储或换浏览器不会继承作者身份。账号部署 Token 不进入网页或 GitHub；无需 Supabase。

原有制作蛋糕小游戏和寻找钥匙小游戏保持原样。历史粉笔画代码没有当前页面入口，本次不新增画蛋糕入口。旧 Sites 的留言数据没有迁移，新 D1 数据库从空数据开始。

正式入口配置为 https://cfmcomjq.com/，留言接口配置为 https://api.cfmcomjq.com。阿里云名称服务器已切换，Cloudflare 已激活，GitHub 和 Worker 自定义域名均已绑定；本次发布正在等待主域名证书签发，并由 CI 验证完整 HTTPS 页面。接口已通过有效 HTTPS 下的真实保存/读取/修改/权限/删除检查。域名配置见 deployment/custom-domain/README.md；不承诺中国大陆稳定访问。

本地预览：node scripts/preview.mjs。backend/README.md 记录后端资源及本机授权方法；scripts/backend-files.mjs 统一生成前端连接文件，构建脚本同步使用该模块。只有验证后将 backend/frontend-config.json 的 connected 设为 true，构建才允许接入。

GitHub Actions 的 backend-check.yml 检查真实 Worker/D1 和两位独立浏览器访客；已连接模式等待 Pages 发布后直接检查公开网页。pages.yml 发布 site/。容量测试仅对本地 D1 运行，生产检查只创建少量临时留言并立即收回。

摄像头、手势互动需要有效 HTTPS。游戏握手使用安全随机数，兼容缺少 crypto.randomUUID 的浏览器，不使用 Math.random。新增验证覆盖模拟摄像头拍照/重拍/释放、真实 MediaPipe 模型准备与推理、手势控制器、迷宫启动和蛋糕完整制作到生日页返回；模拟设备不代表已经测试用户的实际摄像头或操作系统授权。

国内第二入口准备（2026-12-01）：用户选定 cn.cfmcomjq.com → 阿里云 ECS，国外 cfmcomjq.com → GitHub Pages，两者共用现有 Cloudflare Workers/D1。备案审核中，未在 ECS 正式部署或切换 DNS。前端包与 Nginx 模板见 deployment/aliyun-cn/README.md；使用 scripts/package-cn-frontend.mjs 从最新版 site 打包，不创建第二份数据库。
