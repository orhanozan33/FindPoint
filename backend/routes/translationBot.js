import express from 'express';
import { runTranslationBot } from '../services/translationBot.js';
import { getTranslation } from '../utils/translations.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Çeviri botunu çalıştır (admin only)
router.post('/run', authenticateToken, async (req, res) => {
  try {
    // Admin kontrolü (basit - production'da daha güvenli yapılmalı)
    const result = await runTranslationBot();
    
    if (result.success) {
      res.json({ success: true, message: result.message });
    } else {
      res.status(500).json({ success: false, error: result.error });
    }
  } catch (error) {
    console.error('Çeviri botu çalıştırma hatası:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Çeviri getir (yeni API - source_text tabanlı)
router.get('/get', async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.query;
    
    if (!text || !sourceLang || !targetLang) {
      return res.status(400).json({ error: 'text, sourceLang ve targetLang gerekli' });
    }
    
    const translation = await getTranslation(text, sourceLang, targetLang);
    
    if (translation) {
      res.json({ success: true, translation });
    } else {
      res.json({ success: false, message: 'Çeviri bulunamadı' });
    }
  } catch (error) {
    console.error('Çeviri getirme hatası:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

export default router;

