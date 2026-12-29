# 即影可选桌面组件。仅支持固定安装目录、独立数据目录以及下面列出的操作。
# 本机的会话信息、分享原始条目等只在本进程内使用，不转发给浏览器。
$script:FilesRoot = Join-Path ([Environment]::GetFolderPath('UserProfile')) 'Downloads\即影'
$script:StateRoot = Join-Path $PSScriptRoot 'components'
$script:Providers = @('baidu','quark','pan123')
$script:PanDir = Join-Path $script:FilesRoot '网盘'
$script:PanRequest = 0
$script:Pan = $null
$script:Engine = $null
$script:Gate = $null
$script:DriveLinks = @{}
$script:DriveSession = $null
$script:Plan = $null
$script:LoginQR = $null

function Lock-Component {
    param([string]$Kind)
    if ($script:Gate) { return }
    $mutex = New-Object Threading.Mutex($false, ('Local\JiyingExtension_' + $Kind))
    $locked = $false
    try {
        try { $locked = $mutex.WaitOne(0) } catch [Threading.AbandonedMutexException] { $locked = $true }
        if (-not $locked) { throw "另一个浏览器正在使用此组件，请稍后重试。" }
        $script:Gate = $mutex
    } finally { if (-not $locked) { $mutex.Dispose() } }
}

function Show-OutputDirectory {
    param([string]$Path)
    Assert-NormalPath $Path
    if (-not [IO.Directory]::Exists($Path)) { throw "保存目录暂不存在。" }
    $info = New-Object Diagnostics.ProcessStartInfo
    $info.UseShellExecute = $false
    $info.FileName = Join-Path $env:SystemRoot 'explorer.exe'
    $info.Arguments = '"' + $Path + '"'
    [Diagnostics.Process]::Start($info).Dispose()
    return @{ opened = $true }
}

function Read-PanFrame {
    param([long]$Number, [int]$Seconds = 75)
    $until = [DateTime]::UtcNow.AddSeconds($Seconds)
    do {
        $line = $script:Pan.StandardOutput.ReadLineAsync()
        $wait = [Math]::Max(1, [int]($until - [DateTime]::UtcNow).TotalMilliseconds)
        if (-not $line.Wait($wait)) {
            # 不再让另一个请求与本次挂起的 ReadLine 争读输出。
            $script:PendingLine = $line
            throw '网盘操作响应超时，请先核对队列再重试。'
        }
        $value = $line.Result
        if (-not $value -or $value.Length -gt 16777216) { throw '网盘引擎连接中断或响应过大。' }
        try { $reply = $value | ConvertFrom-Json } catch { throw '网盘组件响应格式异常。' }
        if ($reply.event -eq 'fatal') { throw '网盘组件无法继续运行，请检查是否已被占用。' }
        if ($Number -eq 0 -and $reply.event -eq 'ready') { return $reply.data }
        if ($Number -gt 0 -and $reply.id -eq $Number) {
            if ($reply.error) {
                $description = @{
                    login_required = '请先登录相应网盘。'; login_expired = '登录已过期，请重新扫码。'
                    not_found = '分享或文件不存在，可能已经失效。'; network = '网络异常，请稍后重试。'
                    cloud_full = '网盘空间不足。'; disk_full = '本机磁盘空间不足。'
                    bad_password = '请检查分享提取码。'; busy = '网盘组件繁忙，请稍后重试。'
                    forbidden = '当前账号没有此项权限。'; timeout = '网盘响应超时，请稍后重试。'
                }[[string]$reply.code]
                if ($description) { throw $description }
                throw '网盘操作未完成，请检查分享、账号和网络。'
            }
            return ,$reply.result
        }
    } while ([DateTime]::UtcNow -lt $until)
    throw '网盘组件响应超时。'
}

function Send-PanCommand {
    param([string]$Method, [hashtable]$Parameters = @{})
    if ($script:PendingLine) {
        if (-not $script:PendingLine.IsCompleted) { throw '上一次网盘请求尚未结束，请稍后重试。' }
        $script:PendingLine = $null
    }
    if (-not $script:Pan -or $script:Pan.HasExited) { throw '网盘组件未启动。' }
    $script:PanRequest++
    $id = $script:PanRequest
    if ($Method -eq 'shutdown') { $id = 0 }
    $body = @{ id=$id; method=$Method; params=$Parameters; sendBy=[DateTimeOffset]::UtcNow.AddSeconds(10).ToUnixTimeMilliseconds() }
    $bytes = $script:Utf8.GetBytes(($body | ConvertTo-Json -Depth 24 -Compress) + [char]10)
    $stream = $script:Pan.StandardInput.BaseStream
    $stream.Write($bytes, 0, $bytes.Length)
    $stream.Flush()
    if ($id -ne 0) { return ,(Read-PanFrame $id) }
}

