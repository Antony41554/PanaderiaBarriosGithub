"""Review Git publication candidates without printing private values."""
from pathlib import Path
import datetime
import json
import re
import subprocess

root = Path(__file__).resolve().parents[1]
result = subprocess.run(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=root, capture_output=True, check=True)
paths = sorted(set(p for p in result.stdout.decode('utf-8').split('\0') if p))
private = set()
for env in [*root.glob('.env*'), root/'.development/render/barrios.env', root/'.development/signing/release-signing.properties']:
    if not env.is_file():
        continue
    for line in env.read_text(encoding='utf-8-sig').splitlines():
        if '=' not in line or line.lstrip().startswith('#'):
            continue
        key, value = line.split('=', 1)
        value = value.strip().strip('"').strip("'")
        if re.search(r'SECRET|TOKEN|PASSWORD|DATABASE_URL|ACCESS_KEY', key, re.I) and len(value) > 8:
            private.add(value.encode())
accounts = root / '.development/accesos.json'
if accounts.exists():
    private.update(a['password'].encode() for a in json.loads(accounts.read_text(encoding='utf-8-sig')))
errors = []
for name in paths:
    parts = Path(name).parts
    if (name.startswith('.env') and name != '.env.example') or any(p in {'.development', '.neon', '.agents', '.codex', '.gradle', 'node_modules', 'build', 'dist'} for p in parts) or Path(name).suffix in {'.keystore', '.jks', '.p12', '.pfx', '.pbbackup'} or Path(name).name == 'local.properties':
        errors.append({'file': name, 'reason': 'PRIVATE_PATH'})
        continue
    file = root / name
    if not file.is_file():
        continue
    data = file.read_bytes()
    if any(v in data for v in private):
        errors.append({'file': name, 'reason': 'KNOWN_PRIVATE_VALUE'})
    if re.search(rb'postgres(?:ql)?://[^\s"\x00]+|GOCSPX-[A-Za-z0-9_-]+|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----', data):
        errors.append({'file': name, 'reason': 'SECRET_PATTERN'})
report = {'date': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'scope': 'Git candidates: excluded paths, known local private values and credential patterns; images reviewed separately, no claim of exhaustive security audit', 'files': len(paths), 'passed': not errors, 'errors': errors}
out = root / 'docs/evidencia/publication-review.json'
out.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')
print(json.dumps({'files':len(paths), 'passed':not errors, 'errors':errors}))
raise SystemExit(1 if errors else 0)
