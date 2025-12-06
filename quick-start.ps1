# Hızlı başlatma scripti
Write-Host "🔄 Servisler başlatılıyor..." -ForegroundColor Green

# Mevcut servisleri durdur
taskkill /IM node.exe /F 2>$null | Out-Null
taskkill /IM ngrok.exe /F 2>$null | Out-Null
Start-Sleep -Seconds 2

# Backend
Write-Host "📡 Backend başlatılıyor..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; npm start" -WindowStyle Minimized

Start-Sleep -Seconds 4

# Frontend  
Write-Host "🌐 Frontend başlatılıyor..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Minimized

Start-Sleep -Seconds 6

# Ngrok
Write-Host "🔗 Ngrok başlatılıyor..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD'; ngrok start --all --config ngrok.yml" -WindowStyle Normal

Write-Host ""
Write-Host "✅ Tamamlandı! Ngrok penceresindeki HTTPS URL'yi kopyalayın." -ForegroundColor Green













