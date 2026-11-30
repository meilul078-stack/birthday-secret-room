# 正式域名配置

网站入口为 https://cfmcomjq.com/，留言 API 为 https://api.cfmcomjq.com。用户已授权代办域名配置。域名仍在阿里云续费，DNS 由 Cloudflare 托管。

2026-11-30：阿里云已切换为 carl.ns.cloudflare.com、marge.ns.cloudflare.com；Cloudflare 区域已 Active。GitHub Pages cname 已设为 cfmcomjq.com，API 已绑定 birthday-room-api。主域名 HTTPS 证书仍由 GitHub 签发；只有证书真实校验通过后才启用 HTTPS enforcement，不跳过证书校验。

根域名有四条 DNS only、Auto TTL 的 A 记录，地址分别是 185.199.108.153、185.199.109.153、185.199.110.153、185.199.111.153。www 为 DNS only CNAME，目标为该仓库账号的 github.io 主机，用于 GitHub 的标准备用域名配置。api 的代理 AAAA 100:: 记录由 Workers 自定义域名自动创建，不能当成普通网站记录删除。

本项目通过 GitHub Actions 发布，GitHub Pages 绑定以仓库 Pages 设置为准；CNAME 文件仅作为配置记录，不替代 Pages API 设置。相对素材路径、同源游戏 iframe 及返回流程均支持域名根目录。scripts/backend-files.mjs 统一生成公开 API 配置及缓存版本，backend/frontend-config.json 是配置来源。

admin.mjs 只对本域名的 DNS 和指定仓库的 Pages 设置执行操作。专用令牌仅从本机私有临时目录读取，不包含在源码、前端或 Worker 环境中。它提供 status、fix-dns、bind-github 和 enforce-https；最后一项仅在证书已验证后执行。

上线完成必须同时确认：严格 TLS 校验成功，HTTP 跳转 HTTPS，新域名页面资源加载成功，真实留言 CRUD 与两访客浏览器检查通过，摄像头/手势运行环境、迷宫及蛋糕流程通过。旧来源的浏览器作者身份不自动跨来源继承。
