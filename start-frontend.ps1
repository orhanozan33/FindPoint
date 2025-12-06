# Frontend Başlatma Scripti
Write-Host "🚀 Frontend başlatılıyor..." -ForegroundColor Green
cd frontend
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Bağımlılıklar yüklendi" -ForegroundColor Green
    Write-Host "🌐 Frontend sunucusu başlatılıyor..." -ForegroundColor Yellow
    npm run dev
} else {
    Write-Host "❌ Bağımlılıklar yüklenemedi" -ForegroundColor Red
}