function Start-PanComponent {
    if ($script:Pan -and -not $script:Pan.HasExited) { return }
    $exe = Join-Path $script:Desktop 'PanDL\pan-engine.exe'
    $profile = Join-Path $script:StateRoot 'drive'
    Assert-NormalPath $exe
    Assert-NormalPath $profile
    Assert-NormalPath $script:PanDir
    if (-not [IO.File]::Exists($exe)) { throw '请先安装即影 Windows 桌面版的网盘组件。' }
    Lock-Component 'Drive'
    [IO.Directory]::CreateDirectory($profile) | Out-Null
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.FileName = $exe
    $psi.WorkingDirectory = [IO.Path]::GetDirectoryName($exe)
    $psi.Arguments = '-data "' + $profile + '" -download "' + $script:PanDir + '"'
    $psi.RedirectStandardOutput = $true
    $psi.StandardOutputEncoding = $script:Utf8
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardError = $true
    $psi.EnvironmentVariables.Remove("PAN_ENGINE_KEY")
    $script:Pan = [Diagnostics.Process]::Start($psi)
    $script:ErrorDrain = $script:Pan.StandardError.BaseStream.CopyToAsync([IO.Stream]::Null)
    $script:PanReady = Read-PanFrame 0 20
    $script:DriveSession = $null
    $script:DriveLinks = @{}
    $script:Plan = $null
}

function Get-DriveAccount {
    param([string]$Provider)
    foreach ($account in (Send-PanCommand 'accounts')) {
        if ($account.provider -ceq $Provider -and $account.loggedIn -and -not $account.expired -and $account.loginId) {
            return [string]$account.loginId
        }
    }
    throw '请先扫码登录相应网盘。'
}

function Get-InlineImage {
    param([string]$Value)
    if ($Value.Length -gt 600000 -or $Value -cnotmatch '^(?:data:image/(?:gif|png|jpeg|webp);base64,)?[A-Za-z0-9+/=]+$') {
        throw '无法显示图片，请刷新后重试。'
    }
    if ($Value.StartsWith('data:')) { return $Value }
    return 'data:image/png;base64,' + $Value
}

