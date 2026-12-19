$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (!(Get-Command flutter -ErrorAction SilentlyContinue)) { throw 'Installez Flutter SDK et ajoutez flutter/bin au PATH.' }
if (!(Test-Path web) -or !(Test-Path android)) { & .\init_flutter.ps1 }
flutter pub get
if ($LASTEXITCODE -ne 0) { throw 'flutter pub get a echoue.' }
flutter run -d chrome --web-port=8081 --dart-define=API_URL=http://localhost:8080/api/sprint2
