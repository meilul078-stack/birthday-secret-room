#!/usr/bin/env python3
"""Package the reviewed opening announcement on top of the installed media release."""
import hashlib, io, json, re, sys, tarfile
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent

def digest(data):return hashlib.sha256(data).hexdigest()
def main():
 if len(sys.argv)!=3 or not re.fullmatch(r'[a-f0-9]{40}',sys.argv[1]):raise SystemExit('Usage: package-announcement-update.py SOURCE_COMMIT OUTPUT_ARCHIVE')
 commit,output=sys.argv[1],Path(sys.argv[2]);assert output.is_absolute() and not output.exists()
 packages=ROOT.parent/'发布包'
 with tarfile.open(packages/'birthday-root-update-20261203.tar.gz') as archive:manifest=json.load(archive.extractfile('manifest.json'))
 entries={e['path']:e for e in manifest['files']}
 for package,folder in [('photo-fix.tgz','photo-fix'),('boats500.tgz','boats500'),('open-fix.tgz','open-fix'),('audio-fix.tgz','audio-fix'),('view-fix.tgz','view-fix'),('loading-view.tgz','loading-view'),('media-load.tgz','media-load')]:
  with tarfile.open(packages/package) as archive:patch=json.load(archive.extractfile(folder+'/patch.json'))
  for name,v in patch.items():assert entries.get(name)==v['old'],name;entries[name]=v['new']
 assert len(entries)==760 and manifest['frontendOrigin']=='https://cfmcomjq.com'
 html=(ROOT/'site/index.html').read_text();runtime=json.loads(re.search(r'BirthdayRuntimeFiles=(\{[^\n]+?\});',html)[1])
 names=['splash-announcement.js','splash-announcement.css',runtime['boot'],runtime['css'],'app.js','index.html']
 payload={}
 for name in names:
  data=(ROOT/'site'/name).read_bytes()
  if name=='index.html':data=html.replace('</body>',(ROOT/'deployment/aliyun-cn/filing-footer.html').read_text()+'\n</body>').encode()
  payload['public/'+name]=data
 patch={name:{'old':entries.get(name),'new':{'path':name,'bytes':len(data),'sha256':digest(data)}} for name,data in payload.items()}
 script='''import hashlib,json,os,shutil,subprocess,sys
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parent
patch=json.loads((here/'patch.json').read_text())
manifest_path=root/'manifest.json'
manifest_bytes=manifest_path.read_bytes()
manifest=json.loads(manifest_bytes)
entries={e['path']:e for e in manifest['files']}
assert manifest['frontendOrigin']=='https://cfmcomjq.com' and len(entries) in {760,764},'Unexpected release'
def digest(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def verify():subprocess.run([sys.executable,str(root/'verify-package.py')],check=True)
if all(entries.get(n)==v['new'] and (root/n).is_file() and digest(root/n)==v['new']['sha256'] for n,v in patch.items()):
 verify();print('Opening announcement already installed');raise SystemExit(0)
verify()
for name,v in patch.items():
 assert entries.get(name)==v['old'],'Unexpected installed file: '+name
 if v['old'] is None:assert not (root/name).exists(),'New file already exists: '+name
 else:assert digest(root/name)==v['old']['sha256'],'Unexpected installed content: '+name
 assert digest(here/'payload'/name)==v['new']['sha256'],'Invalid update: '+name
backup=root/'announcement-backup-20261210'
assert not backup.exists(),'Backup already exists; inspect before retrying'
backup.mkdir(mode=0o700)
(backup/'manifest.json').write_bytes(manifest_bytes)
for name,v in patch.items():
 if v['old'] is not None:
  target=backup/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(root/name,target)
def replace(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 temp=path.with_name(path.name+'.announcement.tmp');temp.write_bytes(data);temp.chmod(0o644);os.replace(temp,path)
try:
 for name,v in patch.items():
  replace(root/name,(here/'payload'/name).read_bytes())
  entries[name]=v['new']
 manifest['files']=list(entries.values());manifest['bytes']=sum(e['bytes'] for e in manifest['files'])
 manifest['announcementUpdate']={'id':'announcement-20261210','sourceCommit':SOURCE_COMMIT,'modifiedFiles':list(patch)}
 replace(manifest_path,(json.dumps(manifest,ensure_ascii=False,indent=2)+'\\n').encode())
 verify()
except BaseException:
 for name,v in patch.items():
  if v['old'] is None:(root/name).unlink(missing_ok=True)
  else:replace(root/name,(backup/name).read_bytes())
 replace(manifest_path,manifest_bytes)
 print('Update failed; original files restored');raise
print('Opening announcement installed; reload the website')
'''.replace('SOURCE_COMMIT',repr(commit))
 files={'announcement/apply.py':script.encode(),'announcement/patch.json':(json.dumps(patch,ensure_ascii=False,indent=2)+'\n').encode(),**{'announcement/payload/'+n:d for n,d in payload.items()}}
 output.parent.mkdir(parents=True,exist_ok=True)
 with tarfile.open(output,'w:gz',format=tarfile.USTAR_FORMAT) as archive:
  for name,data in files.items():
   info=tarfile.TarInfo(name);info.mode=0o644;info.size=len(data);archive.addfile(info,io.BytesIO(data))
 with tarfile.open(output) as archive:
  assert set(archive.getnames())==set(files)
  for name,data in files.items():assert archive.extractfile(name).read()==data
 Path(str(output)+'.sha256').write_text(digest(output.read_bytes())+'  '+output.name+'\n')
 print(json.dumps({'archive':str(output),'bytes':output.stat().st_size,'sha256':digest(output.read_bytes()),'modifiedFiles':names,'verifiedFilesAfter':764}))
if __name__=='__main__':main()
