# 即影浏览器插件本地热更新宿主（Native Messaging，零第三方依赖）。
# 仅响应固定扩展 ID，仅从固定 GitHub 官方发布地址拉取并校验 SHA-256 后原地替换插件目录。
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$script:HostVersion = "2.0.0"
$script:FeedUrl = "https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json"
$script:ReleaseBase = "https://github.com/Links2008/Jiying-Extension/releases/download"
$script:ExpectedKey = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAl1qPxVCDyFLaHirsbWtIPqQrSLjlPdj2GGDfyZtDygMUYefNhFl5c3vrMvq3evKkduHV/MdQyoHHW5TIzB+muQcGxpAJ21wdemGa23Vwv8q+2xJgCAQegpABBUufpe/h9raFFKNMa3qeCU8OMBa1lKoVp8dJYXsnxOEGlFzUra9KDa/MxEfV9kL8W7Y2mHVXcgBwoT0N4BiGlIKp9n3eaRNLuz0tMSFnmu1bc7E9dcSRUq8mD2vohqFk/Gkd+wA7K0rqzKBVn8EYJ7+gnKD3go9VKKAU+JJdQL6LBIpuF8lxbSUk6k9RET141XJxtuezxJOBIvmGlcMueCg3bo26mwIDAQAB"
$script:AllowedExtensions = @(".js", ".mjs", ".html", ".css", ".json", ".txt", ".png")
$script:ConfigPath = Join-Path $PSScriptRoot "config.json"
$script:Stdin = [Console]::OpenStandardInput()
$script:Stdout = [Console]::OpenStandardOutput()
$script:Utf8 = New-Object System.Text.UTF8Encoding($false)

function Send-Message {
    param([hashtable]$Payload)
    $json = $Payload | ConvertTo-Json -Compress -Depth 14
    $bytes = $script:Utf8.GetBytes($json)
    if ($bytes.Length -gt 1000000) {
        $bytes = $script:Utf8.GetBytes((@{ ok = $false; request = $Payload.request; error = "目录或任务数据过多，请分批读取。" } | ConvertTo-Json -Compress))
    }
    $lenBytes = [BitConverter]::GetBytes([UInt32]$bytes.Length)
    $script:Stdout.Write($lenBytes, 0, 4)
    $script:Stdout.Write($bytes, 0, $bytes.Length)
    $script:Stdout.Flush()
}

function Read-Exact {
    param([int]$Count)
    $buf = New-Object byte[] $Count
    $offset = 0
    while ($offset -lt $Count) {
        $n = $script:Stdin.Read($buf, $offset, $Count - $offset)
        if ($n -le 0) { return $null }
        $offset += $n
    }
    return ,$buf
}

function Read-Message {
    $lenBuf = Read-Exact 4
    if ($null -eq $lenBuf) { return $null }
    $len = [BitConverter]::ToUInt32($lenBuf, 0)
    if ($len -eq 0 -or $len -gt 1048576) { return $null }
    $bodyBuf = Read-Exact ([int]$len)
    if ($null -eq $bodyBuf) { return $null }
    $json = $script:Utf8.GetString($bodyBuf)
    return $json | ConvertFrom-Json
}

