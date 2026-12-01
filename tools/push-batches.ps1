# Uploads the Magana commits to GitHub one at a time (small pushes survive slow connections).
# The first push may open a GitHub sign-in window: sign in there, and the rest continues by itself.
$git = Join-Path $env:LOCALAPPDATA 'GitHubDesktop\app-3.6.7\resources\app\git\cmd\git.exe'
if (-not (Test-Path $git)) {
  $git = Get-ChildItem (Join-Path $env:LOCALAPPDATA 'GitHubDesktop') -Recurse -Filter git.exe |
    Where-Object { $_.FullName -like '*\cmd\git.exe' } | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
}
Set-Location (Split-Path $PSScriptRoot -Parent)
# Only the commits GitHub doesn't have yet (so a re-run continues where it stopped)
& $git fetch -q origin 2>$null
$remoteHas = (& $git rev-parse -q --verify origin/main 2>$null)
$commits = if ($remoteHas) { @(& $git rev-list --reverse origin/main..main) } else { @(& $git rev-list --reverse main) }
if (-not $commits.Count) { Write-Host "Nothing to upload: GitHub is already up to date." -ForegroundColor Green; exit 0 }
$i = 0
foreach ($c in $commits) {
  $i++
  $msg = & $git log -1 --format=%s $c
  $ok = $false
  for ($try = 1; $try -le 8 -and -not $ok; $try++) {
    Write-Host "[$i/$($commits.Count)] $msg (try $try)" -ForegroundColor Cyan
    & $git push origin "$($c):refs/heads/main"
    $ok = ($LASTEXITCODE -eq 0)
    if (-not $ok) { Start-Sleep -Seconds 15 }
  }
  if (-not $ok) { Write-Host "Stopped: could not upload '$msg'. Check the connection and run this again; finished parts are kept." -ForegroundColor Red; exit 1 }
}
& $git branch --set-upstream-to=origin/main main | Out-Null
Write-Host "All done: everything is on GitHub." -ForegroundColor Green
