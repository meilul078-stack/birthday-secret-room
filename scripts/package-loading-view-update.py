#!/usr/bin/env python3
"""Build quiet loading and complete artwork overlay for the installed domestic view release."""
import hashlib
import io
import json
import re
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

def sha(data):
    return hashlib.sha256(data).hexdigest()

def main():
    if len(sys.argv) != 3 or not re.fullmatch(r'[a-f0-9]{40}', sys.argv[1]):
        raise SystemExit('Usage: package-loading-view-update.py SOURCE_COMMIT OUTPUT_ARCHIVE')
    commit, output = sys.argv[1], Path(sys.argv[2])
    if not output.is_absolute() or output.exists():
        raise SystemExit('Use a new absolute output path')
    packages = ROOT.parent / '发布包'
    with tarfile.open(packages / 'birthday-root-update-20261203.tar.gz') as archive:
        manifest = json.load(archive.extractfile('manifest.json'))
    entries = {entry['path']: entry for entry in manifest['files']}
    with tarfile.open(packages / 'photo-fix.tgz') as archive:
        photo = json.load(archive.extractfile('photo-fix/patch.json'))
    for name, entry in photo.items():
        assert entries[name] == entry['old'], 'Unexpected photo base'
        entries[name] = entry['new']
    with tarfile.open(packages / 'boats500.tgz') as archive:
        boats = json.load(archive.extractfile('boats500/patch.json'))
    for name, entry in boats.items():
        assert entries[name] == entry['old'], 'Unexpected guestbook base'
        entries[name] = entry['new']
    with tarfile.open(packages / 'open-fix.tgz') as archive:
        startup = json.load(archive.extractfile('open-fix/patch.json'))
    for name, entry in startup.items():
        assert entries[name] == entry['old'], 'Unexpected startup base'
        entries[name] = entry['new']
    with tarfile.open(packages / 'audio-fix.tgz') as archive:
        audio = json.load(archive.extractfile('audio-fix/patch.json'))
    for name, entry in audio.items():
        assert entries.get(name) == entry['old'], 'Unexpected audio base'
        entries[name] = entry['new']
    with tarfile.open(packages / 'view-fix.tgz') as archive:
        view = json.load(archive.extractfile('view-fix/patch.json'))
    for name, entry in view.items():
        assert entries.get(name) == entry['old'], 'Unexpected view base'
        entries[name] = entry['new']
    assert len(entries) == 750 and manifest['frontendOrigin'] == 'https://cfmcomjq.com'
    payload = {}
    # Entry HTML is last so browsers start the new import chain after its dependencies.
    for name in ['art.js', 'styles.css', 'house-arrival.js', 'loading.js', 'birthday-flow.js', 'app.js', 'index.html']:
        data = (ROOT / 'site' / name).read_bytes()
        assert not any(word in data.decode() for word in ['示例访客', '本地预览 · 示例留言', '尚未发布'])
        if name == 'index.html':
            html = data.decode()
            assert html.count('</body>') == 1 and 'birthday-filing' not in html
            data = html.replace('</body>', (ROOT / 'deployment/aliyun-cn/filing-footer.html').read_text() + '\n</body>').encode()
        payload['public/' + name] = data
    patch = {name: {'old': entries.get(name), 'new': {'path': name, 'bytes': len(data), 'sha256': sha(data)}} for name, data in payload.items()}
    script = '''import hashlib,json,os,shutil,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
patch=json.loads((here/'patch.json').read_text())
manifest_path=root/'manifest.json'
manifest_bytes=manifest_path.read_bytes()
manifest=json.loads(manifest_bytes)
assert manifest['frontendOrigin']=='https://cfmcomjq.com' and len(manifest['files'])==750,'Unexpected release'
def digest(path):
 h=hashlib.sha256()
 with path.open('rb') as f:
  for block in iter(lambda:f.read(1048576),b''):h.update(block)
 return h.hexdigest()
entries={e['path']:e for e in manifest['files']}
def verify():subprocess.run([sys.executable,str(root/'verify-package.py')],check=True)
if all(entries.get(n)==v['new'] and (root/n).is_file() and digest(root/n)==v['new']['sha256'] for n,v in patch.items()):
 verify();print('Loading and artwork update already installed');raise SystemExit(0)
verify()
for name,v in patch.items():
 assert entries.get(name)==v['old'],'Unexpected installed file: '+name
 if v['old'] is None:assert not (root/name).exists(),'New file already exists: '+name
 else:assert digest(root/name)==v['old']['sha256'],'Unexpected file content: '+name
 assert digest(here/'payload'/name)==v['new']['sha256'],'Invalid update: '+name
backup=root/'loading-view-backup-20261209'
assert not backup.exists(),'Backup already exists; inspect before retrying'
backup.mkdir(mode=0o700)
(backup/'manifest.json').write_bytes(manifest_bytes)
for name in patch:
 if patch[name]['old'] is not None:
  target=backup/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/name,target)
def replace(path,data):
 temp=path.with_name(path.name+'.loading-view.tmp');temp.write_bytes(data);temp.chmod(0o644);os.replace(temp,path)
try:
 for name,v in patch.items():
  replace(root/name,(here/'payload'/name).read_bytes())
  if name in entries:entries[name].update(v['new'])
  else:entries[name]=v['new'];manifest['files'].append(entries[name])
 manifest['bytes']=sum(e['bytes'] for e in manifest['files'])
 manifest['loadingUpdate']={'id':'loading-view-20261209','sourceCommit':SOURCE_COMMIT,'modifiedFiles':list(patch)}
 replace(manifest_path,(json.dumps(manifest,ensure_ascii=False,indent=2)+'\\n').encode())
 verify()
except BaseException:
 for name,v in patch.items():
  if v['old'] is None:
   if (root/name).exists():(root/name).unlink()
  else:replace(root/name,(backup/name).read_bytes())
 replace(manifest_path,manifest_bytes)
 print('Update failed; original files restored');raise
print('Loading and artwork update installed; reload the website')
'''.replace('SOURCE_COMMIT', repr(commit))
    files = {'loading-view/apply.py': script.encode(), 'loading-view/patch.json': (json.dumps(patch, ensure_ascii=False, indent=2) + '\n').encode(), **{'loading-view/payload/' + name: data for name, data in payload.items()}}
    output.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(output, 'w:gz', format=tarfile.USTAR_FORMAT) as archive:
        for name, data in files.items():
            member = tarfile.TarInfo(name)
            member.mode, member.size = 0o644, len(data)
            archive.addfile(member, io.BytesIO(data))
    with tarfile.open(output) as archive:
        assert set(archive.getnames()) == set(files)
        for name, data in files.items():
            assert archive.extractfile(name).read() == data
    digest = sha(output.read_bytes())
    Path(str(output) + '.sha256').write_text(digest + '  ' + output.name + '\n')
    print(json.dumps({'archive': str(output), 'bytes': output.stat().st_size, 'sha256': digest, 'runtimeFiles': list(payload)}))

if __name__ == '__main__':
    main()
