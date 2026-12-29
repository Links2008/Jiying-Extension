# 即影浏览器插件一键热更新注册脚本（无需管理员权限，自动同时支持 Edge 与 Chrome）。
param([switch]$Silent, [string]$ExtensionDirectory)
$ErrorActionPreference = "Stop"

$base = $PSScriptRoot
$candidates = if ($ExtensionDirectory) { @($ExtensionDirectory) } else { @(
    $base,
    (Join-Path $base "即影插件"),
    (Join-Path $base "extension"),
    (Join-Path (Split-Path $base -Parent) "extension"),
    (Split-Path $base -Parent)
) }

$extDir = $null
foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath (Join-Path $c "manifest.json") -PathType Leaf)) {
        $extDir = (Resolve-Path -LiteralPath $c).Path
        break
    }
}

if (-not $extDir) {
    Write-Host "[失败] 未找到即影插件目录（缺少 manifest.json）。" -ForegroundColor Red
    Write-Host "请将本脚本放在「即影插件」文件夹内或同级目录后双击运行。"
    if (-not $Silent) { Read-Host "按回车键退出" | Out-Null }
    exit 1
}

$manifest = [IO.File]::ReadAllText((Join-Path $extDir 'manifest.json')) | ConvertFrom-Json
if ($manifest.key -cne "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAl1qPxVCDyFLaHirsbWtIPqQrSLjlPdj2GGDfyZtDygMUYefNhFl5c3vrMvq3evKkduHV/MdQyoHHW5TIzB+muQcGxpAJ21wdemGa23Vwv8q+2xJgCAQegpABBUufpe/h9raFFKNMa3qeCU8OMBa1lKoVp8dJYXsnxOEGlFzUra9KDa/MxEfV9kL8W7Y2mHVXcgBwoT0N4BiGlIKp9n3eaRNLuz0tMSFnmu1bc7E9dcSRUq8mD2vohqFk/Gkd+wA7K0rqzKBVn8EYJ7+gnKD3go9VKKAU+JJdQL6LBIpuF8lxbSUk6k9RET141XJxtuezxJOBIvmGlcMueCg3bo26mwIDAQAB" -or
    $manifest.background.service_worker -ne 'background.js' -or $manifest.permissions -notcontains 'nativeMessaging') {
    throw '目标目录不是支持一键更新的即影插件，请选择本次发行包中的“即影插件”目录。'
}
if ($extDir -notmatch '^[a-z]:\\' -or (Get-Item -LiteralPath $extDir).Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw '请解压至本机普通目录，不能使用链接、网络盘或临时压缩包预览目录。'
}
$hostDir = Join-Path $env:LOCALAPPDATA "JiyingExtensionUpdater"
if (-not (Test-Path -LiteralPath $hostDir)) {
    New-Item -Path $hostDir -ItemType Directory -Force | Out-Null
}

Copy-Item -LiteralPath (Join-Path $base "host.cmd") -Destination (Join-Path $hostDir "host.cmd") -Force
Copy-Item -LiteralPath (Join-Path $base "host.ps1") -Destination (Join-Path $hostDir "host.ps1") -Force

Copy-Item -LiteralPath (Join-Path $base "desktop.ps1") -Destination (Join-Path $hostDir "desktop.ps1") -Force

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$installId = [Guid]::NewGuid().ToString("N")
$markerPath = Join-Path $extDir "jiying-install.json"
if (Test-Path -LiteralPath $markerPath) {
    if ((Get-Item -LiteralPath $markerPath).Attributes -band [IO.FileAttributes]::ReparsePoint) { throw '安装标识路径异常。' }
    $prior = [IO.File]::ReadAllText($markerPath) | ConvertFrom-Json
    if ($prior.installId -cmatch '^[a-f0-9]{32}$') { $installId = $prior.installId }
}
[IO.File]::WriteAllText($markerPath, (@{ installId = $installId } | ConvertTo-Json -Compress), $utf8NoBom)
$cfgJson = (@{ extensionDir = $extDir; installId = $installId } | ConvertTo-Json -Compress)
[System.IO.File]::WriteAllText((Join-Path $hostDir "config.json"), $cfgJson, $utf8NoBom)

$nmObj = @{
    name = "com.jiying.extension_updater"
    description = "Jiying Extension Local Hot Updater"
    path = (Join-Path $hostDir "host.cmd")
    type = "stdio"
    allowed_origins = @("chrome-extension://dgmojgapobdgjmcjocckjagngfeopjpe/")
}
$nmJson = $nmObj | ConvertTo-Json -Depth 4
$manifestPath = Join-Path $hostDir "com.jiying.extension_updater.json"
[System.IO.File]::WriteAllText($manifestPath, $nmJson, $utf8NoBom)

foreach ($reg in @(
    "HKCU:\Software\Microsoft\Edge\NativeMessagingHosts\com.jiying.extension_updater",
    "HKCU:\Software\Google\Chrome\NativeMessagingHosts\com.jiying.extension_updater"
)) {
    New-Item -Path $reg -Force | Out-Null
    Set-ItemProperty -Path $reg -Name "(default)" -Value $manifestPath
}

Write-Host ""
Write-Host "[成功] 已为即影插件启用一键热更新！" -ForegroundColor Green
Write-Host "插件目录：$extDir"
Write-Host "宿主目录：$hostDir"
Write-Host ""
Write-Host "以后可在侧栏顶部点「立即更新」，或在设置中开启「空闲时自动热更新」。"
Write-Host "初次使用请加载上面的插件目录。从无助手旧版迁移后，可重启浏览器或重新加载一次使新权限生效。"
Write-Host ""
if (-not $Silent) { Read-Host "按回车键退出" | Out-Null }
exit 0
