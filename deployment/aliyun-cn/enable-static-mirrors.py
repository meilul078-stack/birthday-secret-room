#!/usr/bin/env python3
"""Allow the two existing frontends to read identical public static files."""
import os
import re
import subprocess
import sys
from pathlib import Path

HEADER = 'add_header Access-Control-Allow-Origin "*" always;'

def prepare(text):
    if 'server_name cfmcomjq.com;' not in text or 'root /srv/birthday-cn/current/public;' not in text:
        raise ValueError('Unexpected public site configuration')
    pattern = r'(?m)^(\s*)add_header X-Content-Type-Options nosniff always;[ \t]*$'
    anchors = list(re.finditer(pattern, text))
    if len(anchors) < 3:
        raise ValueError('Expected static file locations were not found')
    existing = re.findall(r'add_header\s+Access-Control-Allow-Origin[^;]*;', text)
    if existing:
        if len(existing) == len(anchors) and all(x == HEADER for x in existing):
            return text
        raise ValueError('Existing cross-origin policy needs review')
    return re.sub(pattern, lambda m: m.group(0) + '\n' + m.group(1) + HEADER, text)

def atomic(path, data, mode=0o644):
    temp = path.with_name(path.name + '.media-load.tmp')
    temp.write_bytes(data)
    temp.chmod(mode)
    os.replace(temp, path)

def main():
    if os.geteuid() != 0:
        raise SystemExit('Run this installer from the server root account')
    config = Path('/etc/nginx/conf.d/birthday-main.conf')
    old = config.read_bytes()
    new = prepare(old.decode()).encode()
    if old == new:
        print('Public static mirror access already enabled')
        return
    backup = Path(__file__).resolve().parent.parent / 'media-load-backup-20261209' / 'birthday-main.conf'
    backup.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    if backup.exists():
        raise SystemExit('Configuration backup already exists; inspect before retrying')
    backup.write_bytes(old)
    backup.chmod(0o600)
    try:
        atomic(config, new)
        subprocess.run(['nginx', '-t'], check=True)
        subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
    except BaseException:
        atomic(config, old)
        subprocess.run(['nginx', '-t'], check=True)
        subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
        print('Static mirror setup failed; original server configuration restored')
        raise
    print('Public static mirror access enabled')

if __name__ == '__main__':
    main()
