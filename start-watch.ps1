# Watch mode ile backend ve frontend'i başlat
# Bu script değişiklikleri otomatik algılar ve yeniden başlatır

Write-Host "🔄 Watch Mode - Otomatik Yeniden Başlatma Aktif" -ForegroundColor Cyan
Write-Host ""

# Mevcut process'leri durdur
Write-Host "⏹️  Mevcut servisler durduruluyor..." -ForegroundColor Yellow
Get-Process -Name node -ErrorAction SilentlyContinue | Where-Object { 
    $_.Path -like "*node*" 
} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Backend'i watch mode'da başlat
Write-Host "🚀 Backend başlatılıyor (watch mode)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; npm start" -WindowStyle Normal

# Frontend'i başlat (Vite zaten hot reload yapıyor)
Write-Host "🚀 Frontend başlatılıyor (hot reload aktif)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Servisler başlatıldı!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Notlar:" -ForegroundColor Cyan
Write-Host "   • Backend: node --watch ile otomatik yeniden başlatılıyor"
Write-Host "   • Frontend: Vite hot reload ile otomatik güncelleniyor"
Write-Host "   • Dosya değişikliklerini algıladığında otomatik restart yapılacak"
Write-Host ""
Write-Host "📍 Backend: http://localhost:3000"
Write-Host "📍 Frontend: http://localhost:5173"
Write-Host ""
Write-Host "⏹️  Durdurmak için: Ctrl+C veya pencereyi kapatın"













