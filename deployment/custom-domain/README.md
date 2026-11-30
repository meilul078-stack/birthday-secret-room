# 对外访问域名

目标地址为 `https://cfmcomjq.com/`。此访问地址不包含 GitHub 用户名。仓库仍保留在原有 GitHub 账号中，不更改账号名或仓库所有权。

2026-11-29 检查：域名由阿里云 DNS 管理（dns19.hichina.com、dns20.hichina.com），尚无网站 A 记录；GitHub Pages 尚未绑定自定义域名。此目录的 CNAME 是待切换配置，不在当前发布目录，尚未触发跳转。

网站使用相对路径，兼容 GitHub Pages 的项目目录和自定义域名的根目录。蛋糕小游戏独立打开时也会返回同一域名的生日页。Cloudflare Workers + D1 共享留言后端已部署，前端已准备连接；中国大陆访问 Workers 默认域名仍有网络限制。

## 切换顺序

1. 在 GitHub Settings → Pages → Custom domain 中绑定 `cfmcomjq.com`；不要在阿里云添加记录后长时间留下未绑定的 GitHub Pages 域名。
2. 阿里云控制台 → 云解析 DNS → cfmcomjq.com → 解析设置，添加以下 4 条记录。线路和 TTL 保持默认。

| 主机记录 | 类型 | 记录值 |
|---|---|---|
| @ | A | 185.199.108.153 |
| @ | A | 185.199.109.153 |
| @ | A | 185.199.110.153 |
| @ | A | 185.199.111.153 |

3. 确认权威及公共 DNS 均返回上面地址，GitHub Pages DNS 检查通过，然后等待 GitHub 签发证书并启用 Enforce HTTPS。
4. 将本目录 CNAME 文件复制到 site/CNAME，提交发布，检查正式域名照片、视频、游戏及返回入口。
5. Cloudflare 后端 ALLOWED_ORIGINS 已加入 `https://cfmcomjq.com`，域名切换时仍需验证真实浏览器跨域连接。更换网站来源后浏览器存储彼此独立，不能自动继承原来源访客身份。

DNS 可能需要最长 24 小时传播；只有 DNS、绑定和 HTTPS 都验证成功后，才能将目标域名作为已上线地址交付。切换前继续保持当前 Pages 可用，不把尚不可访问的域名当作正式地址。

参考：[GitHub 自定义域名文档](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)、[HTTPS 文档](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https)。
