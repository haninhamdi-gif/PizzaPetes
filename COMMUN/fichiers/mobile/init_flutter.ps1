$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
# Generate missing Flutter platform scaffolding without overwriting application sources.
$temp = Join-Path ([System.IO.Path]::GetTempPath()) ('pizza_flutter_' + [guid]::NewGuid().ToString('N'))
try {
  flutter create --platforms=android,web --project-name pizza_petes_mobile $temp
  if ($LASTEXITCODE -ne 0) { throw 'flutter create a échoué' }
  foreach ($folder in @('android','web')) { if (!(Test-Path $folder)) { Copy-Item (Join-Path $temp $folder) -Destination $folder -Recurse } }
  $manifest = 'android/app/src/main/AndroidManifest.xml'
  $xml = Get-Content $manifest -Raw
  if ($xml -notmatch 'android.permission.INTERNET') { $xml = $xml -replace '<application', '<uses-permission android:name="android.permission.INTERNET" />`n    <application' ; $xml = $xml.Replace('`n',"`n") }
  if ($xml -notmatch 'android:usesCleartextTraffic') { $xml = $xml -replace '<application', '<application android:usesCleartextTraffic="true"' }
  Set-Content $manifest $xml -Encoding UTF8
  flutter pub get
  if ($LASTEXITCODE -ne 0) { throw 'flutter pub get a échoué' }
} finally { if (Test-Path $temp) { Remove-Item $temp -Recurse -Force } }
