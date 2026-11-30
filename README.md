# birthday-secret-room


目标仓库：meilul078-stack/birthday-secret-room。此目录为GitHub Pages准备，完整网站在site/；Actions发布该目录。Cloudflare/Supabase整合版另保存在birthday-room-cloud，没有被覆盖。

预期项目路径：`/birthday-secret-room/`。完整素材与两个游戏均随仓库提供；MediaPipe脚本、WASM及模型已解压为静态文件，不依赖Worker返回压缩头。

GitHub Pages只托管静态网站。页面、音乐、视频和游戏保留；跨访客共享留言及蛋糕画作保存尚未连接后端，页面会明确显示未连接，不会伪装保存成功。原Sites/D1历史记录未迁移。可随后接入Cloudflare Worker + Supabase。

当前后端方案已改为 Cloudflare Workers + D1，准备文件在 backend/，尚未获得有效部署授权，尚未上线；Supabase 不参与本次后端。详见 backend/README.md。

对外域名目标为 https://cfmcomjq.com/，以去除访客地址中的账号名称；当前尚未配置阿里云 DNS 和 GitHub 域名绑定，详见 deployment/custom-domain/README.md。网站路径已经准备为同时兼容项目目录和域名根目录。

公开访问的Pages网址以GitHub实际发布返回为准，当前不绑定cfmcomjq.com。用户已同意公开此仓库的源码与素材，使用GitHub Pages发布；原Cloudflare/Supabase方案另行保留。

本地预览：`node scripts/preview.mjs`。发布前在仓库Settings → Pages选择GitHub Actions。此目录需作为仓库根目录推送，保留.github目录。不要把整个24生日工作区推送上去。
