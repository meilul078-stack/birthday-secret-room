# Cloudflare 后端

2026-11-30 状态：本机 API Token 授权成功，D1 专用数据库已创建并迁移，birthday-room-api 已部署。GitHub 托管环境的真实接口和浏览器跨域预发布检查均已通过；前端连接由 frontend-config.json 和 scripts/backend-files.mjs 统一生成，生产模式 CI 等待 Pages 发布后验证公开网页。部署权限文件仅保存在本机且被 Git 忽略。

当前网页实际使用 /api/notes 纸船留言。代码保留历史 /api/cakes 兼容接口，但网页没有粉笔画入口，本次不新增入口；现有拼装装饰蛋糕小游戏保持原样。D1 为共享留言提供持久存储，无需 Supabase。浏览器访问能力标识与部署账号 Token 完全分开；账号 Token 不可放入 site/。

## 本机授权

在 Cloudflare My Profile → API Tokens 创建自定义 Token，账户范围只选择目标账户，权限为 Workers Scripts:Edit、D1:Edit、Account Settings:Read。只需短期部署有效期；无需全局 API Key 或 DNS 权限。

双击仓库根目录的“配置Cloudflare授权.command”，输入 Cloudflare 账户 ID 和 Token。Token 不回显，以 600 权限保存在本目录 .env.cloudflare.local，已被 Git 忽略。不要把该文件加入版本控制或发布目录。

之后通过 `node cf.mjs <wrangler 子命令>` 调用 Wrangler，凭据只经子进程环境传递，不放命令参数。正式部署仍需先创建 D1，将返回 ID 替换 wrangler.json 中占位值；check-config.mjs 会阻止占位配置部署。

## 验证及部署

安装：`pnpm install --frozen-lockfile`。

本地测试：先用 wrangler.test.json 启动 Wrangler（测试只允许本地 D1），再运行 `pnpm test:api` 和 `pnpm test:bridge`。`pnpm build` 只打包 dry-run，不发布。

授权完成后，先列出数据库避免重复创建，创建 birthday-room-shared-data，应用 migrations/0001_initial.sql，部署 birthday-room-api。数据库为新建资源，不操作旧 Sites 数据。正式站只做少量创建/读取/修改/拒绝他人修改/删除检查，不运行容量填满测试。

Worker 和远程 D1 验证通过后，才将本目录 pages-api.js 复制到 site/，在 site/index.html 中先加载 backend-config.js 再加载 pages-api.js，并把实际 Worker HTTPS 来源写入 backend-config.js。同步构建脚本及缓存版本后提交发布，检查真正公开站点可跨访客读取、仅作者修改。Cloudflare 及域名尚未部署时不能声称已经连接。

## 已部署资源

Worker：birthday-room-api，默认服务地址为 https://birthday-room-api.birthday-secret-space.workers.dev。D1：birthday-room-shared-data，ID 为 3825284f-2527-4408-a327-3bddf0abe22f。允许的前端来源为当前 GitHub Pages 来源及未来的 https://cfmcomjq.com。正式域名及后端域名均已绑定，Cloudflare 已激活；网页接口正在切换到 https://api.cfmcomjq.com，主域名证书签发由 GitHub 处理。

本机网络对 workers.dev 解析异常，因此发布验证在 GitHub 托管运行环境完成；不得据此声称中国大陆稳定可用。API 验证只用临时访客创建少量测试留言并在 finally 收回，不运行生产容量填满测试。浏览器检查分别使用两个独立访客及 390px 视口。

部署 Token 过期不影响已运行的后端，但再次部署需要有效授权。后台部署凭据不会进入 Worker 运行变量、前端或 GitHub Actions。

配置同步：frontend-config.json 是公开端点的来源。connected 为 true 时，scripts/backend-files.mjs 将连接器与配置同步到 site/ 并保证先加载配置再加载连接器。构建脚本同样调用此模块，避免重建时退回旧的未连接占位脚本。

