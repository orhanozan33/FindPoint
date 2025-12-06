# GitHub'a Push Script
# Bu script, projeyi GitHub'a yükler

Write-Host "🚀 GitHub'a Push İşlemi Başlatılıyor..." -ForegroundColor Cyan

# Git kontrolü
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Git yüklü değil!" -ForegroundColor Red
    Write-Host "📥 Git'i indirmek için: https://git-scm.com/download/win" -ForegroundColor Yellow
    Write-Host "⚠️ Git'i yükledikten sonra terminali kapatıp yeniden açın ve bu scripti tekrar çalıştırın." -ForegroundColor Yellow
    pause
    exit
}

Write-Host "✅ Git bulundu: $(git --version)" -ForegroundColor Green

# Proje dizinine git
$projectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectDir

# Git repo kontrolü
if (-not (Test-Path .git)) {
    Write-Host "📁 Git repository başlatılıyor..." -ForegroundColor Cyan
    git init
    git branch -M main
}

# Remote kontrolü
$remoteUrl = git remote get-url origin 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "🔗 Remote repository ekleniyor..." -ForegroundColor Cyan
    git remote add origin https://github.com/orhanozan33/FindPoint.git
} else {
    Write-Host "✅ Remote repository mevcut: $remoteUrl" -ForegroundColor Green
}

# Tüm değişiklikleri ekle
Write-Host "📦 Değişiklikler ekleniyor..." -ForegroundColor Cyan
git add .

# Commit yap
Write-Host "💾 Commit yapılıyor..." -ForegroundColor Cyan
$commitMessage = "Build ve tüm güncellemeler - $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')"
git commit -m $commitMessage

# Push yap
Write-Host "🚀 GitHub'a push ediliyor..." -ForegroundColor Cyan
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Başarıyla GitHub'a yüklendi!" -ForegroundColor Green
    Write-Host "🌐 Repository: https://github.com/orhanozan33/FindPoint" -ForegroundColor Cyan
} else {
    Write-Host "❌ Push işlemi başarısız oldu!" -ForegroundColor Red
    Write-Host "⚠️ GitHub kimlik doğrulaması gerekebilir." -ForegroundColor Yellow
}

pause

