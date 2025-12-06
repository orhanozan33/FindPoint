# Kullanıcı Dilini İngilizce Yapma

## Yöntem 1: Tarayıcı Console'unda (Hızlı)

1. Tarayıcıda **F12** tuşuna basın
2. **Console** sekmesine gidin
3. Aşağıdaki kodu yapıştırın ve **Enter**'a basın:

```javascript
// Dil ayarını güncelle
localStorage.setItem('userLanguage', 'en');

// Eğer giriş yapmışsanız backend'de de güncelle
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
  .then(() => {
    console.log('✅ Dil güncellendi! Sayfa yenileniyor...');
    window.location.reload();
  })
  .catch(() => {
    console.log('✅ Dil localStorage\'da güncellendi! Sayfa yenileniyor...');
    window.location.reload();
  });
} else {
  console.log('✅ Dil güncellendi! Sayfa yenileniyor...');
  window.location.reload();
}
```

## Yöntem 2: Profil Ayarlarından

1. Sağ üst köşedeki kullanıcı menüsüne tıklayın
2. "Profil Düzenle" veya "Settings" seçeneğine tıklayın
3. Dil seçeneğini "English" olarak değiştirin
4. Kaydet butonuna tıklayın

