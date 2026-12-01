# 国内前端 · 阿里云 ECS + Cloudflare 后端

选定方案：国外入口 cfmcomjq.com 保留 GitHub Pages；国内入口 cn.cfmcomjq.com 使用阿里云 ECS；两者调用 api.cfmcomjq.com 上同一个 Cloudflare Workers/D1。保留 Cloudflare 名称服务器、原主域名和 api 记录，只为 cn 增加 DNS only 的 A 记录。国内入口不按访客所在地自动跳转。

本目录是待部署配置。备案状态为审核中，服务器访问尚未配置；尚未在 ECS 安装网站、修改 cn DNS 或签发国内入口证书。不得把“已打包”写成“国内网站已上线”。服务器 IP 保存在被 Git 忽略的 target.local.json，不随发布包输出。

## 使用哪个前端

使用 birthday-room-github/site 的当前版本。scripts/package-cn-frontend.mjs 将其原样复制到包内 public；游戏、字体、模型、声音、图片和视频均在包内。浏览器已有 pages-api.js 将留言请求转到 Cloudflare，后端来源已为 cn 配置。不要启动旧 birthday-room-cn 包的 SQLite 后端，也不要在服务器创建第二份留言数据库。

3 Mbps 的服务器适合先小范围试用；媒体缓存未命中时仍受源站带宽限制。包内约 739 MiB 是全部资源体积，不是每次打开首页都会下载的大小。用户尚未购买 ESA，本方案不以 ESA 为前提。

## 准备和发布顺序

1. 确认服务器公网 IP、操作系统、现有站点和可用磁盘，准备服务器登录方式。仅通过私有本机文件配置 SSH；密码和私钥不放进本目录、GitHub 或网页。先检查现有配置，新增独立站点文件，不覆盖其他网站。
2. 备案审核期间可做本机验证、打包和服务器文件准备；正式域名入口在阿里云备案审核通过后开放。确认真实备案号并完成页面展示要求，不填虚构备案号。
3. 在服务器安装 Nginx、Python3，检查 mime.types 包含视频、音频和字体类型。本模板显式提供 mjs、wasm 的正确 Content-Type，保留静态媒体 Range/206 行为。nginx -t 必须通过后才能重载。
4. 解压压缩包到 /srv/birthday-cn/releases/唯一版本目录，运行 python3 verify-package.py 核对全部文件。包根目录含 public、nginx、manifest.json 和本文。Nginx 需要对 public 有只读权限；网页目录不能放部署令牌、数据库或证书私钥。
5. 为 cn.cfmcomjq.com 申请独立证书。可以使用阿里云数字证书管理服务并按验证方式签发；也可用支持自动续期的 ACME 客户端。证书与私钥放在 /etc/ssl/birthday-cn/fullchain.pem 和 privkey.pem，私钥保持最小权限。不要关闭源站 TLS 校验、复用不覆盖 cn 的证书或依赖 GitHub Pages 的证书。
6. ICP 通过并准备上线后，在 Cloudflare 为 cn 添加 DNS only 的 A 记录到真实 ECS 公网 IP。保持已有 @、www、api 和名称服务器；不能将 api 的 Workers 管理记录删除。若 cn 已存在冲突记录，先核对，不覆盖未知配置。当前只有 IPv4，不新增未知 IPv6/AAAA。
7. 若采用 HTTP-01，先启用 nginx/http-acme.conf，仅提供证书验证路径；若采用 DNS 验证，按证书服务要求添加验证记录。取得证书后，改用 nginx/site-https.conf，禁用临时 HTTP 配置；同一 server_name/端口不重复启用。将 /srv/birthday-cn/current 链接到已核验的版本目录，再执行 nginx -t 和重载。不要改变已有默认站点。
8. 完成下面的实际验收再分享国内链接。保留前一个版本目录和原 symlink 目标，回滚仅切回已知版本并重载 Nginx。域名 DNS 回滚也只恢复 cn 的已记录原值。

## 验收

- HTTPS 证书覆盖 cn.cfmcomjq.com，正常校验通过；HTTP 跳转国内 HTTPS，地址不跳到国外入口。
- HTML/JS/mjs/wasm/模型/字体正确加载；不存在的文件返回 404，不能返回首页伪装成功。/api/media/ 下的视频是静态文件，不得统一转发到 Cloudflare。
- 三题进房间、相册、本子随机音频、全部电视和微博视频、扭蛋抽取/恢复/三次限制均正常。
- 迷宫启动与返回、蛋糕完整制作到生日页、End、拍照/重拍/释放摄像头、手势模型和真实设备授权通过。
- 两个入口能读取同一批留言；新建/修改/删除、拒绝他人修改、冲突版本、失败草稿保留均通过，临时测试留言收回。
- 两个网址的 localStorage 分开：访客身份、自己的留言操作权限及扭蛋次数不自动跨域继承。本次不新增登录或身份同步功能。
- 在实际电信/移动/联通网络测试前端媒体与 Cloudflare API；国内前端并不自动保证境外 API 稳定。
- 国外 GitHub Pages 保留原部署与入口；其尚未就绪的证书需要独立复查，不因国内包准备完成而标记恢复。

## 后续同步

每次更新先在同一源码仓库验证。GitHub Actions 继续发布 site；重新生成并核验国内前端包，然后上传 ECS 新版本目录、验收和切换 current。包以 manifest.json 的 sourceCommit 与 SHA256 为准。打包不会复制后端部署令牌、SSH 文件、Git 历史或数据库。

官方参考：

- ECS IP 查看：https://help.aliyun.com/zh/ecs/user-guide/ip-address/
- ECS 建站与备案：https://help.aliyun.com/zh/ecs/user-guide/build-a-website/
- Cloudflare Worker 自定义域名：https://developers.cloudflare.com/workers/configuration/routing/custom-domains/
- Nginx 配置检查：https://nginx.org/en/docs/switches.html
