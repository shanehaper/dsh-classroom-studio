# 拼接 client-parts/*.js 为单文件 lib/client.js（同一闭包作用域，顺序即依赖）
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$parts = @(
  '00-open.js', '01-utils.js', '02-css.js', '03-controls.js', '04-knowledge.js',
  '05-organization.js', '07-design.js', '08-animaudio.js', '09-styleref.js',
  '11-preview.js', '12-assistant.js', '13-manage.js', '14-root.js'
)
$builder = New-Object System.Text.StringBuilder
foreach ($part in $parts) {
  $path = Join-Path $root "client-parts\$part"
  $content = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
  [void]$builder.AppendLine("// ===== part: $part =====")
  [void]$builder.AppendLine($content)
}
$outDir = Join-Path $root 'lib'
if (-not (Test-Path $outDir)) { New-Item -ItemType Directory -Path $outDir | Out-Null }
$out = Join-Path $outDir 'client.js'
[System.IO.File]::WriteAllText($out, $builder.ToString(), [System.Text.UTF8Encoding]::new($false))
Write-Output ("built {0} ({1} bytes)" -f $out, (Get-Item $out).Length)