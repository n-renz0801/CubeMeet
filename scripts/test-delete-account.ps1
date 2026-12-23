# Hosted check of the delete-account function. It REALLY deletes the account you type in.
# Run from the repo folder. Use a throwaway account only.

$envValues = @{}
foreach ($line in Get-Content -LiteralPath ".env") {
  if ($line -match '^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$') { $envValues[$Matches[1]] = $Matches[2].Trim() }
}
$baseUrl = $envValues["EXPO_PUBLIC_SUPABASE_URL"]
$apiKey = $envValues["EXPO_PUBLIC_SUPABASE_KEY"]

function Send-Json($Path, $Body, $Token) {
  $headers = @{ apikey = $apiKey }
  if ($Token) { $headers["Authorization"] = "Bearer $Token" }
  $bytes = [Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Compress))
  try {
    $res = Invoke-WebRequest -UseBasicParsing -Method Post -Uri "$baseUrl$Path" -Headers $headers -ContentType "application/json" -Body $bytes
    return @{ Status = [int]$res.StatusCode; Body = ($res.Content | ConvertFrom-Json) }
  } catch {
    if (-not $_.Exception.Response) { throw }
    return @{ Status = [int]$_.Exception.Response.StatusCode.value__; Body = $null }
  }
}

function Write-Check($Name, $Actual, $Expected) {
  $word = "FAIL"
  if ($Actual -eq $Expected) { $word = "PASS" }
  Write-Host "$word  $Name (got $Actual, expected $Expected)"
}

$email = Read-Host "Email of the THROWAWAY account"
$secure = Read-Host "Its password" -AsSecureString
$plain = (New-Object System.Net.NetworkCredential("", $secure)).Password
if ((Read-Host "Type DELETE to delete $email") -cne "DELETE") { Write-Host "Cancelled."; exit }

$login = Send-Json "/auth/v1/token?grant_type=password" @{ email = $email; password = $plain } $null
if ($login.Status -ne 200) { Write-Host "Could not log in (status $($login.Status))."; exit 1 }
$token = $login.Body.access_token

$r = Send-Json "/functions/v1/delete-account" @{ password = $plain } $null
Write-Check "no session is refused" $r.Status 401
$r = Send-Json "/functions/v1/delete-account" @{ password = "Wrong-password-1" } $token
Write-Check "wrong password is refused" $r.Status 403
$r = Send-Json "/functions/v1/delete-account" @{ password = $plain } $token
Write-Check "right password deletes" $r.Status 200
if ($r.Status -eq 200) {
  $r = Send-Json "/auth/v1/token?grant_type=password" @{ email = $email; password = $plain } $null
  Write-Check "the deleted account cannot log in" $r.Status 400
}
