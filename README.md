# Marketplace - Facebook Marketplace Tarzı İlan Sitesi

Hem desktop hem mobil uyumlu, PostgreSQL veritabanı kullanan modern bir marketplace uygulaması.

## Özellikler

- 🏠 **Kategori Bazlı İlanlar**: Housing, Vehicles, Buy & Sell kategorileri
- 🗺️ **Harita Entegrasyonu**: Leaflet ile interaktif harita görünümü
- 📱 **Tam Responsive**: Mobil ve desktop uyumlu tasarım
- 🔍 **Filtreleme**: Kategori, konum ve yarıçap bazlı filtreleme
- 💾 **PostgreSQL**: Güçlü veritabanı desteği
- ⚡ **Modern Stack**: React + Vite + Express.js

## Kurulum

### Gereksinimler

- Node.js 18+
- PostgreSQL 12+
- npm veya yarn

### 1. Veritabanı Kurulumu

PostgreSQL'de veritabanı oluşturun (opsiyonel, varsayılan olarak `postgres` kullanılır):

```sql
CREATE DATABASE marketplace;
```

### 2. Backend Kurulumu

```bash
cd backend
npm install
```

`.env` dosyası oluşturun:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=your_password
DB_SCHEMA=uygulama
PORT=3000
JWT_SECRET=your_jwt_secret_key
```

### 3. Frontend Kurulumu

```bash
cd frontend
npm install
```

## Çalıştırma

### Backend

```bash
cd backend
npm start
```

Backend `http://localhost:3000` adresinde çalışacak.

### Frontend

```bash
cd frontend
npm run dev
```

Frontend `http://localhost:5173` adresinde çalışacak.

## Erişim Linkleri

### Desktop
- Frontend: http://localhost:5173
- Backend API: http://localhost:3000/api

### Mobil (Aynı ağda)
- Frontend: http://[BILGISAYAR_IP]:5173
- Backend API: http://[BILGISAYAR_IP]:3000/api

IP adresinizi öğrenmek için:
- Windows: `ipconfig`
- Mac/Linux: `ifconfig` veya `ip addr`

## Veritabanı Şeması

Uygulama `uygulama` schema'sı altında çalışır:

- `categories`: Kategoriler
- `listings`: İlanlar
- `listing_details`: İlan detayları (JSONB)
- `users`: Kullanıcılar

## API Endpoints

- `GET /api/listings` - Tüm ilanları getir
- `GET /api/listings/:id` - Tek ilan getir
- `POST /api/listings` - Yeni ilan oluştur
- `GET /api/listings/categories/all` - Kategorileri getir
- `GET /api/health` - Sağlık kontrolü

## Teknolojiler

- **Frontend**: React, Vite, Tailwind CSS, Leaflet
- **Backend**: Express.js, PostgreSQL, Node.js
- **Veritabanı**: PostgreSQL (uygulama schema)

## Lisans

MIT

