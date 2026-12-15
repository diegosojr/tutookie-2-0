# Agenda no Windows o backup diario da loja publicada, ao meio-dia. Se o
# computador estiver desligado na hora, faz assim que ele for ligado.
# Para desfazer: Unregister-ScheduledTask -TaskName 'Backup Tutookie'
$ErrorActionPreference = 'Stop'

$backend = Join-Path (Split-Path $PSScriptRoot) 'backend'
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
  Write-Host 'O Node.js nao foi encontrado neste computador.' -ForegroundColor Red
  exit 1
}

# conhost --headless: roda sem abrir janela
$action = New-ScheduledTaskAction -Execute 'conhost.exe' `
  -Argument "--headless `"$node`" src/scripts/backup.js" -WorkingDirectory $backend
$trigger = New-ScheduledTaskTrigger -Daily -At '12:00'
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -RunOnlyIfNetworkAvailable
Register-ScheduledTask -TaskName 'Backup Tutookie' -Action $action -Trigger $trigger `
  -Settings $settings -Description 'Copia diaria dos dados da loja' -Force | Out-Null

Write-Output 'Backup diario agendado para 12:00.'
Write-Output 'As copias ficam em Documentos\Backup Tutookie.'
