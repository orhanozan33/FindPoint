import { runTranslationBot } from '../services/translationBot.js';
import '../database.js'; // Database bağlantısını başlat

console.log('🤖 Çeviri botu manuel olarak başlatılıyor...');

runTranslationBot()
  .then((result) => {
    if (result.success) {
      console.log('✅ Çeviri botu başarıyla tamamlandı!');
      console.log('📝 Mesaj:', result.message);
      process.exit(0);
    } else {
      console.error('❌ Çeviri botu hatası:', result.error);
      process.exit(1);
    }
  })
  .catch((error) => {
    console.error('❌ Çeviri botu kritik hatası:', error);
    process.exit(1);
  });

