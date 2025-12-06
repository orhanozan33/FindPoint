# Backend Başlatma Scripti
Write-Host "🚀 Backend başlatılıyor..." -ForegroundColor Green
cd backend
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Bağımlılıklar yüklendi" -ForegroundColor Green
    Write-Host "📡 Backend sunucusu başlatılıyor..." -ForegroundColor Yellow
    npm start
} else {
    Write-Host "❌ Bağımlılıklar yüklenemedi" -ForegroundColor Red
}

