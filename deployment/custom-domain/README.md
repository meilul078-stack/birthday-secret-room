# 正式域名配置

2026-12-03 迁移已完成：cfmcomjq.com → ECS，global.cfmcomjq.com → GitHub。主域名公网 HTTPS、备案页脚和关键资源校验通过；global 证书校验通过且强制 HTTPS 已开启。Cloudflare 名称服务器、api 记录和共享数据库保持原配置。根域名四条旧 GitHub A 记录已替换为一个 DNS only ECS A 记录，global 使用 DNS only CNAME。变更前 DNS/Pages 快照保存在本机 outputs。www 和旧 cn 不作为已验收入口。

下文为旧的主域名 GitHub 绑定记录，证书等待等状态仅表示当时情况。admin.mjs 仍可读取状态；检测到新本机方案时会拒绝旧写入命令，避免把主域名重新指回 GitHub。

网站入口为 https://cfmcomjq.com/，留言 API 为 https://api.cfmcomjq.com。用户已授权代办域名配置。域名仍在阿里云续费，DNS 由 Cloudflare 托管。

2026-11-30：阿里云已切换为 carl.ns.cloudflare.com、marge.ns.cloudflare.com；Cloudflare 区域已 Active。GitHub Pages cname 已设为 cfmcomjq.com，API 已绑定 birthday-room-api。主域名 HTTPS 证书仍由 GitHub 签发；只有证书真实校验通过后才启用 HTTPS enforcement，不跳过证书校验。

根域名有四条 DNS only、Auto TTL 的 A 记录，地址分别是 185.199.108.153、185.199.109.153、185.199.110.153、185.199.111.153。www 为 DNS only CNAME，目标为该仓库账号的 github.io 主机，用于 GitHub 的标准备用域名配置。api 的代理 AAAA 100:: 记录由 Workers 自定义域名自动创建，不能当成普通网站记录删除。

本项目通过 GitHub Actions 发布，GitHub Pages 绑定以仓库 Pages 设置为准；CNAME 文件仅作为配置记录，不替代 Pages API 设置。相对素材路径、同源游戏 iframe 及返回流程均支持域名根目录。scripts/backend-files.mjs 统一生成公开 API 配置及缓存版本，backend/frontend-config.json 是配置来源。

admin.mjs 只对本域名的 DNS 和指定仓库的 Pages 设置执行操作。专用令牌仅从本机私有临时目录读取，不包含在源码、前端或 Worker 环境中。它提供 status、fix-dns、bind-github、requeue-certificate 和 enforce-https。证书重排遵循 GitHub 官方“移除并重新保存相同域名”的步骤，不反复执行；HTTPS enforcement 自带严格 TLS 预检查，校验失败时不会写入设置。

2026-11-30 修复验证：版本 33c7931 已发布，正式页面提供 cf2 后端配置和 secure2 游戏/拍照模块。新 API 的真实 CRUD、归属权限、版本冲突与 CORS 检查通过。本机 Chromium 以模拟摄像头通过拍照、重拍、离开关闭流、迷宫启动/视角切换、完整做蛋糕后进入生日页、MediaPipe 模型准备及推理、合成手势控制器检查，无脚本异常。这不能替代真实用户设备权限测试，也不能宣称正式域名功能已全部通过。

正式域名的浏览器检查仍被 GitHub 证书挡住：Actions 46387713410 的接口检查通过，公开 HTTPS 页面准备检查因 ERR_TLS_CERT_ALTNAME_INVALID 失败，后续浏览器功能步骤未执行。GitHub Pages 域名健康检查尚与公共 DNS 解析不同步；1.1.1.1、8.8.8.8 与注册局已确认正确记录。重新排队证书后，等待 GitHub DNS 检查更新并签发；不跳过 TLS 校验。证书通过后重跑失败任务，再启用强制 HTTPS 并验证重定向。

官方排查说明：https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https

上线完成必须同时确认：严格 TLS 校验成功，HTTP 跳转 HTTPS，新域名页面资源加载成功，真实留言 CRUD 与两访客浏览器检查通过，摄像头/手势运行环境、迷宫及蛋糕流程通过。旧来源的浏览器作者身份不自动跨来源继承。
