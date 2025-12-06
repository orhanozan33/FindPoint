# Backend'i log dosyasına yönlendirerek başlat
$logFile = "backend-logs-$(Get-Date -Format 'yyyy-MM-dd-HH-mm-ss').txt"
Write-Host "📝 Backend logları şu dosyaya yazılacak: $logFile" -ForegroundColor Green
Write-Host "📂 Dosya konumu: $(Resolve-Path .)\$logFile" -ForegroundColor Cyan
Write-Host ""
Write-Host "Backend başlatılıyor..." -ForegroundColor Yellow
Write-Host "Logları görmek için bu dosyayı açık tutun veya başka bir terminalde 'Get-Content $logFile -Wait' komutunu çalıştırın" -ForegroundColor Yellow
Write-Host ""

cd backend
npm start *> "..\$logFile"

