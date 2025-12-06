import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './database.js';
import listingsRouter from './routes/listings.js';
import { initSocket } from './socket.js';
import { checkExpiredReservations } from './utils/reservationChecker.js';
import { runTranslationBot } from './services/translationBot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Uploads klasörlerini oluştur
const uploadsDir = path.join(__dirname, 'uploads');
const profilesDir = path.join(uploadsDir, 'profiles');
const listingsDir = path.join(uploadsDir, 'listings');
const businessDir = path.join(uploadsDir, 'business');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(profilesDir)) fs.mkdirSync(profilesDir, { recursive: true });
if (!fs.existsSync(listingsDir)) fs.mkdirSync(listingsDir, { recursive: true });
if (!fs.existsSync(businessDir)) fs.mkdirSync(businessDir, { recursive: true });

const app = express();
const httpServer = createServer(app);
const io = initSocket(httpServer);

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static files (uploads için)
app.use('/uploads', express.static('uploads'));

// Routes
app.use('/api/listings', listingsRouter);

// Subcategories Routes (public)
import subcategoriesRouter from './routes/subcategories.js';
app.use('/api/subcategories', subcategoriesRouter);

// Auth Routes
import authRouter from './routes/auth.js';
app.use('/api/auth', authRouter);

// Upload Routes
import uploadRouter from './routes/upload.js';
app.use('/api/upload', uploadRouter);

// Business Routes
import businessRouter from './routes/business.js';
app.use('/api/business', businessRouter);

// Messages Routes
import messagesRouter from './routes/messages.js';
app.use('/api/messages', messagesRouter);

// Users Routes
import usersRouter from './routes/users.js';
app.use('/api/users', usersRouter);

// Notifications Routes
import notificationsRouter from './routes/notifications.js';
app.use('/api/notifications', notificationsRouter);

// Orders Routes
import ordersRouter from './routes/orders.js';
app.use('/api/orders', ordersRouter);

// Translation Bot Routes
import translationBotRouter from './routes/translationBot.js';
app.use('/api/translation-bot', translationBotRouter);

// Translations Routes
import translationsRouter from './routes/translations.js';
app.use('/api/translations', translationsRouter);

// Admin Routes
import adminAuthRouter from './routes/admin/auth.js';
import adminUsersRouter from './routes/admin/users.js';
import adminListingsRouter from './routes/admin/listings.js';
import adminCategoriesRouter from './routes/admin/categories.js';
import adminSubcategoriesRouter from './routes/admin/subcategories.js';
import adminDatabaseRouter from './routes/admin/database.js';
import adminServerRouter from './routes/admin/server.js';
import adminSecurityRouter from './routes/admin/security.js';
import adminNotificationsRouter from './routes/admin/notifications.js';
import adminOrdersRouter from './routes/admin/orders.js';

app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/admin/users', adminUsersRouter);
app.use('/api/admin/listings', adminListingsRouter);
app.use('/api/admin/categories', adminCategoriesRouter);
app.use('/api/admin/subcategories', adminSubcategoriesRouter);
app.use('/api/admin/database', adminDatabaseRouter);
app.use('/api/admin/server', adminServerRouter);
app.use('/api/admin/security', adminSecurityRouter);
app.use('/api/admin/notifications', adminNotificationsRouter);
app.use('/api/admin/orders', adminOrdersRouter);

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Global Error Handler:', err);
  console.error('Request URL:', req.url);
  console.error('Request Method:', req.method);
  console.error('Error Stack:', err.stack);
  res.status(err.status || 500).json({ 
    error: err.message || 'Sunucu hatası oluştu',
    details: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Marketplace API is running' });
});

// Veritabanını başlat ve sunucuyu başlat
initDatabase()
  .then(() => {
    httpServer.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Marketplace Backend API çalışıyor:`);
      console.log(`   📍 Local:   http://localhost:${PORT}`);
      console.log(`   🌐 Network: http://0.0.0.0:${PORT}`);
      console.log(`   📡 API:     http://localhost:${PORT}/api`);
      console.log(`   🔌 Socket.io aktif`);
      
      // İlk kontrolü hemen yap
      checkExpiredReservations();
      
      // Her 1 dakikada bir rezerve süresi kontrol et
      setInterval(() => {
        checkExpiredReservations();
      }, 60000); // 60 saniye = 1 dakika
      
      console.log(`   ⏰ Rezerve süresi kontrolü aktif (her 1 dakikada bir)`);
      
      // Çeviri botunu periyodik olarak çalıştır
      // İlk çalıştırma: 5 dakika sonra (sunucu başladıktan sonra)
      setTimeout(async () => {
        console.log('🤖 Çeviri botu ilk çalıştırılıyor (5 dakika sonra)...');
        try {
          await runTranslationBot();
        } catch (error) {
          console.error('❌ Çeviri botu hatası:', error);
        }
      }, 5 * 60 * 1000); // 5 dakika
      
      // Her 2 saatte bir çeviri botunu çalıştır (daha sık çeviri için)
      setInterval(async () => {
        console.log('🤖 Çeviri botu periyodik çalıştırılıyor (2 saatte bir)...');
        try {
          await runTranslationBot();
        } catch (error) {
          console.error('❌ Çeviri botu hatası:', error);
        }
      }, 2 * 60 * 60 * 1000); // 2 saat
      
      console.log(`   🤖 Çeviri botu aktif (ilk çalıştırma: 5 dakika sonra, sonra her 2 saatte bir)`);
      console.log(`   📊 Limitler: ${500} istek/saat, ${8000} istek/gün`);
    });
  })
  .catch((error) => {
    console.error('❌ Sunucu başlatılamadı:', error);
    process.exit(1);
  });

