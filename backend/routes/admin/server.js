import express from 'express';
import { requireAdmin } from '../../middleware/auth.js';
import os from 'os';

const router = express.Router();

// Sunucu durumu
router.get('/status', requireAdmin, async (req, res) => {
  try {
    const uptime = process.uptime();
    const memory = process.memoryUsage();
    const cpuCount = os.cpus().length;
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    
    res.json({
      status: 'running',
      uptime: Math.floor(uptime),
      uptimeFormatted: formatUptime(uptime),
      memory: {
        used: Math.round(memory.heapUsed / 1024 / 1024),
        total: Math.round(memory.heapTotal / 1024 / 1024),
        external: Math.round(memory.external / 1024 / 1024),
        systemTotal: Math.round(totalMem / 1024 / 1024 / 1024),
        systemFree: Math.round(freeMem / 1024 / 1024 / 1024),
        systemUsed: Math.round((totalMem - freeMem) / 1024 / 1024 / 1024)
      },
      cpu: {
        count: cpuCount,
        model: os.cpus()[0]?.model || 'Unknown'
      },
      platform: {
        type: os.type(),
        platform: os.platform(),
        arch: os.arch(),
        hostname: os.hostname()
      }
    });
  } catch (error) {
    console.error('Error fetching server status:', error);
    res.status(500).json({ error: 'Sunucu durumu alınırken hata oluştu' });
  }
});

// Sunucuyu yeniden başlat (sinyal gönder)
router.post('/restart', requireAdmin, async (req, res) => {
  try {
    res.json({ message: 'Sunucu yeniden başlatılıyor...' });
    
    // 2 saniye sonra process'i yeniden başlat
    setTimeout(() => {
      process.exit(0);
    }, 2000);
  } catch (error) {
    console.error('Error restarting server:', error);
    res.status(500).json({ error: 'Sunucu yeniden başlatılırken hata oluştu' });
  }
});

// Sunucuyu durdur
router.post('/stop', requireAdmin, async (req, res) => {
  try {
    res.json({ message: 'Sunucu durduruluyor...' });
    
    setTimeout(() => {
      process.exit(0);
    }, 1000);
  } catch (error) {
    console.error('Error stopping server:', error);
    res.status(500).json({ error: 'Sunucu durdurulurken hata oluştu' });
  }
});

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  
  if (days > 0) {
    return `${days}g ${hours}s ${minutes}dk`;
  } else if (hours > 0) {
    return `${hours}s ${minutes}dk ${secs}sn`;
  } else if (minutes > 0) {
    return `${minutes}dk ${secs}sn`;
  } else {
    return `${secs}sn`;
  }
}

export default router;













