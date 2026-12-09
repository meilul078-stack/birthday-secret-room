#!/usr/bin/env python3
"""Install only the www redirect; validate nginx and restore on failure."""
import os
import shutil
import ssl
import subprocess
import time
from pathlib import Path

assert os.geteuid() == 0, 'Run as the server administrator'
here = Path(__file__).resolve().parent
source = here / 'www-redirect.conf'
if not source.exists():
    source = here / 'nginx/www-redirect.conf'
expected = source.read_bytes()
target = Path('/etc/nginx/conf.d/birthday-www.conf')
assert not target.is_symlink(), 'Refusing to replace a linked configuration'
assert not target.exists() or target.read_bytes() == expected, 'Existing www configuration needs review'
certificate = ssl._ssl._test_decode_cert('/etc/ssl/birthday-cn/fullchain.pem')
names = {name for kind, name in certificate.get('subjectAltName', []) if kind == 'DNS'}
assert names & {'www.cfmcomjq.com', '*.cfmcomjq.com'}, 'Installed certificate does not cover www'
assert ssl.cert_time_to_seconds(certificate['notAfter']) > time.time(), 'Certificate has expired'
nginx = shutil.which('nginx') or '/usr/sbin/nginx'

def check():
    result = subprocess.run([nginx, '-t'], stdout=subprocess.PIPE, stderr=subprocess.PIPE, universal_newlines=True)
    assert result.returncode == 0 and 'conflicting server name' not in result.stderr.lower(), result.stderr

check()
if target.exists():
    print('WWW redirect already installed; update only the www DNS record')
    raise SystemExit(0)
temporary = target.with_suffix('.tmp')
try:
    temporary.write_bytes(expected)
    temporary.chmod(0o644)
    os.replace(temporary, target)
    check()
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except BaseException:
    if target.exists():
        target.unlink()
    if temporary.exists():
        temporary.unlink()
    check()
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
    print('WWW configuration failed; the original website configuration was restored')
    raise
print('WWW redirect installed; now set only the www DNS record to CNAME cfmcomjq.com, DNS only')
