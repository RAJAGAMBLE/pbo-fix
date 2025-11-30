# Wrapper to run the project server helper from workspace root
# Usage (from any folder):
#   powershell -ExecutionPolicy Bypass -File "D:\bismillah fix pbo\run-server.ps1"

$script = Join-Path -Path (Split-Path -Parent $MyInvocation.MyCommand.Path) -ChildPath 'vehicle-booking-system\scripts\run-server.ps1'
if (-not (Test-Path $script)) {
    Write-Error "Helper script not found: $script"
    exit 1
}
# Run the helper script using the same PowerShell instance (preserve interactive behavior)
& $script
