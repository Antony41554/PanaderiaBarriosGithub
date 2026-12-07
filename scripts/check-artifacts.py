"""Inspect built web/APK bytes for local secret values without printing them."""
from pathlib import Path
from zipfile import ZipFile
import datetime
import hashlib
import json
import re

root = Path(__file__).resolve().parents[1]
values = set()
for env in [*root.glob('.env*'), root/'.development/render/barrios.env', root/'.development/signing/release-signing.properties']:
    if not env.is_file():
        continue
    for line in env.read_text(encoding='utf-8-sig').splitlines():
        if '=' not in line or line.lstrip().startswith('#'):
            continue
        key, value = line.split('=', 1)
        value = value.strip().strip('"').strip("'")
        if re.search(r'SECRET|TOKEN|PASSWORD|DATABASE_URL|ACCESS_KEY', key, re.I) and len(value)>8:
            values.add(value.encode())
accounts = root / '.development/accesos.json'
if accounts.exists():
    values.update(a['password'].encode() for a in json.loads(accounts.read_text(encoding='utf-8-sig')))
checks = []
pattern = re.compile(rb'postgres(?:ql)?://[^\s"\x00]+|GOCSPX-[A-Za-z0-9_-]+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----')
def clean(data):
    return not any(v in data for v in values) and not pattern.search(data)
for path in (root / 'apps/web/dist').rglob('*'):
    if path.is_file():
        checks.append({'artifact':path.relative_to(root).as_posix(),'passed':bool(clean(path.read_bytes()))})
for path in [root/project/'app/build/outputs/apk'/variant/f'app-{variant}.apk' for project in ['apps/mobile/android', 'apps/android-native'] for variant in ['debug', 'release']]:
    if not path.is_file():
        continue
    ok=True
    with ZipFile(path) as apk:
        for name in apk.namelist():
            if not clean(apk.read(name)):
                ok=False
    checks.append({'artifact':path.relative_to(root).as_posix(),'passed':ok,'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size})
report={'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'scope':'Comparación de valores locales privados (incluidos Render y contraseñas de firma) y patrones en web/APK debug/release presentes descomprimidos; no sustituye auditoría de penetración ni análisis exhaustivo de historial/logs','checks':checks,'passed':all(c['passed'] for c in checks)}
out=root/'docs/evidencia/artifact-results.json'
out.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'checked':len(checks),'passed':report['passed']}))
raise SystemExit(0 if report['passed'] else 1)
