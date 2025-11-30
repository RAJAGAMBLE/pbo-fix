# Stop any process listening on port 8000 and start the Java SimpleServer in a new PowerShell window
# Usage: From project root run: .\scripts\run-server.ps1

$projectRoot = (Resolve-Path -Path (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) '..')).Path
Write-Host "Project root: $projectRoot"

# find PID listening on 8000 (try modern cmdlet first, fallback to netstat parsing)
$pid = $null
if (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue) {
    try {
        $conn = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
        if ($conn) { $pid = $conn.OwningProcess }
    } catch {}
}

if (-not $pid) {
    $line = netstat -ano | Select-String ":8000"
    if ($line) {
        # naive parse: last token is PID
        $parts = ($line -replace '\s+',' ').Trim().Split(' ')
        $pid = $parts[-1]
    }
}

if ($pid) {
    Write-Host "Found process using port 8000: PID $pid. Stopping it..." -ForegroundColor Yellow
    try {
        Stop-Process -Id $pid -Force -ErrorAction Stop
        Start-Sleep -Milliseconds 500
    } catch {
        $err = $_
        # use single-quoted strings + concatenation to avoid parser issues with $ and ':' in strings
        Write-Warning ('Could not stop PID ' + $pid + ': ' + $err.ToString())
    }
} else {
    Write-Host "No process found on port 8000." -ForegroundColor Green
}

# Start server in a new PowerShell window so it stays interactive
$psCmd = "cd '$projectRoot'; java -cp out com.example.vehicle.SimpleServer"
Write-Host "Starting server in a new PowerShell window..." -ForegroundColor Cyan
Start-Process -FilePath powershell.exe -ArgumentList "-NoExit","-Command",$psCmd -WorkingDirectory $projectRoot
Write-Host "Done. A new window should open running the server." -ForegroundColor Green
