// Kullanıcı dilini İngilizce yapmak için tarayıcı console'unda çalıştırın:
// Bu dosyayı tarayıcı console'una yapıştırın veya bu komutları çalıştırın:

// 1. localStorage'ı güncelle
localStorage.setItem('userLanguage', 'en');

// 2. LanguageContext'i tetikle
window.dispatchEvent(new Event('languageChanged'));

// 3. Eğer kullanıcı giriş yapmışsa backend'de de güncelle
const token = localStorage.getItem('userToken');
if (token) {
  fetch('http://localhost:3000/api/auth/profile', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ language: 'en' })
  })
  .then(response => response.json())
  .then(data => {
    console.log('✅ Kullanıcı dili backend\'de güncellendi:', data);
    if (data.language) {
      localStorage.setItem('user', JSON.stringify(data));
    }
    // Sayfayı yenile
    window.location.reload();
  })
  .catch(error => {
    console.error('❌ Backend güncelleme hatası:', error);
    // Sadece localStorage güncellendi, sayfayı yenile
    window.location.reload();
  });
} else {
  // Kullanıcı giriş yapmamışsa sadece localStorage güncellendi
  console.log('✅ Dil localStorage\'da güncellendi (giriş yapılmamış)');
  window.location.reload();
}

