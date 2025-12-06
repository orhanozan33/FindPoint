# Tüm servisleri başlat
Write-Host "🚀 Tüm servisler başlatılıyor..." -ForegroundColor Green

# Backend'i başlat
Write-Host "📡 Backend başlatılıyor (port 3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; npm start" -WindowStyle Normal

# 3 saniye bekle
Start-Sleep -Seconds 3

# Frontend'i başlat
Write-Host "🌐 Frontend başlatılıyor (port 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Normal

# 5 saniye bekle
Start-Sleep -Seconds 5

# Ngrok'u başlat
Write-Host "🔗 Ngrok başlatılıyor..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; .\start-ngrok.ps1" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Tüm servisler başlatıldı!" -ForegroundColor Green
Write-Host "📍 Backend: http://localhost:3000" -ForegroundColor Cyan
Write-Host "📍 Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host ""
Write-Host "📲 Ngrok penceresinde görünen HTTPS URL'yi telefonda açın" -ForegroundColor Yellow
