import jwt from 'jsonwebtoken';
import { query, getSchema } from '../database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Admin yetkisi kontrolü
export const requireAdmin = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const schema = getSchema();
    
    // Kullanıcıyı veritabanından kontrol et
    const result = await query(
      `SELECT id, email, role FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Kullanıcı bulunamadı' });
    }

    const user = result.rows[0];
    
    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin yetkisi gerekli' });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    console.error('Error stack:', error.stack);
    console.error('Token:', req.headers.authorization?.substring(0, 20) + '...');
    return res.status(401).json({ 
      error: 'Geçersiz token',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// JWT token oluştur
export const generateToken = (userId) => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
};

// Kullanıcı token doğrulama (admin olmayan kullanıcılar için)
export const authenticateToken = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'Yetkilendirme gerekli' });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const schema = getSchema();
    
    // Kullanıcıyı veritabanından kontrol et
    const result = await query(
      `SELECT id, email, role, display_name FROM ${schema}.users WHERE id = $1`,
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Kullanıcı bulunamadı' });
    }

    req.user = result.rows[0];
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(401).json({ 
      error: 'Geçersiz token',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