function Get-DriveState {
    $accounts = @(foreach ($acc in (Send-PanCommand 'accounts')) {
        if ($acc.provider -cin $script:Providers) {
            @{provider=$acc.provider; loggedIn=[bool]($acc.loggedIn -and -not $acc.expired); expired=[bool]$acc.expired; canLogin=[bool]$acc.canLogin}
        }
    })
    $tasks = @(foreach ($row in (Send-PanCommand 'listTasks')) {
        if ($row.id -and $row.provider -cin $script:Providers) {
            @{id=[string]$row.id; name=[string]$row.name; provider=$row.provider; size=[long]$row.size
              downloaded=[long]$row.downloaded; speed=[long]$row.speed; status=[string]$row.status
              needLogin=[bool]($row.needLogin -or $row.code -in @('login_required','login_expired'))}
        }
    })
    $captcha = $null
    foreach ($pic in (Send-PanCommand 'pendingCaptchas')) {
        if ($pic.id -and (-not $pic.expiresAt -or $pic.expiresAt -gt [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds())) {
            $captcha = @{id=$pic.id; image=Get-InlineImage $pic.image; prompt=[string]$pic.prompt}
            break
        }
    }
    return @{accounts=$accounts; tasks=$tasks; captcha=$captcha; cleanup=[bool]($script:PanReady.cleanup.pending -or $script:PanReady.cleanup.retained)}
}

function Close-DriveSession {
    $previous = $script:DriveSession
    $script:DriveSession = $null
    $script:Plan = $null
    if ($previous.id) { try { $null = Send-PanCommand closeShare @{sessionId=$previous.id} } catch {} }
}

function Save-DriveDirectory {
    param([object[]]$Entries, [string]$Parent)
    $session = $script:DriveSession
    $ancestors = @()
    if ($Parent) { $ancestors = @($session.items[$Parent].ancestors) + @($Parent) }
    $rows = @(foreach ($row in $Entries) {
        if (-not $row.id -or -not $row.name) { continue }
        $key = [string]$row.id
        if ($ancestors -ccontains $key) { continue }
        $session.items[$key] = @{data=$row; ancestors=$ancestors}
        @{ id=$key; name=[string]$row.name; folder=[bool]$row.isDir; size=[long]$row.size }
    })
    return @{session=$session.token; provider=$session.provider; title=$session.title; entries=$rows}
}

function Test-DriveShare {
    param($Link)
    $url = $null
    if ($Link.provider -cnotin $script:Providers -or -not [Uri]::TryCreate([string]$Link.url,[UriKind]::Absolute,[ref]$url)) { return $false }
    if ($url.Scheme -notin @('http','https') -or $url.UserInfo -or -not $url.IsDefaultPort) { return $false }
    return $url.IdnHost -match '^(?:(?:pan|yun)\.baidu\.com|pan\.quark\.cn|(?:www\.)?123(?:pan\.(?:com|cn)|(?:684|865|912|592)\.com)|[0-9]+\.share\.123pan\.cn)$'
}

function Invoke-DriveCommand {
    param([string]$Op, $Data)
    $session = $script:DriveSession
    $provider = [string]$Data.provider
    if ($Op -cin @('startQR','pollQR','logout') -and $provider -cnotin $script:Providers) { throw '未知网盘。' }
    if ($Op -cin @('stage','confirm','folder','close') -and (-not $session -or $session.token -cne $Data.session)) {
        throw '分享已变化或会话已结束，请重新打开。'
    }
    switch -CaseSensitive ($Op) {
        'status' { return Get-DriveState }
        'reveal' { return Show-OutputDirectory $script:PanDir }
        'detect' {
            $text = [string]$Data.text
            if (-not $text.Trim() -or $text.Length -gt 16384) { throw '请粘贴分享链接，最多 16384 个字符。' }
            $links = Send-PanCommand detect @{text=$text}
            $script:DriveLinks = @{}
            $list = @(foreach ($link in $links.shares) {
                if (-not (Test-DriveShare $link)) { continue }
                $token = [Guid]::NewGuid().ToString('N')
                $script:DriveLinks[$token] = $link
                @{key=$token; provider=$link.provider; hasCode=[bool]$link.pwd}
            })
            if (-not $list.Count) { throw '未找到百度、夸克或 123 云盘的有效分享。' }
            return @{links=$list}
        }
        'open' {
            $link = $script:DriveLinks[[string]$Data.key]
            if (-not $link) { throw '请重新识别分享。' }
            $pwdText = ([string]$Data.pwd).Trim()
            if (-not $pwdText) { $pwdText = [string]$link.pwd }
            if ($pwdText.Length -gt 32) { throw '请检查提取码。' }
            Close-DriveSession
            $list = Send-PanCommand openShare @{link=$link; pwd=$pwdText}
            if ($list.needPassword) { return @{needPassword=$true; wrongPassword=[bool]$list.wrongPassword} }
            if (-not $list.sessionId -or $list.provider -cne $link.provider) { throw '未收到有效分享，请重新打开。' }
            $script:DriveSession = @{id=$list.sessionId; token=[Guid]::NewGuid().ToString('N'); title=[string]$list.title
                provider=$list.provider; items=[Collections.Hashtable]::new([StringComparer]::Ordinal)}
            return Save-DriveDirectory $list.entries ''
        }
        'close' { Close-DriveSession; return @{} }
        'folder' {
            $key = [string]$Data.id
            $item = $session.items[$key]
            if (-not $item.data.isDir) { throw '请选择有效文件夹。' }
            $list = Send-PanCommand listDir @{sessionId=$session.id; dirId=$key}
            return Save-DriveDirectory $list $key
        }
        'stage' {
            $script:Plan = $null
            $keys = [Collections.Generic.HashSet[string]]::new([StringComparer]::Ordinal)
            foreach ($value in $Data.ids) {
                if (-not $session.items.ContainsKey([string]$value)) { throw '文件列表已变化，请重新选择。' }
                [void]$keys.Add([string]$value)
            }
            if ($keys.Count -lt 1 -or $keys.Count -gt 500) { throw '请选取 1 至 500 个文件或文件夹。' }
            $items = @(foreach ($key in $keys) {
                $row = $session.items[$key]
                foreach ($parentKey in $row.ancestors) {
                    if ($keys.Contains($parentKey)) { throw '已勾选上层文件夹，请勿重复勾选其中的文件。' }
                }
                $row.data
            })
            $login = Get-DriveAccount $session.provider
            if (Send-PanCommand downloadNote @{sessionId=$session.id}) { throw '请检查登录状态和网盘下载权限。' }
            $sizes = @(foreach ($item in $items) { if (-not $item.isDir) { [long]$item.size } })
            $note = Send-PanCommand stageNote @{sessionId=$session.id; sizes=$sizes; folders=($items.Count-$sizes.Count)}
            if ($note.warn -or $note.login) {
                if ($note.text) { throw [string]$note.text }
                throw '请检查账号状态和剩余空间。'
            }
            $script:Plan = @{token=[Guid]::NewGuid().ToString('N'); login=$login; session=$session.token; items=$items
                expires=[DateTime]::UtcNow.AddMinutes(3)}
            return @{confirmation=$script:Plan.token; note=[string]$note.text; count=$items.Count; folders=($items.Count-$sizes.Count)}
        }
        'confirm' {
            $plan = $script:Plan
            $script:Plan = $null
            if (-not $plan -or $plan.token -cne $Data.confirmation -or $plan.session -cne $session.token -or
                $plan.expires -lt [DateTime]::UtcNow -or $plan.login -cne (Get-DriveAccount $session.provider)) {
                throw '账号、文件或确认状态已变化，请重新核对。'
            }
            Assert-NormalPath $script:PanDir
            $result = Send-PanCommand addShareTasks @{sessionId=$session.id; entries=$plan.items; saveDir=$script:PanDir; repeatBatch=''}
            $added = @($result.added | Where-Object { $_ }).Count
            return @{started=($added -gt 0); added=$added; failed=@($result.errors | Where-Object { $_ }).Count; duplicate=[bool]$result.duplicate}
        }
        'startQR' {
            $script:Plan = $null
            $qr = Send-PanCommand startQR @{provider=$provider}
            if (-not $qr.id) { throw '无法取得二维码，请重新扫码。' }
            $script:LoginQR = @{token=[Guid]::NewGuid().ToString('N'); id=$qr.id; provider=$provider}
            return @{qr=$script:LoginQR.token; hint=[string]$qr.hint; image=Get-InlineImage $qr.image; provider=$provider}
        }
        'pollQR' {
            if (-not $script:LoginQR -or $script:LoginQR.provider -cne $provider -or $Data.qr -cne $script:LoginQR.token) { throw '二维码已过期。' }
            $result = Send-PanCommand pollQR @{provider=$provider; qrId=$script:LoginQR.id}
            return @{state=[string]$result.state}
        }
        'logout' {
            if ($Data.confirmed -ne $true) { throw '请确认退出账号。' }
            $script:Plan = $null
            $null = Send-PanCommand logout @{provider=$provider}
            return Get-DriveState
        }
        { $_ -cin @('submitCaptcha','refreshCaptcha','cancelCaptcha') } {
            $params = @{id=[string]$Data.id}
            if ($Op -ceq 'submitCaptcha') {
                $params.code = ([string]$Data.code).Trim()
                if (-not $params.code -or $params.code.Length -gt 32) { throw '请填写图片验证码。' }
            }
            $null = Send-PanCommand $Op $params
            return Get-DriveState
        }
        { $_ -cin @('pause','resume') } {
            foreach ($row in (Send-PanCommand listTasks)) {
                if ($row.id -cne $Data.id) { continue }
                if ($Op -ceq 'resume' -and ($row.needLogin -or $row.code -in @('login_required','login_expired'))) {
                    $login = Get-DriveAccount $row.provider
                    $null = Send-PanCommand resumeMany @{ids=@($row.id); provider=$row.provider; loginId=$login}
                } else { $null = Send-PanCommand $Op @{id=$row.id} }
                return Get-DriveState
            }
            throw '找不到对应的网盘任务。'
        }
        default { throw '网盘组件不支持此操作。' }
    }
}

function Invoke-DesktopOperation {
    param([string]$Kind, [string]$Op, $Data)
    if ($Kind -ceq 'pan') {
        Start-PanComponent
        return Invoke-DriveCommand $Op $Data
    }
    if ($Kind -ceq 'engine') { return Invoke-MediaCommand $Op $Data }
    throw '当前组件不可用。'
}

function Stop-DesktopOperation {
    if ($script:Pan) {
        try {
            if (-not $script:Pan.HasExited) {
                $null = Send-PanCommand shutdown
                $script:Pan.StandardInput.Close()
                [void]$script:Pan.WaitForExit(4000)
            }
        } catch {}
        $script:Pan.Dispose()
    }
    if ($script:Engine) { Stop-MediaComponent }
    if ($script:Gate) { $script:Gate.ReleaseMutex(); $script:Gate.Dispose() }
}

# 桌面引擎只使用助手自己启动的实例，配置和任务都与桌面版隔离。
$script:MediaRoot = Join-Path $script:StateRoot 'media'
$script:Output = Join-Path $script:FilesRoot '桌面引擎'
$script:MediaProbes = @{}
$script:MediaCredential = $null
$script:EnginePort = 0
$script:BiliLogin = $null

function Invoke-EngineApi {
    param([string]$Path, $Body=$null, [int]$Seconds=25)
    if (-not $script:Engine -or $script:Engine.HasExited -or -not $script:MediaCredential) { throw '桌面引擎已退出，请重新连接。' }
    $req = [Net.HttpWebRequest]::Create("http://127.0.0.1:$script:EnginePort/api/v1/$Path")
    $req.AllowAutoRedirect = $false
    $req.Proxy = $null
    $req.Timeout = $Seconds * 1000
    $req.ReadWriteTimeout = $Seconds * 1000
    $req.Headers['Authorization'] = 'Bearer ' + $script:MediaCredential
    $req.Accept = 'application/json'
    $response = $null
    try {
        if ($null -ne $Body) {
            $req.Method = 'POST'
            $req.ContentType = 'application/json'
            $bytes = $script:Utf8.GetBytes(($Body | ConvertTo-Json -Compress -Depth 8))
            $req.ContentLength = $bytes.Length
            $outputStream = $req.GetRequestStream()
            try { $outputStream.Write($bytes,0,$bytes.Length) } finally { $outputStream.Dispose() }
        }
        try { $response = $req.GetResponse() } catch [Net.WebException] {
            $response = $_.Exception.Response
            if (-not $response) { throw '桌面引擎暂时无法响应，请核对任务后重试。' }
        }
        $reader = New-Object IO.StreamReader($response.GetResponseStream(), $script:Utf8)
        try { $content = $reader.ReadToEnd() } finally { $reader.Dispose() }
        if ([int]$response.StatusCode -lt 200 -or [int]$response.StatusCode -ge 300) {
            $notice = ''
            try {
                $detail = ($content | ConvertFrom-Json).detail
                if ($detail -is [string]) { $notice = $detail }
                elseif ($detail.message -is [string]) { $notice = $detail.message }
            } catch {}
            if ($notice -and $notice.Length -le 220 -and $notice -notmatch 'https?:|(?i:token|cookie|bearer|password)|[A-Za-z]:\\') { throw $notice }
            throw ('引擎未能完成请求，请检查链接、权限和网络（HTTP ' + [int]$response.StatusCode + '）。')
        }
        if (-not $content) { return @{} }
        try { $obj = ('{"data":' + $content + '}') | ConvertFrom-Json } catch { throw '桌面引擎响应格式异常。' }
        return ,$obj.data
    } finally { if ($response) { $response.Dispose() } }
}

function Start-MediaComponent {
    if ($script:Engine -and -not $script:Engine.HasExited -and $script:MediaCredential) { return }
    $exe = Join-Path $script:Desktop 'engine\JiyingEngine.exe'
    $bin = [IO.Path]::GetDirectoryName($exe)
    Assert-NormalPath $exe
    Assert-NormalPath $script:MediaRoot
    Assert-NormalPath $script:Output
    if (-not [IO.File]::Exists($exe)) { throw '请先安装即影 Windows 桌面版。' }
    if ([IO.File]::Exists((Join-Path $bin 'portable.flag')) -or [IO.File]::Exists((Join-Path $bin 'config.yaml'))) {
        throw '当前桌面版使用自定义配置，无法创建隔离的插件工作区。'
    }
    Lock-Component 'Media'
    Add-Type -AssemblyName System.Security
    $psi = New-Object Diagnostics.ProcessStartInfo
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true
    $psi.FileName = $exe
    $psi.WorkingDirectory = $bin
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.RedirectStandardInput = $true
    $psi.EnvironmentVariables.Remove('JIYING_LOCAL_API_TOKEN')
    $psi.EnvironmentVariables.Remove('JIYING_PREVIEW_SYSTEM_LOCAL')
    $psi.EnvironmentVariables['LOCALAPPDATA'] = $script:MediaRoot
    $psi.EnvironmentVariables['JIYING_PREVIEW_ROOT'] = $script:MediaRoot
    $folders = @{ APPDATA='Roaming'; TEMP='Temp'; TMP='Temp'; TMPDIR='Temp'; JIYING_PLATFORM_PROFILE='website-profile'
        XDG_CACHE_HOME='cache'; HF_HOME='Models'; HF_HUB_CACHE='Models\hub' }
    foreach ($item in $folders.GetEnumerator()) {
        $dir = Join-Path $script:MediaRoot $item.Value
        Assert-NormalPath $dir
        [IO.Directory]::CreateDirectory($dir) | Out-Null
        $psi.EnvironmentVariables[$item.Key] = $dir
    }
    $dataDir = Join-Path $script:MediaRoot 'VideoSubtitler'
    $runtime = Join-Path $dataDir 'runtime'
    $config = Join-Path $dataDir 'config.yaml'
    Assert-NormalPath $runtime
    Assert-NormalPath $config
    [IO.Directory]::CreateDirectory($runtime) | Out-Null
    if (-not [IO.File]::Exists($config)) {
        [IO.File]::WriteAllText($config, ('update:' + [char]10 + '  yt_dlp_auto: false' + [char]10), $script:Utf8)
    }
    $script:MediaCredential = $null
    $script:MediaProbes = @{}
    $script:Engine = [Diagnostics.Process]::Start($psi)
    $script:Engine.StandardInput.Close()
    $script:EngineOut = $script:Engine.StandardOutput.BaseStream.CopyToAsync([IO.Stream]::Null)
    $script:EngineError = $script:Engine.StandardError.BaseStream.CopyToAsync([IO.Stream]::Null)
    $until = [DateTime]::UtcNow.AddSeconds(60)
    do {
        if ($script:Engine.HasExited) { throw '插件专用引擎未能启动。请稍后重试或检查桌面版安装。' }
        foreach ($candidate in [IO.Directory]::GetFiles($runtime, '*.json')) {
            if ([IO.Path]::GetFileName($candidate) -cnotmatch '^[a-f0-9]{64}\.json$') { continue }
            Assert-NormalPath $candidate
            try {
                $session = [IO.File]::ReadAllText($candidate,$script:Utf8) | ConvertFrom-Json
                if ($session.pid -ne $script:Engine.Id -or $session.port -lt 1024 -or $session.port -gt 65535) { continue }
                $protected = [Convert]::FromBase64String($session.token_dpapi)
                $plain = [Security.Cryptography.ProtectedData]::Unprotect($protected, $null, [Security.Cryptography.DataProtectionScope]::CurrentUser)
                try { $token = $script:Utf8.GetString($plain) } finally { [Array]::Clear($plain,0,$plain.Length) }
                if ($token -cnotmatch '^[a-f0-9]{64}$') { continue }
                $script:EnginePort = [int]$session.port
                $script:MediaCredential = $token
                $null = Invoke-EngineApi 'session/health' $null 3
                return
            } catch { $script:MediaCredential = $null }
        }
        Start-Sleep -Milliseconds 150
    } while ([DateTime]::UtcNow -lt $until)
    throw '桌面引擎启动超时，请稍后重试。'
}

function Stop-MediaComponent {
    if (-not $script:Engine) { return }
    try {
        if (-not $script:Engine.HasExited) {
            # 只请求引擎自行退出，忙碌时由其保留任务。
            $null = Invoke-EngineApi 'session/exit' @{} 6
            [void]$script:Engine.WaitForExit(6000)
        }
    } catch {}
    $script:MediaCredential = $null
    $script:Engine.Dispose()
    $script:Engine = $null
}

function Get-MediaState {
    $config = Invoke-EngineApi 'config'
    $tool = Invoke-EngineApi 'engine/ytdlp'
    # 第一页包含全部未结束任务和最近 200 项历史。只返回大小与扩展名，不返回文件路径。
    $all = Invoke-EngineApi 'tasks?include_artifacts=true&history_limit=200'
    $tasks = @(foreach ($row in $all) {
        $state = [string]$row.status
        if ($state -notin @('failed','completed','interrupted','cancelled','queued')) { $state='running' }
        $progress = [Math]::Max(0.0,[Math]::Min(100.0,100*[double]$row.progress.fraction))
        $size = 0L
        $format = ''
        if ($state -eq 'completed') {
            $progress = 100
            foreach ($media in $row.artifacts) {
                $ext = [IO.Path]::GetExtension([string]$media.path).TrimStart('.').ToUpperInvariant()
                if ($ext -cnotmatch '^(?:MP4|M4V|WEBM|MKV|MOV|FLV|AVI|MP3|M4A|AAC|FLAC|OPUS|OGG|WAV)$') { continue }
                if ([long]$media.size -gt $size) {
                    $format = $ext
                    $size = [long]$media.size
                }
            }
        }
        $name = [string]$row.title
        if (-not $name) { $name='媒体下载' }
        if ($name.Length -gt 180) { $name=$name.Substring(0,180) }
        $warning = ''
        if ($state -eq 'failed') { $warning='请检查来源、登录状态或网络，必要时重新解析。' }
        @{ id=[string]$row.id; name=$name; status=$state; progress=$progress; speed=[long]$row.progress.speed_bps
           audioOnly=[bool]$row.audio_only; error=$warning; bytes=$size; format=$format }
    })
    return @{tasks=$tasks; settings=@{parallel=[int]$config.max_concurrent; fragments=[int]$config.download.fragments_concurrency
        aria=[bool]$config.download.aria2c_enabled; proxy=[string]$config.download.proxy_mode}
        tool=@{active=[string]$tool.active; pending=[string]$tool.pending; latest=[string]$tool.latest_seen} }
}

function Test-MediaLink {
    param([string]$Link)
    $url = $null
    if (-not $Link -or $Link.Length -gt 16384 -or -not [Uri]::TryCreate($Link,[UriKind]::Absolute,[ref]$url)) { return $false }
    return ($url.Scheme -in @('http','https') -and -not $url.UserInfo -and $url.Host -and $Link -notmatch '[\x00-\x1f]')
}

function Convert-MediaFormats {
    param($Formats)
    foreach ($f in $Formats) {
        if (-not $f.format_id -or $f.format_id.Length -gt 128) { continue }
        @{ id=[string]$f.format_id; name=[string]$f.label; height=[int]$f.height; width=[int]$f.width; fps=[double]$f.fps
            ext=[string]$f.ext; size=[long]$f.filesize; approx=[bool]$f.size_is_estimate; range=[string]$f.dynamic_range
            video=[string]$f.vcodec; audio=[string]$f.acodec }
    }
}

function Invoke-MediaCommand {
    param([string]$Op, $Data)
    if ($Op -cnotin @('status','probe','collection','start','cancel','retry','reveal','settings','upgrade','login','loginPoll','disconnect','clear')) {
        throw '不支持的桌面引擎操作。'
    }
    if ($Op -cin @('probe','collection') -and -not (Test-MediaLink $Data.url)) { throw '请粘贴完整的视频网址。' }
    Start-MediaComponent
    switch -CaseSensitive ($Op) {
        'status' { return Get-MediaState }
        'probe' {
            $result = Invoke-EngineApi 'probe' @{url=[string]$Data.url; force_refresh=($Data.force -eq $true)} 98
            if (-not $result.probe_id) { throw '桌面引擎未返回有效的解析结果。' }
            $key = [Guid]::NewGuid().ToString('N')
            $formats = @(Convert-MediaFormats $result.formats)
            $audio = @(Convert-MediaFormats $result.audio_formats)
            if ($script:MediaProbes.Count -ge 500) {
                $old = $script:MediaProbes.GetEnumerator() | Sort-Object { $_.Value.created } | Select-Object -First 1
                $script:MediaProbes.Remove($old.Key)
            }
            $script:MediaProbes[$key] = @{url=[string]$Data.url; probe=[string]$result.probe_id; created=[DateTime]::UtcNow
                video=$formats; audio=$audio; clip=[bool]$result.supports_clip; duration=[double]$result.duration}
            return @{key=$key; title=[string]$result.title; format=$formats; audio=$audio; duration=[double]$result.duration
                clip=[bool]$result.supports_clip; notice=[string]$result.quality_notice; count=[int]$result.collection_count
                engine=[string]$result.engine; poster=[string]$result.thumbnail }
        }
        'collection' {
            $result = Invoke-EngineApi 'media/collection' @{url=[string]$Data.url} 50
            $entries = @(foreach ($row in $result.items) {
                if (Test-MediaLink $row.url) { @{title=[string]$row.title; url=[string]$row.url; poster=[string]$row.thumbnail} }
            })
            return @{items=$entries; truncated=[bool]$result.truncated; title=[string]$result.title}
        }
        'start' {
            $inputData = $script:MediaProbes[[string]$Data.key]
            if (-not $inputData) { throw '解析结果已过期，请重新解析。' }
            $only = $Data.audioOnly -eq $true
            $audioId = [string]$Data.audio
            $formatId = [string]$Data.format
            if (($only -and -not $audioId) -or ($audioId -and $audioId -cnotin @($inputData.audio | ForEach-Object { $_.id }))) {
                throw '原音轨已变化，请重新选择。'
            }
            if (-not $only -and (-not $formatId -or $formatId -cnotin @($inputData.video | ForEach-Object { $_.id }))) {
                throw '原画质已变化，请重新选择。'
            }
            $first = 0
            $last = 0
            if ($Data.clip) {
                $first = [double]$Data.clip.start
                $last = [double]$Data.clip.end
                if ($only -or -not $inputData.clip -or $first -lt 0 -or $last -le $first -or $last -gt 9999999 -or
                    ($inputData.duration -gt 0 -and $last -gt ($inputData.duration + 0.001))) { throw '请检查片段时间。' }
            }
            if ($only -or $formatId -eq 'source') { $formatId = 'best' }
            Assert-NormalPath $script:Output
            [IO.Directory]::CreateDirectory($script:Output) | Out-Null
            $body = @{url=$inputData.url; probe_id=$inputData.probe; audio_only=$only; audio_format_id=$audioId; resolution=$formatId
                clip_start=$first; clip_end=$last; output_dir=$script:Output; recognize=$false; translate=$false; burn=$false; langs=@()}
            $item = Invoke-EngineApi 'tasks' $body 100
            if (-not $item.id) { throw '任务未确认，请刷新记录。' }
            $script:MediaProbes.Remove([string]$Data.key)
            return @{started=$true; id=[string]$item.id}
        }
        { $_ -cin @('cancel','retry','reveal','clear') } {
            $id = [string]$Data.id
            if ($id -cnotmatch '^[a-zA-Z0-9_-]{1,96}$') { throw '任务编号不正确。' }
            if ($Op -ceq 'clear') {
                if ($Data.confirmed -ne $true) { throw '请确认清理记录。' }
                $null = Invoke-EngineApi 'tasks/clear_done' @{task_ids=@($id); with_files=$false}
            } else { $null = Invoke-EngineApi "tasks/$id/$Op" @{} 95 }
            return Get-MediaState
        }
        'settings' {
            $count = [int]$Data.parallel
            $fragments = [int]$Data.fragments
            $proxy = [string]$Data.proxy
            if ($count -lt 1 -or $count -gt 4 -or $fragments -lt 1 -or $fragments -gt 32 -or $proxy -cnotin @('system','direct','custom')) {
                throw '请检查下载参数。'
            }
            $patch = @{max_concurrent=$count; fragments_concurrency=$fragments; proxy_mode=$proxy; aria2c_enabled=($Data.aria -eq $true)}
            if ($proxy -ceq 'custom') {
                $endpoint = $null
                $value = [string]$Data.endpoint
                if (-not [Uri]::TryCreate($value,[UriKind]::Absolute,[ref]$endpoint) -or $endpoint.UserInfo -or
                    $endpoint.Scheme -notin @('http','https','socks5','socks5h') -or $endpoint.Query -or $endpoint.Fragment -or
                    $endpoint.AbsolutePath -notin @('','/') -or $endpoint.Port -lt 1) { throw '请填写不含账号和密码的代理地址及端口。' }
                $patch.custom_proxy = $value.TrimEnd('/')
            }
            $null = Invoke-EngineApi 'config' $patch
            return Get-MediaState
        }
        'upgrade' {
            $res = Invoke-EngineApi 'engine/ytdlp/check' @{} 125
            if (-not $res.ok) { throw '组件更新未完成，请检查网络后重试。' }
            return Get-MediaState
        }
        'login' {
            $qr = Invoke-EngineApi 'bilibili/login/start' @{}
            if (-not $qr.session_id) { throw '暂时无法建立 B 站扫码会话。' }
            $script:BiliLogin = @{id=[string]$qr.session_id; token=[Guid]::NewGuid().ToString('N')}
            return @{qr=$script:BiliLogin.token;image=Get-InlineImage $qr.image_base64}
        }
        'loginPoll' {
            if (-not $script:BiliLogin -or $Data.qr -cne $script:BiliLogin.token) { throw '请刷新二维码。' }
            $res = Invoke-EngineApi 'bilibili/login/poll' @{session_id=$script:BiliLogin.id}
            if ($res.status -in @('expired','connected')) { $script:BiliLogin=$null }
            return @{state=[string]$res.status}
        }
        'disconnect' {
            if ($Data.confirmed -ne $true) { throw '请确认断开登录。' }
            $script:BiliLogin = $null
            $null = Invoke-EngineApi 'config' @{cookies='';cookies_from_browser=''}
            return Get-MediaState
        }
    }
}
