#!/usr/bin/env python3
import hashlib,json
from pathlib import Path
root=Path(__file__).resolve().parent
manifest=json.loads((root/'manifest.json').read_text())
for entry in manifest['files']:
    relative=Path(entry['path'])
    if relative.is_absolute() or '..' in relative.parts:
        raise SystemExit('Unsafe manifest path')
    path=root/relative
    if path.is_symlink() or not path.is_file():
        raise SystemExit('Missing/unsafe file: '+str(relative))
    if path.stat().st_size!=entry['bytes']:
        raise SystemExit('Size mismatch: '+str(relative))
    with path.open('rb') as file:
        digest=hashlib.file_digest(file,'sha256').hexdigest() if hasattr(hashlib,'file_digest') else None
        if digest is None:
            h=hashlib.sha256()
            for part in iter(lambda:file.read(1024*1024),b''):h.update(part)
            digest=h.hexdigest()
    if digest!=entry['sha256']:
        raise SystemExit('Checksum mismatch: '+str(relative))
print(json.dumps({'verifiedFiles':len(manifest['files']),'frontendOrigin':manifest['frontendOrigin'],'backendOrigin':manifest['backendOrigin'],'sourceCommit':manifest['sourceCommit']},ensure_ascii=False))
