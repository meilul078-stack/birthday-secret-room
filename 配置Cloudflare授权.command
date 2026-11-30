#!/bin/bash
set -e
cd -- "$(dirname -- "$0")/backend"
umask 077
printf 'Cloudflare 账户 ID（32 位字符）：'
IFS= read -r cf_account_id
if [[ ! "$cf_account_id" =~ ^[a-f0-9]{32}$ ]]; then
  printf '\n账户 ID 格式不正确，未保存。\n'
  exit 1
fi
printf 'Cloudflare API Token（粘贴时不会显示）：'
IFS= read -rs cf_deploy_token
printf '\n'
if [[ ! "$cf_deploy_token" =~ ^[A-Za-z0-9_-]+$ ]]; then
  printf 'Token 格式不正确，未保存。\n'
  exit 1
fi
printf 'CLOUDFLARE_ACCOUNT_ID=%s\nCLOUDFLARE_API_TOKEN=%s\n' "$cf_account_id" "$cf_deploy_token" > .env.cloudflare.local
chmod 600 .env.cloudflare.local
unset cf_deploy_token
printf '已保存本机部署授权，文件不会提交 GitHub。可返回聊天告诉我“已配置 Cloudflare”。\n'
printf '按回车关闭。'
IFS= read -r cf_done
