# Tüm servisleri arka planda başlat
Write-Host "🔄 Mevcut servisler durduruluyor..." -ForegroundColor Yellow
taskkill /IM node.exe /F 2>$null | Out-Null
taskkill /IM ngrok.exe /F 2>$null | Out-Null
Start-Sleep -Seconds 2

Write-Host "🚀 Servisler arka planda başlatılıyor..." -ForegroundColor Green

# Backend - arka planda
Write-Host "📡 Backend başlatılıyor (port 3000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-WindowStyle Hidden", "-Command", "cd '$PWD\backend'; npm start" -WindowStyle Hidden

Start-Sleep -Seconds 4

# Frontend - arka planda
Write-Host "🌐 Frontend başlatılıyor (port 5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-WindowStyle Hidden", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Hidden

Start-Sleep -Seconds 6

# Ngrok - arka planda ama görünür (URL'leri görmek için)
Write-Host "🔗 Ngrok başlatılıyor..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; ngrok start --all --config ngrok.yml" -WindowStyle Normal

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "✅ Tüm servisler arka planda başlatıldı!" -ForegroundColor Green
Write-Host "📍 Backend: http://localhost:3000" -ForegroundColor Gray
Write-Host "📍 Frontend: http://localhost:5173" -ForegroundColor Gray
Write-Host "📍 Ngrok penceresinde HTTPS URL görünecek" -ForegroundColor Yellow
Write-Host ""
Write-Host "📲 Ngrok penceresindeki HTTPS URL'yi telefonda açın" -ForegroundColor Cyan













