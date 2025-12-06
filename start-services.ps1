# Backend ve Frontend servislerini başlat
Write-Host "🔄 Mevcut servisler durduruluyor..." -ForegroundColor Yellow
taskkill /IM node.exe /F 2>$null | Out-Null
Start-Sleep -Seconds 2

Write-Host "🚀 Backend başlatılıyor..." -ForegroundColor Cyan
$backendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\backend'; npm start" -WindowStyle Normal -PassThru

Start-Sleep -Seconds 5

# Backend'in çalışıp çalışmadığını kontrol et
$backendRunning = $false
$maxAttempts = 15
$attempt = 0

Write-Host "⏳ Backend başlatılması bekleniyor..." -ForegroundColor Yellow
while (-not $backendRunning -and $attempt -lt $maxAttempts) {
    $attempt++
    Start-Sleep -Seconds 1
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000/api/health" -Method GET -TimeoutSec 2 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            $backendRunning = $true
            Write-Host "✅ Backend çalışıyor (http://localhost:3000)" -ForegroundColor Green
        }
    } catch {
        # Backend henüz hazır değil
        if ($attempt % 3 -eq 0) {
            Write-Host "   Hala bekleniyor... ($attempt/$maxAttempts)" -ForegroundColor Gray
        }
    }
}

if (-not $backendRunning) {
    # Health endpoint yoksa port kontrolü yap
    $portCheck = netstat -ano | findstr ":3000" | findstr "LISTENING"
    if ($portCheck) {
        $backendRunning = $true
        Write-Host "✅ Backend port 3000'de dinliyor" -ForegroundColor Green
    } else {
        Write-Host "⚠️  Backend başlatılamadı, yine de devam ediliyor..." -ForegroundColor Yellow
    }
}

# Frontend'in çalışıp çalışmadığını kontrol et
Write-Host "`n🔍 Frontend kontrol ediliyor..." -ForegroundColor Cyan
$frontendRunning = $false

try {
    $response = Invoke-WebRequest -Uri "http://localhost:5173" -Method GET -TimeoutSec 2 -ErrorAction SilentlyContinue
    if ($response.StatusCode -eq 200) {
        $frontendRunning = $true
        Write-Host "✅ Frontend zaten çalışıyor (http://localhost:5173)" -ForegroundColor Green
    }
} catch {
    # Frontend çalışmıyor
}

if (-not $frontendRunning) {
    # Port kontrolü
    $portCheck = netstat -ano | findstr ":5173" | findstr "LISTENING"
    if ($portCheck) {
        $frontendRunning = $true
        Write-Host "✅ Frontend port 5173'te dinliyor" -ForegroundColor Green
    }
}

if (-not $frontendRunning) {
    Write-Host "🚀 Frontend başlatılıyor..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PWD\frontend'; npm run dev" -WindowStyle Normal
    Start-Sleep -Seconds 3
    
    # Frontend'in başladığını kontrol et
    $frontendStarted = $false
    $maxAttempts = 10
    $attempt = 0
    
    while (-not $frontendStarted -and $attempt -lt $maxAttempts) {
        $attempt++
        Start-Sleep -Seconds 1
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:5173" -Method GET -TimeoutSec 2 -ErrorAction SilentlyContinue
            if ($response.StatusCode -eq 200) {
                $frontendStarted = $true
                Write-Host "✅ Frontend başlatıldı (http://localhost:5173)" -ForegroundColor Green
            }
        } catch {
            # Frontend henüz hazır değil
        }
    }
    
    if (-not $frontendStarted) {
        $portCheck = netstat -ano | findstr ":5173" | findstr "LISTENING"
        if ($portCheck) {
            Write-Host "✅ Frontend port 5173'te dinliyor" -ForegroundColor Green
        } else {
            Write-Host "⚠️  Frontend başlatılamadı, manuel olarak kontrol edin" -ForegroundColor Yellow
        }
    }
}

Write-Host "`n✨ Servisler hazır!" -ForegroundColor Green
Write-Host "📍 Backend: http://localhost:3000" -ForegroundColor Gray
Write-Host "📍 Frontend: http://localhost:5173" -ForegroundColor Gray
Write-Host "`nServisleri durdurmak için: taskkill /IM node.exe /F" -ForegroundColor Yellow

