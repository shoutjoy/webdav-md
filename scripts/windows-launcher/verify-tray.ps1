$ErrorActionPreference = 'Stop'
$repoPath = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$checkPath = Join-Path $repoPath ('.tmp/tray-check-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $checkPath -Force | Out-Null
$compilerPath = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
$sources = @('Launcher.cs', 'Design.cs', 'LocalLogin.cs', 'Tray.cs', 'PublishedSite.cs', 'TrayChecks.cs') | ForEach-Object { Join-Path $PSScriptRoot $_ }
& $compilerPath /nologo /target:exe /main:TrayChecks /codepage:65001 "/out:$checkPath/tray-checks.exe" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:Microsoft.CSharp.dll /reference:System.Security.dll /reference:System.Web.Extensions.dll $sources
if ($LASTEXITCODE -ne 0) { throw 'Tray checks compilation failed.' }
& (Join-Path $checkPath 'tray-checks.exe') $checkPath
if ($LASTEXITCODE -ne 0) { throw 'Tray checks failed.' }
Write-Output "Evidence: $checkPath"
