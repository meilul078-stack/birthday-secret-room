# Cloudflare 后端

当前状态：本地实现及 11 项接口/连接测试通过；Cloudflare 官方授权返回 Consent denied，尚未创建远程数据库或部署 Worker。用户决定次日配置授权。前端仍使用明确的未连接提示，没有切换到这个后端。

Workers 提供 /api/notes 和 /api/cakes，D1 保存共享留言与粉笔画作。无需 Supabase。浏览器访问能力标识与部署账号 Token 完全分开；账号 Token 不可放入 site/。

## 本机授权

在 Cloudflare My Profile → API Tokens 创建自定义 Token，账户范围只选择目标账户，权限为 Workers Scripts:Edit、D1:Edit、Account Settings:Read。只需短期部署有效期；无需全局 API Key 或 DNS 权限。

双击仓库根目录的“配置Cloudflare授权.command”，输入 Cloudflare 账户 ID 和 Token。Token 不回显，以 600 权限保存在本目录 .env.cloudflare.local，已被 Git 忽略。不要把该文件加入版本控制或发布目录。

之后通过 `node cf.mjs <wrangler 子命令>` 调用 Wrangler，凭据只经子进程环境传递，不放命令参数。正式部署仍需先创建 D1，将返回 ID 替换 wrangler.json 中占位值；check-config.mjs 会阻止占位配置部署。

## 验证及部署

安装：`pnpm install --frozen-lockfile`。

本地测试：先用 wrangler.test.json 启动 Wrangler（测试只允许本地 D1），再运行 `pnpm test:api` 和 `pnpm test:bridge`。`pnpm build` 只打包 dry-run，不发布。

授权完成后，先列出数据库避免重复创建，创建 birthday-room-shared-data，应用 migrations/0001_initial.sql，部署 birthday-room-api。数据库为新建资源，不操作旧 Sites 数据。正式站只做少量创建/读取/修改/拒绝他人修改/删除检查，不运行容量填满测试。

Worker 和远程 D1 验证通过后，才将本目录 pages-api.js 复制到 site/，在 site/index.html 中先加载 backend-config.js 再加载 pages-api.js，并把实际 Worker HTTPS 来源写入 backend-config.js。同步构建脚本及缓存版本后提交发布，检查真正公开站点可跨访客读取、仅作者修改。Cloudflare 及域名尚未部署时不能声称已经连接。
