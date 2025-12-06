param(
  [Parameter(Mandatory=$false)]
  [string]$AuthToken
)

Write-Host "🚀 Ngrok başlatılıyor..." -ForegroundColor Green

try {
  $ngrokVersion = ngrok version 2>$null
} catch {
  Write-Host "❌ ngrok bulunamadı. Lütfen https://ngrok.com/download adresinden kurun ve PATH'e ekleyin." -ForegroundColor Red
  exit 1
}

if ($AuthToken) {
  Write-Host "🔑 Ngrok auth token ayarlanıyor..." -ForegroundColor Yellow
  ngrok config add-authtoken $AuthToken | Out-Null
}

if (-not (Test-Path ".\ngrok.yml")) {
  Write-Host "❌ ngrok.yml bulunamadı. Proje kökünde ngrok.yml dosyası olmalı." -ForegroundColor Red
  exit 1
}

Write-Host "📡 Tüneller başlatılıyor (frontend:5173, backend:3000)..." -ForegroundColor Yellow
Write-Host ""
Write-Host "ℹ️ Bu pencere içinde birazdan ngrok çıktısını göreceksiniz. Çıkmak için CTRL+C." -ForegroundColor Yellow
Write-Host ""

# Ngrok'u aynı pencerede çalıştır ki Forwarding satırlarını burada görebilesin
ngrok start --all --config ngrok.yml



