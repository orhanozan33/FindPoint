import express from 'express';
import bcrypt from 'bcryptjs';
import { query, getSchema } from '../../database.js';
import { generateToken } from '../../middleware/auth.js';

const router = express.Router();
const schema = getSchema();

// Admin girişi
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

    if (user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin yetkisi yok' });
    }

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
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Giriş yapılırken hata oluştu' });
  }
});

// Admin kaydı (sadece ilk admin için)
router.post('/register', async (req, res) => {
  try {
    const { email, password, displayName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email ve şifre gerekli' });
    }

    // İlk admin kontrolü
    const adminCheck = await query(
      `SELECT COUNT(*) as count FROM ${schema}.users WHERE role = 'admin'`
    );

    if (parseInt(adminCheck.rows[0].count) > 0) {
      return res.status(403).json({ error: 'Admin kaydı kapalı' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await query(
      `INSERT INTO ${schema}.users (email, password_hash, display_name, role)
       VALUES ($1, $2, $3, 'admin')
       RETURNING id, email, display_name, role`,
      [email.toLowerCase(), passwordHash, displayName || 'Admin']
    );

    const user = result.rows[0];
    const token = generateToken(user.id);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.display_name,
        role: user.role,
      },
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'Bu email zaten kullanılıyor' });
    }
    console.error('Admin register error:', error);
    res.status(500).json({ error: 'Kayıt yapılırken hata oluştu' });
  }
});

export default router;
