// Kullanıcı dilini İngilizce yapmak için script
// Kullanım: node scripts/set-user-language-en.js <user-email>

import { query, getSchema } from '../database.js';
import dotenv from 'dotenv';

dotenv.config();

const schema = getSchema();

async function setUserLanguageToEnglish(email) {
  try {
    // Kullanıcıyı bul
    const userResult = await query(
      `SELECT id, email, language FROM ${schema}.users WHERE email = $1`,
      [email.toLowerCase()]
    );

    if (userResult.rows.length === 0) {
      console.log(`❌ Kullanıcı bulunamadı: ${email}`);
      return;
    }

    const user = userResult.rows[0];
    console.log(`👤 Kullanıcı bulundu: ${user.email}`);
    console.log(`📝 Mevcut dil: ${user.language || 'Ayarlanmamış'}`);

    // Dilini İngilizce yap
    await query(
      `UPDATE ${schema}.users SET language = 'en', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [user.id]
    );

    console.log(`✅ Kullanıcı dili İngilizce olarak güncellendi!`);
    console.log(`🔄 Kullanıcının tarayıcıyı yenilemesi gerekiyor.`);

  } catch (error) {
    console.error('❌ Hata:', error);
  } finally {
    process.exit(0);
  }
}

// Email parametresini al
const email = process.argv[2] || 'emir@gmail.com';

console.log(`🚀 Kullanıcı dilini İngilizce yapılıyor: ${email}`);
setUserLanguageToEnglish(email);

