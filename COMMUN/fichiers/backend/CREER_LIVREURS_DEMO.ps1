# Local demo only. Run after starting Spring Boot.
$ErrorActionPreference = 'Stop'
$base = 'http://localhost:8080/api/sprint2'
$secure = Read-Host 'Choose a demo password (at least 8 characters)' -AsSecureString
$pass = [System.Net.NetworkCredential]::new('', $secure).Password
if ($pass.Length -lt 8) { throw 'Password too short.' }
$adminEmail = Read-Host 'Admin email (admin@pizza.com by default)'
if (!$adminEmail) { $adminEmail = 'admin@pizza.com' }
$adminSecure = Read-Host 'Admin password' -AsSecureString
$adminPass = [System.Net.NetworkCredential]::new('', $adminSecure).Password
$session = Invoke-RestMethod -Uri "$base/auth/login" -Method Post -ContentType 'application/json' -Body (@{email=$adminEmail;password=$adminPass} | ConvertTo-Json)
if ($session.user.role -ne 'ADMIN') { throw 'Administrator account required.' }
$headers = @{ Authorization = "Bearer $($session.token)" }
foreach ($first in @('Ahmed','Youssef','Sami','Amine')) {
    $email = $first.ToLower() + '.livreur@pizza.test'
    $users = Invoke-RestMethod -Uri "$base/admin/users" -Headers $headers
    $user = $users | Where-Object { $_.email -eq $email } | Select-Object -First 1
    if (!$user) {
        $body = @{prenom=$first;nom='Livreur Demo';email=$email;adresse='Bizerte';ville='Bizerte';etat='Bizerte';password=$pass;confirmPassword=$pass;role='LIVREUR'}
        $user = Invoke-RestMethod -Uri "$base/auth/register" -Method Post -ContentType 'application/json' -Body ($body | ConvertTo-Json)
        Invoke-RestMethod -Uri "$base/admin/users/$($user.id)" -Method Put -Headers $headers -ContentType 'application/json' -Body '{"active":true}' | Out-Null
        Write-Host "Created and activated: $email"
    } else { Write-Host "Already exists: $email (unchanged)" }
}
Write-Host 'Sign in as each driver and enable availability in Flutter.'
