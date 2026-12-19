#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
flutter create --platforms=android,web --project-name pizza_petes_mobile "$tmp/project"
for d in android web; do [ -d "$d" ] || cp -R "$tmp/project/$d" "$d"; done
python3 - <<'PY'
from pathlib import Path
p=Path('android/app/src/main/AndroidManifest.xml'); s=p.read_text()
if 'android.permission.INTERNET' not in s:s=s.replace('<application','<uses-permission android:name="android.permission.INTERNET" />\n    <application',1)
if 'android:usesCleartextTraffic' not in s:s=s.replace('<application','<application android:usesCleartextTraffic="true"',1)
p.write_text(s)
PY
flutter pub get
