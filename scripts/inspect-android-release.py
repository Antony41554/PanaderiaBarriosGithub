"""Verify signed APKs using the installed SDK. Never open the private keystore."""
from pathlib import Path
from zipfile import ZipFile
import datetime
import hashlib
import json
import os
import re
import subprocess

root = Path(__file__).resolve().parents[1]
sdk = root / '.development/android-sdk/build-tools/37.0.0'
java = Path(os.environ['JAVA_HOME']) / 'bin/java.exe'
origin = 'https://panaderiabarrios.onrender.com'
certificate = '25b097e724c6c86bc007c200a7df40ff0d09b7ba126a90c6a618958a4d42ed4d'
artifacts = []
for project, package in [('apps/mobile/android', 'pe.barrios.panaderia'), ('apps/android-native', 'pe.barrios.operaciones')]:
    for test in [False, True]:
        path = root / project / ('app/build/outputs/apk/androidTest/release/app-release-androidTest.apk' if test else 'app/build/outputs/apk/release/app-release.apk')
        verified = subprocess.run([str(java), '-jar', str(sdk/'lib/apksigner.jar'), 'verify', '--verbose', '--print-certs', str(path)], capture_output=True, text=True)
        badging = subprocess.run([str(sdk/'aapt.exe'), 'dump', 'badging', str(path)], capture_output=True, text=True, check=True).stdout
        manifest = subprocess.run([str(sdk/'aapt.exe'), 'dump', 'xmltree', str(path), 'AndroidManifest.xml'], capture_output=True, text=True, check=True).stdout
        fingerprint = re.search(r'certificate SHA-256 digest: ([a-f0-9]+)', verified.stdout)
        sha1 = re.search(r'certificate SHA-1 digest: ([a-f0-9]+)', verified.stdout)
        checks = {
            'signatureValid': verified.returncode == 0,
            'expectedCertificate': bool(fingerprint and fingerprint[1] == certificate),
            'expectedPackage': f"package: name='{package + ('.test' if test else '')}'" in badging,
            'nonDebuggable': 'application-debuggable' not in badging,
        }
        if not test:
            checks['cleartextDisabled'] = bool(re.search(r'android:usesCleartextTraffic[^\n]*\(type 0x12\)0x0', manifest))
            checks['backupDisabled'] = bool(re.search(r'android:allowBackup[^\n]*\(type 0x12\)0x0', manifest))
            with ZipFile(path) as apk:
                checks['publicApiOriginInDex'] = any(origin.encode() in apk.read(name) for name in apk.namelist() if re.fullmatch(r'classes\d*\.dex', name))
        artifacts.append({
            'artifact': path.relative_to(root).as_posix(), 'kind': 'test' if test else 'application',
            'package': package + ('.test' if test else ''), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            'bytes': path.stat().st_size, 'certificateSha256': fingerprint[1] if fingerprint else None,
            'certificateSha1': sha1[1] if sha1 else None, 'checks': checks, 'passed': all(checks.values()),
        })
report = {
    'date': datetime.datetime.now(datetime.timezone.utc).isoformat(), 'origin': origin,
    'scope': 'APK release y test firmados sin ofuscación; validación SDK de certificado, paquete, manifest y URL compilada. No acredita ejecución ni OAuth.',
    'buildIncident': 'Intentos R8 e instrumentación previos conservados en incidents.json. Decisión técnica reversible: minifyEnabled=false para preservar ABI entre producto y APK de pruebas; se conservan firma, HTTPS y flags de seguridad. No se exige ofuscación como mecanismo de autorización.',
    'artifacts': artifacts, 'passed': all(item['passed'] for item in artifacts),
    'keyCustody': 'Clave/contraseñas solo en .development/signing excluido de Git; copia independiente pendiente del titular.',
}
out = root / 'docs/evidencia/android-release/build.json'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps(report, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
print(json.dumps({'artifacts': len(artifacts), 'passed': report['passed'], 'failedChecks': [{ 'package': x['package'], 'checks': [k for k,v in x['checks'].items() if not v]} for x in artifacts if not x['passed']]}))
raise SystemExit(0 if report['passed'] else 1)
