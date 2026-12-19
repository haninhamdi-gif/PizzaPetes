# Exécuter depuis backend : powershell -ExecutionPolicy Bypass -File .\lancer-backend.ps1
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$port = Read-Host 'Port PostgreSQL (5433 par défaut ; vérifier dans pgAdmin)'
if ([string]::IsNullOrWhiteSpace($port)) { $port = '5433' }
if ($port -notmatch '^\d+$' -or [int]$port -lt 1 -or [int]$port -gt 65535) { throw 'Port invalide' }
if (-not (Test-NetConnection localhost -Port ([int]$port) -InformationLevel Quiet)) { throw "Aucun service ne répond sur localhost:$port. Vérifier PostgreSQL." }
$db = Read-Host 'Nom de la base existante (pizzapetes par défaut)'
if ([string]::IsNullOrWhiteSpace($db)) { $db = 'pizzapetes' }
$env:DB_URL = "jdbc:postgresql://localhost:$port/$db"
$env:DB_USER = Read-Host 'Utilisateur PostgreSQL (postgres par défaut)'
if ([string]::IsNullOrWhiteSpace($env:DB_USER)) { $env:DB_USER = 'postgres' }
function Read-Secret([string]$prompt) {
  $sec = Read-Host $prompt -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  try { [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}
$env:DB_PASSWORD = Read-Secret 'Mot de passe PostgreSQL'
$env:ADMIN_EMAIL = Read-Host 'Email admin (admin@pizza.com par défaut)'
if ([string]::IsNullOrWhiteSpace($env:ADMIN_EMAIL)) { $env:ADMIN_EMAIL = 'admin@pizza.com' }
$env:ADMIN_PASSWORD = Read-Secret 'Mot de passe administrateur de test (8 caractères minimum)'
if ($env:ADMIN_PASSWORD.Length -lt 8) { throw 'Mot de passe admin trop court.' }
try { & .\mvnw.cmd spring-boot:run; if ($LASTEXITCODE -ne 0) { throw 'Démarrage échoué. Rechercher la première ligne Caused by ou PSQLException.' } }
finally { Remove-Item Env:DB_PASSWORD,Env:ADMIN_PASSWORD -ErrorAction SilentlyContinue }
