import express from 'express';
import { query, getSchema } from '../../database.js';
import { requireAdmin } from '../../middleware/auth.js';
import bcrypt from 'bcryptjs';

const router = express.Router();
const schema = getSchema();

// Güvenlik ayarlarını getir
router.get('/settings', requireAdmin, async (req, res) => {
  try {
    // Güvenlik ayarları tablosu yoksa oluştur
    await query(`
      CREATE TABLE IF NOT EXISTS ${schema}.security_settings (
        id SERIAL PRIMARY KEY,
        key VARCHAR(100) UNIQUE NOT NULL,
        value TEXT,
        description TEXT,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    const result = await query(`
      SELECT * FROM ${schema}.security_settings ORDER BY key
    `);
    
    // Varsayılan ayarları ekle
    if (result.rows.length === 0) {
      const defaultSettings = [
        { key: 'max_login_attempts', value: '5', description: 'Maksimum giriş denemesi' },
        { key: 'lockout_duration', value: '30', description: 'Hesap kilitleme süresi (dakika)' },
        { key: 'password_min_length', value: '8', description: 'Minimum şifre uzunluğu' },
        { key: 'require_strong_password', value: 'true', description: 'Güçlü şifre zorunlu' },
        { key: 'session_timeout', value: '3600', description: 'Oturum zaman aşımı (saniye)' },
        { key: 'enable_2fa', value: 'false', description: 'İki faktörlü kimlik doğrulama' },
        { key: 'ip_whitelist', value: '', description: 'IP beyaz listesi (virgülle ayrılmış)' },
        { key: 'enable_rate_limiting', value: 'true', description: 'Rate limiting aktif' }
      ];
      
      for (const setting of defaultSettings) {
        await query(`
          INSERT INTO ${schema}.security_settings (key, value, description)
          VALUES ($1, $2, $3)
        `, [setting.key, setting.value, setting.description]);
      }
      
      const updatedResult = await query(`
        SELECT * FROM ${schema}.security_settings ORDER BY key
      `);
      
      return res.json(updatedResult.rows);
    }
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching security settings:', error);
    res.status(500).json({ error: 'Güvenlik ayarları yüklenirken hata oluştu' });
  }
});

// Güvenlik ayarlarını güncelle
router.put('/settings/:key', requireAdmin, async (req, res) => {
  try {
    const { key } = req.params;
    const { value, description } = req.body;
    
    const result = await query(`
      UPDATE ${schema}.security_settings 
      SET value = $1, description = COALESCE($2, description), updated_at = CURRENT_TIMESTAMP
      WHERE key = $3
      RETURNING *
    `, [value, description, key]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ayar bulunamadı' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating security setting:', error);
    res.status(500).json({ error: 'Ayar güncellenirken hata oluştu' });
  }
});

// Admin şifresini değiştir
router.post('/change-password', requireAdmin, async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;
    
    if (!oldPassword || !newPassword) {
      return res.status(400).json({ error: 'Eski ve yeni şifre gerekli' });
    }
    
    if (newPassword.length < 8) {
      return res.status(400).json({ error: 'Şifre en az 8 karakter olmalı' });
    }
    
    // Mevcut şifreyi kontrol et
    const userResult = await query(`
      SELECT password_hash FROM ${schema}.users WHERE id = $1
    `, [userId]);
    
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }
    
    const isValid = await bcrypt.compare(oldPassword, userResult.rows[0].password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Eski şifre yanlış' });
    }
    
    // Yeni şifreyi hashle ve güncelle
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    await query(`
      UPDATE ${schema}.users 
      SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
    `, [newPasswordHash, userId]);
    
    res.json({ message: 'Şifre başarıyla değiştirildi' });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ error: 'Şifre değiştirilirken hata oluştu' });
  }
});

// Giriş geçmişi
router.get('/login-history', requireAdmin, async (req, res) => {
  try {
    // Login history tablosu yoksa oluştur
    await query(`
      CREATE TABLE IF NOT EXISTS ${schema}.login_history (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES ${schema}.users(id),
        email VARCHAR(255),
        ip_address VARCHAR(45),
        user_agent TEXT,
        success BOOLEAN,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    const result = await query(`
      SELECT lh.*, u.display_name, u.role
      FROM ${schema}.login_history lh
      LEFT JOIN ${schema}.users u ON lh.user_id = u.id
      ORDER BY lh.created_at DESC
      LIMIT 100
    `);
    
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching login history:', error);
    res.status(500).json({ error: 'Giriş geçmişi yüklenirken hata oluştu' });
  }
});

export default router;













