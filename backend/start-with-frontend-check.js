// Backend başlatıldığında frontend'i kontrol et ve başlat
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

// Frontend'in çalışıp çalışmadığını kontrol et
const checkFrontend = () => {
  return new Promise((resolve) => {
    const req = http.get('http://localhost:5173', { timeout: 2000 }, (res) => {
      resolve(true);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
};

// Frontend'i başlat
const startFrontend = () => {
  console.log('🚀 Frontend başlatılıyor...');
  const frontendProcess = spawn('npm', ['run', 'dev'], {
    cwd: join(projectRoot, 'frontend'),
    shell: true,
    stdio: 'inherit'
  });
  
  frontendProcess.on('error', (error) => {
    console.error('❌ Frontend başlatılamadı:', error);
  });
  
  return frontendProcess;
};

// Backend başladıktan sonra frontend'i kontrol et
setTimeout(async () => {
  const isFrontendRunning = await checkFrontend();
  
  if (!isFrontendRunning) {
    // Port kontrolü
    const netstat = spawn('netstat', ['-ano'], { shell: true });
    let portCheck = false;
    
    netstat.stdout.on('data', (data) => {
      const output = data.toString();
      if (output.includes(':5173') && output.includes('LISTENING')) {
        portCheck = true;
      }
    });
    
    netstat.on('close', async () => {
      if (!portCheck) {
        console.log('🔍 Frontend çalışmıyor, başlatılıyor...');
        startFrontend();
      } else {
        console.log('✅ Frontend zaten çalışıyor');
      }
    });
  } else {
    console.log('✅ Frontend zaten çalışıyor');
  }
}, 5000); // Backend başladıktan 5 saniye sonra kontrol et

