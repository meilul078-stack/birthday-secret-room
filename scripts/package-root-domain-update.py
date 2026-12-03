#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Build a small, verified overlay for the already-uploaded 5fa1bb4d release."""
import copy
import hashlib
import io
import json
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BASE_SHA = '539eacb4dca8cad38bab8e3e34c059dbdce6afa58dea688c11e31cd80f1eafdb'

def digest_file(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()

def main():
    if len(sys.argv) != 3:
        raise SystemExit('Usage: script BASE_ARCHIVE NEW_PATCH_ARCHIVE')
    source, output = map(Path, sys.argv[1:])
    if not source.is_absolute() or not output.is_absolute():
        raise SystemExit('Use absolute paths')
    if output.exists() or Path(str(output) + '.sha256').exists():
        raise SystemExit('Refusing to overwrite output')
    if digest_file(source) != BASE_SHA:
        raise SystemExit('Base archive checksum mismatch')
    with tarfile.open(source, 'r:gz') as t:
        original = json.load(t.extractfile('./manifest.json'))
        index = t.extractfile('./public/index.html').read().decode('utf-8')
    if original['sourceCommit'] != '5fa1bb4de8828021cab509b1e0c8908a39b555e3':
        raise SystemExit('Unexpected base source revision')
    if index.count('</body>') != 1 or 'birthday-filing' in index:
        raise SystemExit('Unexpected base HTML')
    templates = ROOT / 'deployment/aliyun-cn'
    footer = (templates / 'filing-footer.html').read_text(encoding='utf-8')
    if '蜀ICP备2026077213号-1' not in footer or 'https://beian.miit.gov.cn/' not in footer:
        raise SystemExit('Missing actual ICP number or link')
    changes = {'public/index.html': index.replace('</body>', footer + '\n</body>').encode('utf-8')}
    for name in ['nginx/site-https.conf', 'nginx/http-acme.conf', 'README.md']:
        changes[name] = (templates / name).read_bytes()
    manifest = copy.deepcopy(original)
    entries = {e['path']: e for e in manifest['files']}
    if not set(changes).issubset(entries):
        raise SystemExit('Patch would introduce unexpected manifest entries')
    for name, data in changes.items():
        entries[name].update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
    manifest.update(frontendOrigin='https://cfmcomjq.com', overseasOrigin='https://global.cfmcomjq.com',
                    icpStatus='approved-user-reported', icpNumber='蜀ICP备2026077213号-1',
                    icpFooterStatus='included-on-domestic-home-routes', publiclyDeployed=False,
                    bytes=sum(e['bytes'] for e in manifest['files']))
    manifest['deploymentPatch'] = {'id': 'root-domain-20261203', 'baseArchiveSha256': BASE_SHA,
                                   'baseSourceCommit': original['sourceCommit'],
                                   'modifiedFiles': sorted(changes), 'preparedFromWorkingTree': True}
    changes['manifest.json'] = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode('utf-8')
    # Verify the complete resulting release by streaming unchanged files from the base.
    seen = set()
    with tarfile.open(source, 'r|gz') as t:
        for member in t:
            if not member.isfile():
                if member.issym() or member.islnk():
                    raise SystemExit('Unexpected link in base archive')
                continue
            name = member.name.removeprefix('./')
            if name == 'manifest.json':
                continue
            if name not in entries or name in seen:
                raise SystemExit('Unexpected/duplicate base file: ' + name)
            seen.add(name)
            h = hashlib.sha256()
            if name in changes:
                data = changes[name]
                size = len(data)
                h.update(data)
            else:
                size = 0
                f = t.extractfile(member)
                for block in iter(lambda: f.read(1024 * 1024), b''):
                    size += len(block)
                    h.update(block)
            if size != entries[name]['bytes'] or h.hexdigest() != entries[name]['sha256']:
                raise SystemExit('Result verification failed: ' + name)
    if seen != set(entries):
        raise SystemExit('Missing files in base archive')
    output.parent.mkdir(parents=True, exist_ok=True)
    # Explicit USTAR entries exclude macOS metadata and all unrelated local files.
    with tarfile.open(output, 'w:gz', format=tarfile.USTAR_FORMAT) as t:
        for name, data in sorted(changes.items()):
            info = tarfile.TarInfo(name)
            info.size, info.mode, info.mtime = len(data), 0o644, 0
            t.addfile(info, io.BytesIO(data))
    with tarfile.open(output, 'r:gz') as t:
        if set(t.getnames()) != set(changes):
            raise SystemExit('Unexpected output archive entries')
        for member in t:
            if t.extractfile(member).read() != changes[member.name]:
                raise SystemExit('Output archive content mismatch')
    sha = digest_file(output)
    Path(str(output) + '.sha256').write_text(sha + '  ' + output.name + '\n', encoding='utf-8')
    print(json.dumps({'archive': str(output), 'sha256': sha, 'archiveBytes': output.stat().st_size,
                      'patchedFiles': len(changes) - 1, 'verifiedResultFiles': len(seen),
                      'frontendOrigin': manifest['frontendOrigin'], 'publiclyDeployed': False}))

if __name__ == '__main__':
    main()
