import express from 'express';
import bcrypt from 'bcryptjs';
import { query, getSchema } from '../database.js';
import { generateToken } from '../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Kullanıcı girişi
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email ve şifre gerekli' });
    }

    const result = await query(
      `SELECT * FROM ${schema}.users WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Geçersiz email veya şifre' });
    }

    const user = result.rows[0];

    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Geçersiz email veya şifre' });
    }

    const token = generateToken(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        phone: user.phone,
        address: user.address,
        province: user.province,
        city: user.city,
        postalCode: user.postal_code,
        photoUrl: user.photo_url,
        language: user.language || 'en',
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Giriş yapılırken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Kullanıcı kaydı
router.post('/register', async (req, res) => {
  try {
    const { 
      email, 
      password, 
      firstName, 
      lastName, 
      phone, 
      address, 
      province, 
      city, 
      postalCode,
      photoUrl,
      language
    } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email ve şifre gerekli' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const displayName = firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || '';

    const result = await query(
      `INSERT INTO ${schema}.users (
        email, password_hash, display_name, first_name, last_name, 
        phone, address, province, city, postal_code, photo_url, role, language
      )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'user', $12)
       RETURNING id, email, display_name, first_name, last_name, role, phone, address, province, city, postal_code, photo_url, language`,
      [
        email.toLowerCase(), 
        passwordHash, 
        displayName,
        firstName || '',
        lastName || '',
        phone || '',
        address || '',
        province || '',
        city || '',
        postalCode || '',
        photoUrl || null,
        language || 'en'
      ]
    );

    const user = result.rows[0];
    const token = generateToken(user.id);

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
        phone: user.phone,
        address: user.address,
        province: user.province,
        city: user.city,
        postalCode: user.postal_code,
        photoUrl: user.photo_url,
        language: user.language || 'en',
      },
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu email zaten kullanılıyor' });
    }
    console.error('Register error:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    res.status(500).json({ 
      error: 'Kayıt yapılırken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Token doğrulama
router.get('/me', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const result = await query(
      `SELECT id, email, display_name, first_name, last_name, role, phone, address, province, city, postal_code, photo_url, language FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      phone: user.phone,
      address: user.address,
      province: user.province,
      city: user.city,
      postalCode: user.postal_code,
      photoUrl: user.photo_url,
      language: user.language || 'en', // Dil alanını response'a ekle
    });
  } catch (error) {
    return res.status(401).json({ error: 'Geçersiz token' });
  }
});

// Profil güncelleme
router.put('/profile', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { 
      firstName, 
      lastName, 
      phone, 
      address, 
      province, 
      city, 
      postalCode,
      photoUrl,
      language
    } = req.body;

    const displayName = firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || '';

    const result = await query(
      `UPDATE ${schema}.users 
       SET display_name = $1, first_name = $2, last_name = $3, phone = $4, 
           address = $5, province = $6, city = $7, postal_code = $8, photo_url = $9, language = $10, updated_at = CURRENT_TIMESTAMP
       WHERE id = $11
       RETURNING id, email, display_name, first_name, last_name, role, phone, address, province, city, postal_code, photo_url, language`,
      [
        displayName,
        firstName || '',
        lastName || '',
        phone || '',
        address || '',
        province || '',
        city || '',
        postalCode || '',
        photoUrl || null,
        language || 'en',
        decoded.userId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = result.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      displayName: user.display_name,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role,
      phone: user.phone,
      address: user.address,
      province: user.province,
      city: user.city,
      postalCode: user.postal_code,
      photoUrl: user.photo_url,
      language: user.language || 'en', // Dil alanını response'a ekle
    });
  } catch (error) {
    console.error('Profile update error:', error);
    console.error('Error stack:', error.stack);
    console.error('Request body:', req.body);
    console.error('User ID:', req.headers.authorization ? 'Token provided' : 'No token');
    
    // JWT hatası kontrolü
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Geçersiz veya süresi dolmuş token',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    
    res.status(500).json({ 
      error: 'Profil güncellenirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Şifre değiştirme
router.put('/change-password', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Mevcut şifre ve yeni şifre gerekli' });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Yeni şifre en az 6 karakter olmalıdır' });
    }

    // Kullanıcıyı ve mevcut şifreyi kontrol et
    const userResult = await query(
      `SELECT password_hash FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = userResult.rows[0];
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Mevcut şifre yanlış' });
    }

    // Yeni şifreyi hashle ve güncelle
    const newPasswordHash = await bcrypt.hash(newPassword, 10);
    
    await query(
      `UPDATE ${schema}.users 
       SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [newPasswordHash, decoded.userId]
    );

    res.json({ message: 'Şifre başarıyla değiştirildi' });
  } catch (error) {
    console.error('Change password error:', error);
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Geçersiz veya süresi dolmuş token',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    res.status(500).json({ 
      error: 'Şifre değiştirilirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// E-posta değiştirme
router.put('/change-email', async (req, res) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Token gerekli' });
    }

    const jwt = (await import('jsonwebtoken')).default;
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { newEmail, password } = req.body;

    if (!newEmail || !password) {
      return res.status(400).json({ error: 'Yeni e-posta ve şifre gerekli' });
    }

    // E-posta formatını kontrol et
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      return res.status(400).json({ error: 'Geçerli bir e-posta adresi giriniz' });
    }

    // Kullanıcıyı ve şifreyi kontrol et
    const userResult = await query(
      `SELECT password_hash, email FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = userResult.rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Şifre yanlış' });
    }

    // E-posta zaten kullanılıyor mu kontrol et
    const emailCheck = await query(
      `SELECT id FROM ${schema}.users WHERE email = $1 AND id != $2`,
      [newEmail.toLowerCase(), decoded.userId]
    );

    if (emailCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Bu e-posta adresi zaten kullanılıyor' });
    }

    // E-postayı güncelle
    const result = await query(
      `UPDATE ${schema}.users 
       SET email = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, email, display_name, first_name, last_name, role, phone, address, province, city, postal_code, photo_url`,
      [newEmail.toLowerCase(), decoded.userId]
    );

    const updatedUser = result.rows[0];
    res.json({
      id: updatedUser.id,
      email: updatedUser.email,
      displayName: updatedUser.display_name,
      firstName: updatedUser.first_name,
      lastName: updatedUser.last_name,
      role: updatedUser.role,
      phone: updatedUser.phone,
      address: updatedUser.address,
      province: updatedUser.province,
      city: updatedUser.city,
      postalCode: updatedUser.postal_code,
      photoUrl: updatedUser.photo_url,
    });
  } catch (error) {
    console.error('Change email error:', error);
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu e-posta adresi zaten kullanılıyor' });
    }
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ 
        error: 'Geçersiz veya süresi dolmuş token',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
    res.status(500).json({ 
      error: 'E-posta değiştirilirken hata oluştu',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

export default router;
