# Ad Blocker San — Windows Desktop Installer v1.0.3
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Ad Blocker San - Windows Desktop Installer v1.0.3" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan

$browsers = @(
    @{ Name = "Google Chrome"; Path = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" },
    @{ Name = "Microsoft Edge"; Path = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe" },
    @{ Name = "Brave"; Path = "$env:ProgramFiles\BraveSoftware\Brave-Browser\Application\brave.exe" },
    @{ Name = "Opera"; Path = "$env:LOCALAPPDATA\Programs\Opera\opera.exe" },
    @{ Name = "Mozilla Firefox"; Path = "$env:ProgramFiles\Mozilla Firefox\firefox.exe" }
)

Write-Host "`nDetecting installed browsers:"
foreach ($b in $browsers) {
    if (Test-Path $b.Path) {
        Write-Host "  [FOUND] $($b.Name)" -ForegroundColor Green
    }
}

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$agentPath = Join-Path (Split-Path -Parent $scriptDir) "src\local-agent.mjs"

Write-Host "`nStarting local Desktop Installer agent on http://127.0.0.1:47821..."
Write-Host "Keep this window open while clicking 'Install Automatically' on the website.`n"
node $agentPath
