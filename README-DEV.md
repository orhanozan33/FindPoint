# Geliştirme Notları

## Otomatik Yeniden Başlatma (Watch Mode)

### Backend
Backend artık **otomatik watch mode** ile çalışıyor. `backend/package.json` dosyasında:
- `npm start` → `node --watch index.js` (otomatik yeniden başlatma)
- `npm run dev` → `node --watch index.js` (aynı)

**Backend dosyalarında yaptığınız değişiklikler otomatik algılanır ve sunucu yeniden başlatılır.**

### Frontend
Frontend zaten **Vite Hot Module Replacement (HMR)** ile çalışıyor:
- Dosya değişiklikleri otomatik algılanır
- Tarayıcı otomatik yenilenir (sayfa yenileme gerekmez)
- State korunur

## Başlatma

### Hızlı Başlatma (Watch Mode Aktif)
```powershell
.\quick-start.ps1
```

### Manuel Başlatma
```powershell
# Backend (watch mode)
cd backend
npm start

# Frontend (hot reload)
cd frontend
npm run dev
```

## Notlar

- ✅ Backend değişiklikleri → Otomatik restart
- ✅ Frontend değişiklikleri → Otomatik hot reload
- ❌ Veritabanı şeması değişiklikleri → Manuel restart gerekebilir
- ❌ Yeni npm paketi eklendi → `npm install` + restart

## Sorun Giderme

Eğer otomatik restart çalışmıyorsa:
1. Node.js versiyonunuz 18+ olmalı (`node --version`)
2. Backend terminalinde hata mesajlarını kontrol edin
3. `npm start` yerine `npm run dev` deneyin