function Assert-NormalPath {
    param([string]$Path)
    $pathRoot = [IO.Path]::GetPathRoot($Path)
    if ($pathRoot -notmatch '^[a-z]:\\$') { throw "即影插件需放在本机磁盘。" }
    $cursor = [IO.Path]::GetFullPath($Path)
    while ($cursor -and $cursor -ne $pathRoot) {
        if ([IO.File]::Exists($cursor) -or [IO.Directory]::Exists($cursor)) {
            if (([IO.File]::GetAttributes($cursor) -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
                throw "插件路径包含重定向目录或链接，请使用普通文件夹。"
            }
        }
        $cursor = [IO.Path]::GetDirectoryName($cursor)
    }
}

function Read-ExtensionManifest {
    param([string]$Path)
    Assert-NormalPath $Path
    $manifest = [IO.File]::ReadAllText($Path, $script:Utf8) | ConvertFrom-Json
    if ($manifest.manifest_version -ne 3 -or [string]$manifest.key -cne $script:ExpectedKey -or
        $manifest.background.service_worker -cne 'background.js' -or $manifest.side_panel.default_path -cne 'sidepanel.html') {
        throw "扩展标识或入口与即影不匹配。"
    }
    Assert-ValidReleaseInput ([string]$manifest.version) ('0' * 64)
    return $manifest
}

function Get-TargetDirectory {
    if (-not [IO.File]::Exists($script:ConfigPath)) { throw "未找到助手配置，请重新运行启用脚本。" }
    $cfg = [IO.File]::ReadAllText($script:ConfigPath, $script:Utf8) | ConvertFrom-Json
    $dir = [IO.Path]::GetFullPath([string]$cfg.extensionDir).TrimEnd('\')
    if ($dir.Length -le 3 -or -not [IO.Directory]::Exists($dir)) { throw "插件目录已移动，请重新启用更新助手。" }
    Assert-NormalPath $dir
    $marker = Join-Path $dir 'jiying-install.json'
    Assert-NormalPath $marker
    if (-not [IO.File]::Exists($marker) -or $cfg.installId -notmatch '^[a-f0-9]{32}$') { throw "未找到即影安装标识，请重新启用更新助手。" }
    $registration = [IO.File]::ReadAllText($marker, $script:Utf8) | ConvertFrom-Json
    if ($registration.installId -cne $cfg.installId) { throw "插件目录与已登记的安装不一致。" }
    $manifest = Read-ExtensionManifest (Join-Path $dir 'manifest.json')
    return @{ dir = $dir; version = [string]$manifest.version; installId = [string]$cfg.installId }
}

function Assert-ValidReleaseInput {
    param([string]$Version, [string]$Sha256)
    if ($Version -cnotmatch '^(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){2,3}\z' -or
        @($Version.Split('.') | Where-Object { [int]$_ -gt 65535 }).Count) { throw "版本号格式无效。" }
    if ($Sha256 -cnotmatch '^[a-f0-9]{64}\z') { throw "校验值格式无效。" }
}

function Read-PublishedFeed {
    $request = [Net.HttpWebRequest]::Create($script:FeedUrl)
    $request.UserAgent = "Jiying-Extension-Updater/$($script:HostVersion)"
    $request.Timeout = 18000
    $request.ReadWriteTimeout = 18000
    $request.AllowAutoRedirect = $false
    $request.CachePolicy = New-Object Net.Cache.RequestCachePolicy([Net.Cache.RequestCacheLevel]::NoCacheNoStore)
    $response = $request.GetResponse()
    try {
        if ([int]$response.StatusCode -ne 200 -or $response.ContentLength -gt 16384) { throw "GitHub 清单响应不正确。" }
        $reader = New-Object IO.StreamReader($response.GetResponseStream(), $script:Utf8)
        try {
            $buffer = New-Object char[] 16385
            $count = $reader.ReadBlock($buffer, 0, $buffer.Length)
            if ($count -gt 16384) { throw "更新清单过大。" }
            $release = [string]::new($buffer, 0, $count) | ConvertFrom-Json
        } finally { $reader.Dispose() }
    } finally { $response.Dispose() }
    if ($release.product -cne 'Jiying-Extension' -or $release.channel -cne 'stable') { throw "版本来源不匹配。" }
    return $release
}

function Open-OfficialDownload {
    param([Uri]$Uri)
    for ($i = 0; $i -lt 6; $i++) {
        if ($Uri.Scheme -cne 'https' -or -not $Uri.IsDefaultPort -or $Uri.UserInfo -or
            $Uri.Host -notin @('github.com','release-assets.githubusercontent.com','objects.githubusercontent.com','github-releases.githubusercontent.com')) {
            throw "更新地址必须来自官方 GitHub 发布服务。"
        }
        $req = [Net.HttpWebRequest]::Create($Uri)
        $req.UserAgent = "Jiying-Extension-Updater/$($script:HostVersion)"
        $req.Timeout = 20000
        $req.ReadWriteTimeout = 20000
        $req.AllowAutoRedirect = $false
        $response = $req.GetResponse()
        if ([int]$response.StatusCode -eq 200) { return $response }
        try {
            if ([int]$response.StatusCode -notin @(301,302,303,307,308) -or -not $response.Headers['Location']) { throw "更新包响应无效。" }
            $Uri = [Uri]::new($Uri, $response.Headers['Location'])
        } finally { $response.Dispose() }
    }
    throw "GitHub 下载跳转次数过多。"
}

function Get-Sha256Hex {
    param([string]$FilePath)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $fs = [System.IO.File]::OpenRead($FilePath)
    try {
        $hash = $sha.ComputeHash($fs)
        return ([BitConverter]::ToString($hash)).Replace("-", "").ToLowerInvariant()
    } finally {
        $fs.Dispose()
        $sha.Dispose()
    }
}

function Download-ReleaseZip {
    param([string]$Url, [string]$DestPath)
    $resp = Open-OfficialDownload ([Uri]$Url)
    try {
        $total = $resp.ContentLength
        if ($total -gt 33554432) { throw "安装包体积超出限制。" }
        $inStream = $resp.GetResponseStream()
        $outStream = [IO.File]::Open($DestPath, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try {
            $buffer = New-Object byte[] 32768
            [long]$received = 0
            $sw = [System.Diagnostics.Stopwatch]::StartNew()
            [long]$lastEmitMs = -500
            [long]$lastBytes = 0
            while (($read = $inStream.Read($buffer, 0, $buffer.Length)) -gt 0) {
                $outStream.Write($buffer, 0, $read)
                $received += $read
                if ($received -gt 33554432) { throw "安装包体积超出限制。" }
                $nowMs = $sw.ElapsedMilliseconds
                if ($nowMs - $lastEmitMs -ge 180) {
                    $dt = [Math]::Max(0.05, ($nowMs - $lastEmitMs) / 1000.0)
                    $speed = [long](($received - $lastBytes) / $dt)
                    $pct = if ($total -gt 0) { [int][Math]::Min(99, [Math]::Floor($received * 100.0 / $total)) } else { -1 }
                    Send-Message @{
                        type = "progress"
                        stage = "download"
                        bytesReceived = $received
                        totalBytes = if ($total -gt 0) { $total } else { 0 }
                        percent = $pct
                        speed = $speed
                    }
                    $lastEmitMs = $nowMs
                    $lastBytes = $received
                }
            }
            Send-Message @{
                type = "progress"
                stage = "verify"
                bytesReceived = $received
                totalBytes = if ($total -gt 0) { $total } else { $received }
                percent = 100
                speed = 0
            }
        } finally {
            $outStream.Dispose()
            $inStream.Dispose()
        }
    } finally {
        $resp.Dispose()
    }
}

# 只保留上一份已经过校验的 ZIP。预下载阶段不会解压，也不碰正在使用的插件目录。
function Get-CachePath {
    $path = Join-Path $PSScriptRoot 'cache\release.zip'
    Assert-NormalPath $path
    return $path
}

function Get-CachedDigest {
    $path = Get-CachePath
    if ([IO.File]::Exists($path) -and ([IO.FileInfo]::new($path)).Length -le 33554432) {
        return Get-Sha256Hex $path
    }
    return ""
}

function Get-VerifiedZip {
    param([string]$Version, [string]$Digest)
    $path = Get-CachePath
    if ((Get-CachedDigest) -ceq $Digest) {
        Send-Message @{ type = 'progress'; stage = 'verify'; percent = 100 }
        return $path
    }
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($path)) | Out-Null
    $partial = $path + '.part'
    Assert-NormalPath $partial
    if ([IO.File]::Exists($partial)) { [IO.File]::Delete($partial) }
    try {
        Send-Message @{ type = 'progress'; stage = 'download'; percent = 0 }
        Download-ReleaseZip "$script:ReleaseBase/v$Version/Jiying-Extension-$Version.zip" $partial
        if ((Get-Sha256Hex $partial) -cne $Digest) { throw "安装包 SHA-256 校验失败，原版本未改动。" }
        Assert-NormalPath $path
        if ([IO.File]::Exists($path)) { [IO.File]::Delete($path) }
        [IO.File]::Move($partial, $path)
        return $path
    } finally {
        if ([IO.File]::Exists($partial)) { [IO.File]::Delete($partial) }
    }
}

function Expand-VerifiedPackage {
    param([string]$ZipPath, [string]$StageDir, [string]$ExpectedVersion)
    $archive = [IO.Compression.ZipFile]::OpenRead($ZipPath)
    $files = New-Object 'Collections.Generic.HashSet[string]' ([StringComparer]::OrdinalIgnoreCase)
    [long]$size = 0
    try {
        if ($archive.Entries.Count -eq 0 -or $archive.Entries.Count -gt 300) { throw "更新包条目数量异常。" }
        foreach ($entry in $archive.Entries) {
            $full = $entry.FullName.Replace('\', '/')
            # 只读取浏览器目录，不执行或更新随包发行的本机程序。
            if (-not $full.StartsWith('即影插件/', [StringComparison]::Ordinal)) { continue }
            if ($full.EndsWith('/')) { continue }
            $rel = $full.Substring('即影插件/'.Length)
            $parts = $rel.Split('/')
            if ($parts.Length -gt 8 -or $rel.Length -gt 180 -or $rel -eq 'jiying-install.json' -or
                $script:AllowedExtensions -notcontains [IO.Path]::GetExtension($rel) -or -not $files.Add($rel)) {
                throw "更新包文件名无效或重复。"
            }
            foreach ($part in $parts) {
                if ($part -match '^\.|[. ]$|^(con|prn|aux|nul|com\d|lpt\d)(\.|$)|[<>:"|?*\x00-\x1f]' -or -not $part) {
                    throw "更新包内包含非法路径。"
                }
            }
            $size += $entry.Length
            if ($entry.Length -gt 16777216 -or $size -gt 67108864) { throw "更新包解压大小超出限制。" }
            $dest = [IO.Path]::GetFullPath((Join-Path $StageDir $rel))
            if (-not $dest.StartsWith($StageDir + '\', [StringComparison]::OrdinalIgnoreCase)) { throw "解压目录越界。" }
            [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest)) | Out-Null
            [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $dest, $false)
        }
    } finally { $archive.Dispose() }
    foreach ($required in 'manifest.json','background.js','sidepanel.html','panel.js','updates.mjs','assets/logo.png') {
        if (-not $files.Contains($required) -or (Get-Item -LiteralPath (Join-Path $StageDir $required)).Length -le 0) {
            throw "更新包缺少必要文件 $required。"
        }
    }
    $next = Read-ExtensionManifest (Join-Path $StageDir 'manifest.json')
    if ($next.version -cne $ExpectedVersion) { throw "更新包版本与升级目标不符。" }
    return @($files)
}

function Install-VerifiedFiles {
    param([string]$TargetDir, [string]$StageDir, [string[]]$Files, [string]$BackupDir)
    # 先核对整份写入清单，再在同一卷上逐个原子替换，最后更新清单。未列入新版的本地文件不删除。
    $ordered = @($Files | Where-Object { $_ -ne 'manifest.json' }) + @('manifest.json')
    foreach ($rel in $ordered) {
        $dest = Join-Path $TargetDir $rel
        Assert-NormalPath $dest
        if ([IO.Directory]::Exists($dest)) { throw "文件路径已被目录占用，请检查插件目录。" }
    }
    [IO.Directory]::CreateDirectory($BackupDir) | Out-Null
    $written = New-Object Collections.Generic.List[string]
    try {
        foreach ($rel in $ordered) {
            $src = Join-Path $StageDir $rel
            $dst = Join-Path $TargetDir $rel
            $backup = Join-Path $BackupDir $rel
            [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dst)) | Out-Null
            Assert-NormalPath $dst
            if ([IO.File]::Exists($dst)) {
                [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($backup)) | Out-Null
                [IO.File]::Replace($src, $dst, $backup, $true)
            } else {
                [IO.File]::Move($src, $dst)
            }
            $written.Add($rel)
        }
    } catch {
        $incomplete = $false
        for ($i = $written.Count - 1; $i -ge 0; $i--) {
            $rel = $written[$i]
            $bak = Join-Path $BackupDir $rel
            $dst = Join-Path $TargetDir $rel
            try {
                Assert-NormalPath $dst
                if ([IO.File]::Exists($bak)) { [IO.File]::Copy($bak, $dst, $true) }
                else { [IO.File]::Delete($dst) }
            } catch { $incomplete = $true }
        }
        if ($incomplete) { throw "部分文件被占用，无法完整回滚。备份保存在 $BackupDir" }
        throw "文件被占用或无法写入，已回滚原版本。请稍后重试。"
    }
}

function Start-VerifiedUpdate {
    param($Msg)
    $version = [string]$Msg.version
    $sha = [string]$Msg.sha256
    Assert-ValidReleaseInput $version $sha
    $target = Get-TargetDirectory
    if ($Msg.installId -cne $target.installId) { throw "当前插件与已登记的目录不匹配。请重新启用助手。" }
    $candidate = if ($version.Split('.').Length -eq 3) { $version + '.0' } else { $version }
    $installed = if ($target.version.Split('.').Length -eq 3) { $target.version + '.0' } else { $target.version }
    if ([version]$candidate -le [version]$installed) { throw "不允许安装同版或更早版本。" }
    if ($Msg.from -cne $target.version) { throw "本机版本已变化，重新打开浏览器后再试。" }
    $release = Read-PublishedFeed
    if ($release.version -cne $version -or $release.sha256 -cne $sha) { throw "GitHub 发布清单已变化，请重新检查更新。" }
    $zipPath = Get-VerifiedZip $version $sha
    if ($Msg.action -ceq 'prefetch') {
        Send-Message @{ type = 'done'; ok = $true; version = $version; sha256 = $sha; cached = $true }
        return
    }
    $parent = [IO.Path]::GetDirectoryName($target.dir)
    $key = [Guid]::NewGuid().ToString("N")
    $tempDir = Join-Path $parent ("jy-update-" + $key)
    $backupDir = Join-Path $parent ("即影备份-" + $target.version + "-" + $key.Substring(0, 8))
    $stageDir = Join-Path $tempDir 'stage'
    [IO.Directory]::CreateDirectory($stageDir) | Out-Null
    try {
        # 持有只读共享句柄，保证重新核验至展开结束之间安装包字节保持不变。
        $guard = [IO.File]::OpenRead($zipPath)
        try {
            if ((Get-Sha256Hex $zipPath) -cne $sha) { throw "缓存已变化，原版本未改动。" }
            $files = @(Expand-VerifiedPackage $zipPath $stageDir $version)
        } finally { $guard.Dispose() }
        # 等待后台重新核对活跃任务和发布版本。侧栏或后台退出时不会执行未获确认的写入。
        Send-Message @{ type = "ready"; version = $version; nonce = $key }
        $confirm = Read-Message
        if (-not $confirm -or $confirm.action -cne 'commit' -or $confirm.nonce -cne $key) { throw "已中止本次安装。" }
        $check = Get-TargetDirectory
        if ($check.dir -cne $target.dir -or $check.installId -cne $target.installId -or $check.version -cne $target.version) {
            throw "安装目录已变化，未继续更新。"
        }
        Send-Message @{ type = "progress"; stage = "apply"; percent = 100 }
        Install-VerifiedFiles $target.dir $stageDir $files $backupDir
        Send-Message @{ type = "done"; ok = $true; version = $version; files = $files.Count }
    } finally {
        $resolved = [IO.Path]::GetFullPath($tempDir)
        if ([IO.Path]::GetDirectoryName($resolved) -ceq $parent -and [IO.Path]::GetFileName($resolved) -ceq ("jy-update-" + $key)) {
            try {
                Assert-NormalPath $resolved
                Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction Stop
            } catch {}
        }
    }
}

$script:Desktop = Join-Path $env:LOCALAPPDATA 'Programs\Jiying\app'
$script:Mode = ''
try {
while ($true) {
    $msg = Read-Message
    if ($null -eq $msg) { break }
    try {
        $action = [string]$msg.action
        if ($action -cin @("pan", "engine")) {
            $target = Get-TargetDirectory
            if ($msg.installId -cne $target.installId -or $msg.request -cnotmatch '^[a-f0-9-]{36}$') {
                throw "请在当前插件目录重新启用助手。"
            }
            if (-not $script:Mode) {
                . (Join-Path $PSScriptRoot 'desktop.ps1')
                $script:Mode = $action
            }
            if ($action -cne $script:Mode) { throw "请单独连接所需组件。" }
            $result = Invoke-DesktopOperation $action ([string]$msg.op) $msg.args
            Send-Message @{ request = $msg.request; ok = $true; data = $result }
        } elseif ($script:Mode) { throw "该连接仅供桌面组件使用。" }
        elseif ($action -eq "ping") {
            $target = Get-TargetDirectory
            Send-Message @{
                type = "done"; ok = $true; hostVersion = $script:HostVersion
                installId = $target.installId; installedVersion = $target.version
                cachedDigest = $(try { Get-CachedDigest } catch { "" }); prefetch = $true
                pan = [IO.File]::Exists((Join-Path $script:Desktop 'PanDL\pan-engine.exe'))
                engine = [IO.File]::Exists((Join-Path $script:Desktop 'engine\JiyingEngine.exe'))
            }
        } elseif ($action -ceq "apply") {
            # 仅兼容旧版助手已由安装程序迁移、旧后台尚未重载的情况。此分支绝不下载或改写文件。
            $target = Get-TargetDirectory
            Assert-ValidReleaseInput ([string]$msg.version) ([string]$msg.sha256)
            if ($msg.testUrl -or $msg.version -cne $target.version) { throw "请先重新启动浏览器，使新版助手生效。" }
            $release = Read-PublishedFeed
            if ($release.version -cne $target.version -or $release.sha256 -cne $msg.sha256) {
                throw "已安装的版本与发布清单不一致，请重新启动浏览器。"
            }
            Send-Message @{ type = "done"; ok = $true; version = $target.version; files = 0 }
        } elseif ($action -cin @("prepare","prefetch")) {
            $gate = New-Object Threading.Mutex($false, 'Local\JiyingExtensionUpdate')
            $acquired = $false
            try {
                try { $acquired = $gate.WaitOne(0) } catch [Threading.AbandonedMutexException] { $acquired = $true }
                if (-not $acquired) { throw "另一个浏览器正在更新即影，请等它完成。" }
                Start-VerifiedUpdate $msg
            } finally {
                if ($acquired) { $gate.ReleaseMutex() }
                $gate.Dispose()
            }
        } else { throw "不支持此操作。" }
    } catch {
        Send-Message @{ type = "done"; ok = $false; request = $msg.request; error = $_.Exception.Message }
    }
}
} finally {
    if ($script:Mode) { Stop-DesktopOperation }
}
