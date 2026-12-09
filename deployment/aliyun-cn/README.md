# 国内前端 · 阿里云 ECS + Cloudflare 后端

2026-12-03 用户变更方案：国内入口 cfmcomjq.com 使用阿里云 ECS；国外入口 global.cfmcomjq.com 保留 GitHub Pages；两者调用 api.cfmcomjq.com 上同一个 Cloudflare Workers/D1。保留 Cloudflare 名称服务器和 api 记录。国内入口不按访客所在地自动跳转。

本目录配置已于 2026-12-03 启用。用户已报告备案通过，备案号为蜀ICP备2026077213号-1；国内首页路由展示备案链接，指向 https://beian.miit.gov.cn/。旧包叠加主域名更新包后 749 个文件校验通过，正式 Nginx 配置检查通过且服务 active。主域名证书已安装，公网 HTTPS 首页返回 200，视频 Range/206、字体、JS/mjs/wasm 和场景 JSON 校验通过。根域名已切到 ECS；GitHub 已绑定 global，global 证书严格校验通过并开启强制 HTTPS。服务器 IP、变更前快照和核验记录保存在本机，不随发布包输出。

## 使用哪个前端

使用 birthday-room-github/site 的当前版本。scripts/package-cn-frontend.mjs 复制到包内 public，并仅为国内主域名的首页路由加入本目录 filing-footer.html 中的备案链接；游戏、字体、模型、声音、图片和视频保持原样。浏览器已有 pages-api.js 将留言请求转到 Cloudflare，后端已支持 root/global 来源。不要启动旧 birthday-room-cn 包的 SQLite 后端，也不要在服务器创建第二份留言数据库。

3 Mbps 的服务器适合先小范围试用；媒体缓存未命中时仍受源站带宽限制。包内约 739 MiB 是全部资源体积，不是每次打开首页都会下载的大小。用户尚未购买 ESA，本方案不以 ESA 为前提。

## 准备和发布顺序

1. 确认服务器公网 IP、操作系统、现有站点和可用磁盘，准备服务器登录方式。仅通过私有本机文件配置 SSH；密码和私钥不放进本目录、GitHub 或网页。先检查现有配置，新增独立站点文件，不覆盖其他网站。
2. 备案审核期间可做本机验证、打包和服务器文件准备；正式域名入口在阿里云备案审核通过后开放。确认真实备案号并完成页面展示要求，不填虚构备案号。
3. 在服务器安装 Nginx、Python3，检查 mime.types 包含视频、音频和字体类型。本模板显式提供 mjs、wasm 的正确 Content-Type，保留静态媒体 Range/206 行为。nginx -t 必须通过后才能重载。
4. 解压压缩包到 /srv/birthday-cn/releases/唯一版本目录，运行 python3 verify-package.py 核对全部文件。包根目录含 public、nginx、manifest.json 和本文。旧 5fa1bb4d 包会把版本目录恢复为 0700，手动解压后必须将版本目录设为 0755，并给 public 目录及其内容提供读取/目录遍历权限；否则校验虽能通过，Nginx 仍可能返回 404。新打包脚本已将归档顶层目录设为 0755。网页目录不能放部署令牌、数据库或证书私钥；这些权限调整不应用于证书私钥目录。
5. 为 cfmcomjq.com 申请独立证书。可以使用阿里云数字证书管理服务并按验证方式签发；也可用支持自动续期的 ACME 客户端。证书与私钥放在 /etc/ssl/birthday-cn/fullchain.pem 和 privkey.pem，私钥保持最小权限。证书必须实际覆盖主域名，并严格通过域名及证书链验证。
6. 先在 ECS 使用正确主机名/SNI 验证主域名的证书和网站，再将根域名四条已知 GitHub A 记录切换为 ECS 的一个 DNS only A 记录。保留变更前值以便回滚；不能混用 GitHub 与 ECS 的 A 记录，不改 api 或名称服务器。随后将 GitHub Pages 绑定切换到 global.cfmcomjq.com，并为 global 添加 DNS only CNAME 指向原 GitHub Pages 主机；待 global 证书实际就绪后再启用该站强制 HTTPS。www 和旧 cn 的后续用途另行确认，不默认启用。当前只有 IPv4，不新增未知 IPv6/AAAA。
7. 若采用 HTTP-01，先启用 nginx/http-acme.conf，仅提供证书验证路径；若采用 DNS 验证，按证书服务要求添加验证记录。取得证书后，改用 nginx/site-https.conf，禁用临时 HTTP 配置；同一 server_name/端口不重复启用。将 /srv/birthday-cn/current 链接到已核验的版本目录，再执行 nginx -t 和重载。不要改变已有默认站点。
8. 完成下面的实际验收再分享国内链接。保留前一个版本目录和原 symlink 目标，回滚仅切回已知版本并重载 Nginx。DNS 回滚恢复本次变更前记录的根域名值，并对应恢复 GitHub Pages 的绑定。

## 验收

