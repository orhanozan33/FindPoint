import { runTranslationBot } from '../services/translationBot.js';

async function resetAndRun() {
  try {
    console.log('🔄 Çeviri botu durumu sıfırlanıyor ve çalıştırılıyor...');
    const result = await runTranslationBot();
    console.log('\n✅ Bot tamamlandı!');
    console.log('📊 Sonuç:', JSON.stringify(result, null, 2));
    process.exit(0);
  } catch (error) {
    console.error('❌ Hata:', error.message);
    console.error(error);
    process.exit(1);
  }
}

resetAndRun();

