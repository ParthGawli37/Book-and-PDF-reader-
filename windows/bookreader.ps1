# Opens, stops and removes Book Reader.
#
# The app is a web page. This serves it to this computer only, and shows it in
# its own window with its own browser profile. When the window closes, the
# profile is deleted, so no history, cache or book is left behind. It stays only
# if "Keep my library on this device" is on.
param([string]$Action = 'open')

$ErrorActionPreference = 'Stop'
$folder = $PSScriptRoot
$app = Join-Path $folder 'app'
$browserData = Join-Path $folder 'browser'
$keep = Join-Path $folder 'keep'
$address = 'http://localhost:47831/' # fixed, because a kept library belongs to it

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript'; '.mjs' = 'text/javascript'
  '.css' = 'text/css'; '.wasm' = 'application/wasm'; '.woff2' = 'font/woff2'; '.woff' = 'font/woff'
}

function Show-Problem($text) {
  (New-Object -ComObject WScript.Shell).Popup($text, 0, 'Book Reader', 48) | Out-Null
}

function Clear-Folder($path) {
  # The browser can hold its files for a moment after it closes.
  for ($try = 0; (Test-Path $path) -and $try -lt 40; $try++) {
    try { Remove-Item $path -Recurse -Force } catch { Start-Sleep -Milliseconds 250 }
  }
  return -not (Test-Path $path)
}

function Find-Browser {
  $places = foreach ($root in ${env:ProgramFiles(x86)}, $env:ProgramFiles, $env:LOCALAPPDATA) {
    if ($root) { foreach ($exe in 'Microsoft\Edge\Application\msedge.exe', 'Google\Chrome\Application\chrome.exe', 'BraveSoftware\Brave-Browser\Application\brave.exe') { Join-Path $root $exe } }
  }
  $places | Where-Object { Test-Path $_ } | Sort-Object { $_ -notlike '*msedge.exe' } | Select-Object -First 1
}

function Open-Window {
  $browser = Find-Browser
  if (-not $browser) { throw 'Book Reader needs Microsoft Edge or Google Chrome.' }
  $arguments = @("--app=$address`?installed", "--user-data-dir=`"$browserData`"", '--no-first-run',
    '--no-default-browser-check', '--disable-background-mode', '--disable-sync', '--window-size=1200,900')
  if ($env:BOOKREADER_BROWSER_ARGS) { $arguments += $env:BOOKREADER_BROWSER_ARGS } # used by the tests
  Start-Process $browser -ArgumentList $arguments -PassThru
}

function Get-OurProcesses {
  # Matches the window's browser by its profile, and this script when it is serving.
  Get-CimInstance Win32_Process | Where-Object {
    $_.ProcessId -ne $PID -and $_.CommandLine -and
    ($_.CommandLine.Contains($browserData) -or
      ($_.Name -like 'powershell*' -and $_.CommandLine.Contains("$folder\bookreader.ps1") -and $_.CommandLine -match '\srun\s*$'))
  }
}

function Stop-Everything {
  # The serving script goes first, then the browser.
  Get-OurProcesses | Sort-Object { $_.Name -notlike 'powershell*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  if (-not (Test-Path $keep)) { Clear-Folder $browserData | Out-Null }
}

function Send-Answer($context) {
  $request = $context.Request
  $response = $context.Response
  $sending = $false
  try {
    $response.Headers['Cache-Control'] = 'no-store'
    $response.Headers['Cross-Origin-Opener-Policy'] = 'same-origin'
    $response.Headers['Cross-Origin-Embedder-Policy'] = 'require-corp'
    $response.Headers['X-Book-Reader'] = 'yes'
    $path = [Uri]::UnescapeDataString($request.Url.AbsolutePath).TrimStart('/')

    # The page says when "Keep my library" is switched. Other sites may not.
    if ($path -eq 'keep' -and $request.HttpMethod -in 'PUT', 'DELETE') {
      if ($request.Headers['Origin'] -ne $address.TrimEnd('/')) { $response.StatusCode = 403; return }
      if ($request.HttpMethod -eq 'PUT') { New-Item -ItemType File -Path $keep -Force | Out-Null }
      elseif (Test-Path $keep) { Remove-Item $keep -Force }
      $response.StatusCode = 204
      return
    }

    if ($path -eq '') { $path = 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $app $path))
    if (-not $file.StartsWith("$app\") -or -not [IO.File]::Exists($file)) { $response.StatusCode = 404; return }
    $type = $types[[IO.Path]::GetExtension($file)]
    $response.ContentType = if ($type) { $type } else { 'application/octet-stream' }
    $bytes = [IO.File]::ReadAllBytes($file)
    $response.ContentLength64 = $bytes.Length
    if ($request.HttpMethod -ne 'HEAD') {
      # Sends in the background and closes when done. The page may ask for the
      # next file before it has taken all of this one, so waiting would lock up.
      $response.Close($bytes, $false)
      $sending = $true
    }
  } catch {
    # The page went away before the file was sent.
  } finally {
    if (-not $sending) { try { $response.Close() } catch { } }
  }
}

function Test-AlreadyOpen {
  try { (Invoke-WebRequest $address -UseBasicParsing -TimeoutSec 5).Headers['X-Book-Reader'] -eq 'yes' } catch { $false }
}

function Start-Serving {
  $server = New-Object Net.HttpListener
  $server.Prefixes.Add($address)
  try { $server.Start() } catch {
    if (Test-AlreadyOpen) { Open-Window | Out-Null; return }
    throw 'Another program is using the address Book Reader needs (localhost:47831). Close it and try again.'
  }
  try {
    # Left over only if the computer stopped while Book Reader was open.
    if (-not (Test-Path $keep)) { Clear-Folder $browserData | Out-Null }
    $browser = Open-Window
    $seen = $false
    $gone = 0
    $next = $server.GetContextAsync()
    while (-not $browser.HasExited) {
      if ($next.Wait(250)) {
        Send-Answer $next.Result
        $next = $server.GetContextAsync()
        continue
      }
      # Browsers can linger after their last window closes, so watch the window.
      $browser.Refresh()
      if ($browser.MainWindowHandle -ne 0) { $seen = $true; $gone = 0 }
      elseif ($seen -and ++$gone -ge 8) { break }
    }
  } finally {
    $server.Close()
    Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($browserData) } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    if (-not (Test-Path $keep)) { Clear-Folder $browserData | Out-Null }
  }
}

switch ($Action) {
  'open' {
    # Runs in the background, so the terminal is free again straight away.
    Start-Process powershell -WindowStyle Hidden -ArgumentList "-NoProfile -ExecutionPolicy Bypass -File `"$folder\bookreader.ps1`" run"
  }
  'run' { try { Start-Serving } catch { Show-Problem $_.Exception.Message } }
  'stop' { Stop-Everything }
  'remove' {
    Stop-Everything
    Remove-Item (Join-Path ([Environment]::GetFolderPath('Programs')) 'Book Reader.lnk') -Force -ErrorAction SilentlyContinue
    Remove-Item (Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\bookreader.cmd') -Force -ErrorAction SilentlyContinue
    Set-Location $env:TEMP
    if (Clear-Folder $folder) { Write-Host 'Book Reader is removed, with everything it kept.' -ForegroundColor Green }
    else { Write-Host "Some files are still in use. Restart the computer, then delete this folder: $folder"; exit 1 }
  }
  default { Write-Host 'Use "bookreader" to open Book Reader, or "bookreader remove" to remove it.'; exit 1 }
}