- HTTPS 证书覆盖 cfmcomjq.com，正常校验通过；HTTP 跳转国内 HTTPS，地址不跳到国外入口。
- HTML/JS/mjs/wasm/模型/字体正确加载；不存在的文件返回 404，不能返回首页伪装成功。/api/media/ 下的视频是静态文件，不得统一转发到 Cloudflare。
- 三题进房间、相册、本子随机音频、全部电视和微博视频、扭蛋抽取/恢复/三次限制均正常。
- 迷宫启动与返回、蛋糕完整制作到生日页、End、拍照/重拍/释放摄像头、手势模型和真实设备授权通过。
- 两个入口能读取同一批留言；新建/修改/删除、拒绝他人修改、冲突版本、失败草稿保留均通过，临时测试留言收回。
- 两个网址的 localStorage 分开：访客身份、自己的留言操作权限及扭蛋次数不自动跨域继承。本次不新增登录或身份同步功能。
- 在实际电信/移动/联通网络测试前端媒体与 Cloudflare API；国内前端并不自动保证境外 API 稳定。
- 国外 GitHub Pages 保留原部署内容，入口改为 global.cfmcomjq.com；其证书需要独立复查，不因国内证书签发而标记就绪。

## 后续同步

每次更新先在同一源码仓库验证。GitHub Actions 继续发布 site；重新生成并核验国内前端包，然后上传 ECS 新版本目录、验收和切换 current。包以 manifest.json 的 sourceCommit 与 SHA256 为准。打包不会复制后端部署令牌、SSH 文件、Git 历史或数据库。

官方参考：

- ECS IP 查看：https://help.aliyun.com/zh/ecs/user-guide/ip-address/
- ECS 建站与备案：https://help.aliyun.com/zh/ecs/user-guide/build-a-website/
- Cloudflare Worker 自定义域名：https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- Nginx 配置检查：https://nginx.org/en/docs/switches.html


## December9 audio and www recovery

The installed open-fix release remains the domestic base. `scripts/package-audio-update.py SOURCE_COMMIT OUTPUT_ARCHIVE` creates a five-file overlay (including one new shared audio helper), raises the verified manifest from 749 to 750 files, and preserves the actual ICP footer and existing guestbook metadata. It verifies the full release, backs up changed files, rolls back including the newly added file on failure, and supports repeat execution. No audio bytes, artwork, QQ Music links, guestbook contents or capacity change.

The helper keeps one original recording and one audio element per activation. After 12 seconds of stalled loading, or a network failure, it tries the same asset on the other existing frontend once. Both origins can still be unavailable; terminal failure and browser gesture restrictions require explicit retry. The notebook has an ephemeral loading/retry notice, the piano toggle indicates waiting/retry, and pending media is released on exit. No eager audio download is restored.

For the domestic server, upload `audio-fix.tgz` to `/root`, change directory to `/srv/birthday-cn/current`, extract the archive, and run `python3 audio-fix/apply.py`. Optionally run `python3 audio-fix/enable-www.py` before changing DNS. This separate helper checks the installed certificate covers www, retains the apex configuration, checks nginx syntax and conflicting vhost names, reloads only on success, and removes its new config if validation/reload fails. It does not change DNS. The existing certificate was verified directly against ECS IP 47.103.92.128 using SNI www.cfmcomjq.com without bypassing TLS verification.

Only after the server redirect succeeds, change the existing Cloudflare `www` record from the old GitHub Pages target to `CNAME cfmcomjq.com`, proxy status DNS only. Keep apex, global and api records unchanged. Verify HTTP and HTTPS www both redirect to https://cfmcomjq.com; the apex origin keeps the visitor's existing local ownership identity. DNS and nginx installation are not completed merely by preparing this package.


## December9 scene and guestbook recovery

The installed audio-fix release is the required domestic base (750 verified files). Build `view-fix.tgz` with `scripts/package-scene-guestbook-update.py SOURCE_COMMIT OUTPUT_ARCHIVE`. It replaces only art.js, paper-boats.js, paper-boats.css, wall-interactions.js, app.js and index.html, keeps 750 files and the actual ICP footer, verifies the entire release, backs up and rolls back on failure, and supports repeat installation. Upload to /root, enter /srv/birthday-cn/current, extract the archive and run `python3 view-fix/apply.py`. No nginx, DNS, certificate, audio, artwork bytes or database change occurs in this frontend overlay.

Scene artwork gets high fetch priority, a visible retry/return notice after slow loading, and a bounded attempt using the identical image on the global frontend when the domestic route stalls. Cross-origin image requests use anonymous CORS so canvas-based artwork remains readable. Normal art dimensions, alignment and the original opening animation remain intact. This improves failure recovery; it does not prove that shared ECS bandwidth is sufficient for every visitor.

During the current D1 quota outage, an expiring server-side public snapshot restores real paper-boat reading. The full export and generated Worker config stay private, outside Git and the frontend archive. Only public, active note fields are compiled into the Worker; they expire at the next UTC reset. See backend/QUOTA-RECOVERY.md. The frontend retains water, boats, archive and write entry; the quota notice appears only in the composer, with submission disabled until live service is available.