国内入口配置准备（2026-12-01）：允许来源加入 https://cn.cfmcomjq.com，保留国外主域名及原 GitHub 来源。新增来源只允许访问同一个生日站 API，不改变 D1 数据、归属权限、版本冲突和容量限制。实际域名页面待备案、服务器、DNS、HTTPS完成；HTTP 错误提示按当前入口生成 HTTPS 地址，不将国内访客引到国外入口。

域名方案更新（2026-12-03）：国内主站 https://cfmcomjq.com 已切到 ECS，GitHub 海外站已绑定 https://global.cfmcomjq.com，两个入口 HTTPS 均通过校验。允许列表增加精确的 global 来源，迁移期间保留 root、cn 和 GitHub 默认来源。更新后的 Worker 已部署，三个来源共享留言读写、归属权限、冲突版本和外部来源拒绝检查通过；国内两访客浏览器留言检查通过。Worker 自定义域名和 D1 资源不变，临时测试留言已删除。

500 条留言更新（2026-12-06，用户已确认发布）：保留原纸船、水面、信纸、打字机和折纸效果，最多 500 条有效留言，每批 24 条游标读取，水面仅显示附近最多 7 只纸船。书信总览按 24 封展开，失败重试保留已读取的信，旧信作者仍可修改或收回。

生产 D1 已在前一次准备时应用 0002_notes_700.sql，保留全部原有数据。当前 Worker 使用 500 条分配上限，前 20 页各 24 条、最后第 21 页 20 条；同一 SQL 内检查总数并分配空位。继续兼容历史 700 槽位表结构，不重建或清空数据库。生产部署前将真实留言备份到本机私有目录；满额和并发测试仅运行在隔离的本地 D1。

本地预览使用 scripts/preview-guestbook.mjs（127.0.0.1:8088），代理隔离的本地 Worker（127.0.0.1:8791）。预览数据、标记和代理不进入 site/。scripts/verify-boat-batches.mjs 使用本机 480 条示例测试滑动读取、失败重试、7 只纸船上限、旧信作者操作及 390px 手机视口。后端 500 条容量、并发最后四个空位、游标、归属权限和连接器共 13 项测试通过。

前端发布：海外站通过 main 的 Pages 工作流发布；国内站使用 scripts/package-guestbook-update.py 生成 boats500.tgz，在现有根域名和透明拍照更新的 749 文件版本上应用。更新脚本校验全部原文件、备份五个改动文件及清单、失败自动还原，并再次校验 749 文件；重复执行不会重复修改。正式页面无示例访客和预览标记。国内安装及公开验证以本机部署状态记录为准。

800 条容量扩展（2026-12-07）：用户要求在 500 条基础上增加 300 条。先私有备份，再执行 0003_notes_800.sql，逐字段保留全部有效及已收回留言、归属摘要、版本和蛋糕数据。容量更新为 800，33 页各 24 条、末页 8 条。沿用已发布的分批前端，无需重传国内更新包；单封信仍最多 500 字。满额、并发和游标测试仅在本机隔离库进行。

1300 条容量扩展（2026-12-08）：用户要求在 800 条基础上增加 500 条。恢复有效授权、备份最新生产数据库后应用 0004_notes_1300.sql。前后私有快照核对，820 条原记录（800 条有效、20 条已收回）的全部字段完全保留。Worker b65e56ae-2eae-4fca-8189-3d105f8e13ed 已部署；54 页各 24 条、末页 4 条。前端分批加载和单封 500 字上限不变，无需国内重新上传。隔离本机 13 项容量、并发、游标和权限测试通过；公开服务验证结果以本机部署记录为准。

2000 条容量扩展（2026-12-09）：用户将总容量从 1300 提高到 2000 条。备份最新生产数据库、核对全字段迁移后应用 0005_notes_2000.sql，再部署 2000 条容量的 Worker。83 页各 24 条、末页 8 条；分批读取、作者权限和每封信 500 字上限不变。无需更新国内前端；不包含尚未安装的开场加载修复。上线与数据保留验证结果以本机部署记录为准。
