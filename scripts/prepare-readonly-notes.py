#!/usr/bin/env python3
"""Build a private, expiring Worker snapshot from the current D1 export."""
import datetime
import json
import os
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
source, output = (Path(value).resolve() for value in sys.argv[1:])
assert ROOT not in output.parents, 'The private config must remain outside the repository'
database = sqlite3.connect(':memory:')
database.row_factory = sqlite3.Row
database.executescript(source.read_text())
notes = [dict(row) for row in database.execute('SELECT id,name,body,color,page,slot,version,created_at AS createdAt FROM notes WHERE deleted_at IS NULL ORDER BY created_at DESC,id DESC')]
assert len(notes) <= 2000 and all(set(note) == {'id','name','body','color','page','slot','version','createdAt'} for note in notes)
captured = datetime.datetime.fromtimestamp(source.stat().st_mtime, datetime.timezone.utc)
expires = (captured + datetime.timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
assert captured <= datetime.datetime.now(datetime.timezone.utc) < expires, 'Export has expired; obtain a fresh one'
snapshot = {'capturedAt':captured.isoformat(), 'expiresAt':expires.isoformat(), 'notes':notes}
config = json.loads((ROOT/'backend/wrangler.json').read_text())
assert config['vars']['NOTES_COUNTERS_ENABLED'] == 'false'
config['main'] = str(ROOT/'backend/index.js')
config['d1_databases'][0]['migrations_dir'] = str(ROOT/'backend/migrations')
config['define'] = {'__PUBLIC_READONLY_SNAPSHOT__':json.dumps(snapshot, ensure_ascii=True, separators=(',',':'))}
output.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
fd = os.open(str(output), os.O_WRONLY|os.O_CREAT|os.O_EXCL, 0o600)
with os.fdopen(fd,'w') as file:
    json.dump(config,file,ensure_ascii=True)
print(json.dumps({'publicNotes':len(notes),'expiresAt':snapshot['expiresAt'],'ownerFieldsIncluded':False,'deletedRowsIncluded':False,'config':str(output)}))
