$ErrorActionPreference = 'Stop'
$repoPath = Split-Path (Split-Path $PSScriptRoot -Parent) -Parent
$exePath = Join-Path $repoPath 'dist_exe\WebDAV-Launcher.exe'
$linkPath = Join-Path ([Environment]::GetFolderPath('Programs')) 'WebDAV\WebDAV 개발 서버.lnk'
$menuPaths = @('Software\Classes\Directory\Background\shell\WebDAVMDproDev', 'Software\Classes\Directory\shell\WebDAVMDproDev', 'Software\Classes\DesktopBackground\Shell\WebDAVMDproDev')
$legacyLinkPath = Join-Path ([Environment]::GetFolderPath('Programs')) 'WebDAV MDpro\WebDAV MDpro 개발 서버.lnk'
if (Test-Path -LiteralPath $legacyLinkPath) { throw 'Existing legacy shortcut found; refusing to alter it in a test.' }
if (Test-Path -LiteralPath $linkPath) { throw 'Existing shortcut found; refusing to alter an existing registration.' }
foreach ($menuPath in $menuPaths) {
    $existingKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($menuPath)
    if ($existingKey) { $existingKey.Dispose(); throw 'Existing context registration found; refusing to alter it.' }
}
$assembly = [Reflection.Assembly]::LoadFile($exePath)
$launcherType = $assembly.GetType('Launcher')
$flags = [Reflection.BindingFlags]'NonPublic,Static'
$shortcutMethod = $launcherType.GetMethod('Shortcut', $flags)
$contextMethod = $launcherType.GetMethod('RegisterContextMenu', $flags)
try {
    $shortcutMethod.Invoke($null, @($true)) | Out-Null
    $shellObject = New-Object -ComObject WScript.Shell
    $shortcutObject = $shellObject.CreateShortcut($linkPath)
    if ($shortcutObject.TargetPath -ne $exePath -or $shortcutObject.Arguments -ne '--start') { throw "Shortcut mismatch: target=$($shortcutObject.TargetPath); expected=$exePath; args=$($shortcutObject.Arguments)" }
    [Runtime.InteropServices.Marshal]::FinalReleaseComObject($shortcutObject) | Out-Null
    [Runtime.InteropServices.Marshal]::FinalReleaseComObject($shellObject) | Out-Null
    $contextMethod.Invoke($null, @($true)) | Out-Null
    foreach ($menuPath in $menuPaths) {
        $commandKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey("$menuPath\command")
        try { if ($commandKey.GetValue('') -ne ('"' + $exePath + '" --start')) { throw 'Context command mismatch.' } }
        finally { $commandKey.Dispose() }
    }
}
finally {
    $shortcutMethod.Invoke($null, @($false)) | Out-Null
    $contextMethod.Invoke($null, @($false)) | Out-Null
}
if (Test-Path -LiteralPath $linkPath) { throw 'Shortcut removal failed.' }
foreach ($menuPath in $menuPaths) {
    $remainingKey = [Microsoft.Win32.Registry]::CurrentUser.OpenSubKey($menuPath)
    if ($remainingKey) { $remainingKey.Dispose(); throw 'Context removal failed.' }
}
'PASS: Start menu shortcut + three HKCU context menus registered, verified, removed.' | Set-Content (Join-Path $repoPath 'dist_exe\registration-test.txt') -Encoding UTF8
