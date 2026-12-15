# Cria na area de trabalho o atalho "Painel Tutookie".
# Ele abre o painel em uma janela propria do Chrome que imprime direto na
# impressora padrao do Windows, toca o aviso de pedido sem precisar de clique
# e continua consultando os pedidos mesmo minimizada. Tambem desliga o rodape
# do Chrome (endereco e pagina), que faz a impressora puxar papel em branco.
#
# Depois de publicar o site, rode de novo com o endereco novo:
#   -Url "https://endereco-do-site/admin"
param(
  [string]$Url = 'http://localhost:5173/admin',
  # Pasta separada: sem ela, as opcoes sao ignoradas se o Chrome ja estiver aberto
  [string]$Perfil = "$env:LOCALAPPDATA\TutookiePainel",
  [string]$Destino = [Environment]::GetFolderPath('Desktop')
)

$ErrorActionPreference = 'Stop'

$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $chrome) {
  Write-Host 'O Google Chrome nao foi encontrado neste computador.' -ForegroundColor Red
  exit 1
}

# O Chrome regrava as opcoes ao fechar: o painel precisa estar fechado
$open = Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" |
  Where-Object { $_.CommandLine -and $_.CommandLine.Contains($Perfil) }
if ($open) {
  Write-Host 'Feche a janela do Painel Tutookie e rode este comando de novo.' -ForegroundColor Yellow
  exit 1
}

# Desliga "Cabecalhos e rodapes", so no perfil do painel. Muda apenas esse
# trecho do arquivo: o login e as outras opcoes continuam iguais.
$preferences = Join-Path $Perfil 'Default\Preferences'
$utf8 = New-Object System.Text.UTF8Encoding $false
$text = '{}'
if (Test-Path $preferences) { $text = [IO.File]::ReadAllText($preferences, $utf8) }

$off = '\"isHeaderFooterEnabled\":false'
$sticky = '"print_preview_sticky_settings":{"appState":"{'
$section = $sticky + '\"version\":2,' + $off + '}"}'
if ($text -match '\\"isHeaderFooterEnabled\\":(true|false)') {
  $text = $text.Replace('\"isHeaderFooterEnabled\":true', $off)
} elseif ($text.Contains($sticky)) {
  $text = $text.Replace($sticky, $sticky + $off + ',')
} elseif ($text.Contains('"printing":{}')) {
  $text = $text.Replace('"printing":{}', '"printing":{' + $section + '}')
} elseif ($text.Contains('"printing":{')) {
  $text = $text.Replace('"printing":{', '"printing":{' + $section + ',')
} elseif ($text -eq '{}') {
  $text = '{"printing":{' + $section + '}}'
} else {
  $text = '{"printing":{' + $section + '},' + $text.Substring(1)
}

# So grava se o resultado estiver correto
$footerOff = $false
try {
  $saved = ($text | ConvertFrom-Json).printing.print_preview_sticky_settings.appState | ConvertFrom-Json
  $footerOff = $saved.isHeaderFooterEnabled -eq $false
} catch {}
if ($footerOff) {
  New-Item -ItemType Directory -Force (Split-Path $preferences) | Out-Null
  [IO.File]::WriteAllText($preferences, $text, $utf8)
  Write-Output 'Rodape do Chrome desligado no painel.'
} else {
  Write-Host 'Nao foi possivel desligar o rodape do Chrome. O atalho sera criado assim mesmo.' -ForegroundColor Yellow
}

$file = Join-Path $Destino 'Painel Tutookie.lnk'
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($file)
$shortcut.TargetPath = $chrome
$shortcut.Arguments = @(
  "--app=$Url",
  "--user-data-dir=`"$Perfil`"",
  '--kiosk-printing',
  '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling',
  '--disable-backgrounding-occluded-windows',
  '--disable-renderer-backgrounding',
  '--no-first-run',
  '--no-default-browser-check'
) -join ' '
$shortcut.Description = 'Painel da Tutookie com impressao direta'
$shortcut.Save()

Write-Output "Atalho criado: $file"
