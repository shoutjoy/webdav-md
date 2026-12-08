$ErrorActionPreference = 'Stop'
$repoPath = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$outputPath = Join-Path $repoPath 'dist_exe'
New-Item -ItemType Directory -Path $outputPath -Force | Out-Null
$compilerPath = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compilerPath)) { throw '.NET Framework 4.x C# compiler not found.' }
Add-Type -AssemblyName System.Drawing
$iconPath = Join-Path $PSScriptRoot 'launcher.ico'
$bitmap = New-Object Drawing.Bitmap 48,48
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = 'AntiAlias'
$graphics.Clear([Drawing.Color]::FromArgb(79,70,229))
$pen = New-Object Drawing.Pen ([Drawing.Color]::White),4
$pen.StartCap = 'Round'; $pen.EndCap = 'Round'
$points = [Drawing.PointF[]]@([Drawing.PointF]::new(10,14),[Drawing.PointF]::new(17,35),[Drawing.PointF]::new(24,21),[Drawing.PointF]::new(31,35),[Drawing.PointF]::new(38,14))
$graphics.DrawLines($pen,$points)
$icon = [Drawing.Icon]::FromHandle($bitmap.GetHicon())
$iconStream = [IO.File]::Create($iconPath)
try { $icon.Save($iconStream) } finally { $iconStream.Dispose(); $icon.Dispose(); $pen.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }
& $compilerPath /nologo /target:winexe /platform:anycpu /optimize+ /codepage:65001 "/out:$outputPath\WebDAV-Launcher.exe" "/win32icon:$iconPath" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:Microsoft.CSharp.dll /reference:System.Security.dll /reference:System.Web.Extensions.dll (Join-Path $PSScriptRoot 'Launcher.cs') (Join-Path $PSScriptRoot 'Design.cs') (Join-Path $PSScriptRoot 'LocalLogin.cs') (Join-Path $PSScriptRoot 'Tray.cs') (Join-Path $PSScriptRoot 'PublishedSite.cs')
if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }
Copy-Item -LiteralPath (Join-Path $outputPath 'WebDAV-Launcher.exe') -Destination (Join-Path $outputPath 'WebDAV-MDpro-Launcher.exe') -Force
Write-Output "Built: $outputPath\WebDAV-Launcher.exe (legacy filename updated too)"
