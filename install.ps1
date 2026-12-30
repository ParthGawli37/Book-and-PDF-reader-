# Installs Book Reader for the current Windows user. No admin rights needed.
#   irm https://raw.githubusercontent.com/ParthGawli37/Book-and-PDF-reader-/main/install.ps1 | iex
# Everything goes in one folder, plus a Start menu entry and the "bookreader"
# command. "bookreader remove" takes all of it away again.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue' # the progress bar makes downloads slow
  $folder = Join-Path $env:LOCALAPPDATA 'BookReader'
  $source = 'https://github.com/ParthGawli37/Book-and-PDF-reader-/archive/refs/heads/app.zip'
  $work = Join-Path $env:TEMP ('BookReader-' + [guid]::NewGuid())

  try {
    New-Item -ItemType Directory -Path $work | Out-Null
    $zip = Join-Path $work 'app.zip'
    Write-Host 'Getting Book Reader...'
    if ($env:BOOKREADER_ZIP) { Copy-Item $env:BOOKREADER_ZIP $zip } # used by the tests
    else { Invoke-WebRequest $source -OutFile $zip -UseBasicParsing }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, (Join-Path $work 'files'))
    $new = (Get-ChildItem (Join-Path $work 'files') -Recurse -Filter 'bookreader.ps1' | Select-Object -First 1).DirectoryName
    if (-not $new -or -not (Test-Path (Join-Path $new 'app\index.html'))) { throw 'The download is incomplete. Please try again.' }

    # An open copy is closed first, so an update replaces every file.
    $old = Join-Path $folder 'bookreader.ps1'
    if (Test-Path $old) { powershell -NoProfile -ExecutionPolicy Bypass -File $old stop }
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    if (Test-Path (Join-Path $folder 'app')) { Remove-Item (Join-Path $folder 'app') -Recurse -Force }
    Copy-Item (Join-Path $new 'app') $folder -Recurse
    foreach ($file in 'bookreader.ps1', 'bookreader.ico') { Copy-Item (Join-Path $new $file) $folder -Force }

    # Windows already looks for commands in this folder.
    $commands = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps'
    New-Item -ItemType Directory -Path $commands -Force | Out-Null
    Copy-Item (Join-Path $new 'bookreader.cmd') $commands -Force

    $shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Programs')) 'Book Reader.lnk'))
    $shortcut.TargetPath = Join-Path $PSHOME 'powershell.exe'
    if (-not (Test-Path $shortcut.TargetPath)) { $shortcut.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" }
    $shortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$folder\bookreader.ps1`" run"
    $shortcut.IconLocation = "$folder\bookreader.ico"
    $shortcut.WindowStyle = 7
    $shortcut.Save()

    Write-Host ''
    Write-Host 'Book Reader is installed.' -ForegroundColor Green
    if (Get-Command bookreader -ErrorAction SilentlyContinue) { Write-Host '  Open it:    bookreader' }
    Write-Host '  Or find "Book Reader" in the Start menu.'
    Write-Host '  Remove it:  bookreader remove'
  } finally {
    Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
  }
}
