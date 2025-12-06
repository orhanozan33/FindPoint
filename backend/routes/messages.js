import express from 'express';
import { query, getSchema } from '../database.js';
import { authenticateToken } from '../middleware/auth.js';
import { getIO } from '../socket.js';
import { createNotification } from './notifications.js';

const router = express.Router();
const schema = getSchema();

// Conversation ID oluştur (listing_id ve kullanıcı ID'lerinden)
const getConversationId = (listingId, userId1, userId2) => {
  const ids = [userId1, userId2].sort();
  return `${listingId}_${ids[0]}_${ids[1]}`;
};

// Mesaj gönder
router.post('/send', authenticateToken, async (req, res) => {
  try {
    const { listingId, receiverId, message } = req.body;
    const senderId = req.user.id;

    if (!listingId || !receiverId || !message) {
      return res.status(400).json({ error: 'Eksik bilgi' });
    }

    if (senderId === receiverId) {
      return res.status(400).json({ error: 'Kendinize mesaj gönderemezsiniz' });
    }

    const conversationId = getConversationId(listingId, senderId, receiverId);
    console.log('Mesaj gönderme:', { listingId, receiverId, senderId, conversationId, message });

    // Yeni mesaj gönderilmeden önce, eğer alıcı veya gönderen bu conversation'ı silmişse kontrol et
    // Eğer conversation silinmişse, yeni mesajı da deleted_by ile işaretle (böylece silinen conversation'lar geri gelmez)
    // NOT: Conversation silme kontrolü - eğer kullanıcı için görünür mesaj yoksa (tüm mesajlar deleted_by = kullanıcı), conversation silinmiş demektir
    
    // Alıcı için: Conversation'da alıcının görünür mesajı var mı? (deleted_by != alıcı veya deleted_by IS NULL)
    const receiverVisibleCheck = await query(
      `SELECT COUNT(*)::INTEGER as visible_count
       FROM ${schema}.messages
       WHERE conversation_id = $1
         AND (sender_id = $2::UUID OR receiver_id = $2::UUID)
         AND (deleted_by IS NULL OR deleted_by::text != $2::text)`,
      [conversationId, receiverId]
    );
    
    // Gönderen için: Conversation'da gönderenin görünür mesajı var mı? (deleted_by != gönderen veya deleted_by IS NULL)
    const senderVisibleCheck = await query(
      `SELECT COUNT(*)::INTEGER as visible_count
       FROM ${schema}.messages
       WHERE conversation_id = $1
         AND (sender_id = $2::UUID OR receiver_id = $2::UUID)
         AND (deleted_by IS NULL OR deleted_by::text != $2::text)`,
      [conversationId, senderId]
    );
    
    const receiverVisible = receiverVisibleCheck.rows[0]?.visible_count || 0;
    const senderVisible = senderVisibleCheck.rows[0]?.visible_count || 0;
    
    console.log(`🔍 Yeni mesaj kontrolü - Conversation: ${conversationId}, Alıcı görünür mesaj: ${receiverVisible}, Gönderen görünür mesaj: ${senderVisible}`);
    
    // Eğer alıcı için görünür mesaj yoksa (tüm mesajlar deleted_by = alıcı), yeni mesajı alıcı için deleted_by ile işaretle
    // NOT: Gönderen kendi gönderdiği mesajı görmeli, bu yüzden gönderen için deleted_by işaretleme
    // NOT: Eğer görünür mesaj sayısı 0 ise ve conversation'da mesaj varsa, conversation silinmiş demektir
    let deletedBy = null;
    if (receiverVisible === 0) {
      // Alıcı için görünür mesaj yok, ama conversation'da mesaj var mı kontrol et
      const receiverTotalCheck = await query(
        `SELECT COUNT(*)::INTEGER as total_count
         FROM ${schema}.messages
         WHERE conversation_id = $1
           AND (sender_id = $2::UUID OR receiver_id = $2::UUID)`,
        [conversationId, receiverId]
      );
      const receiverTotal = receiverTotalCheck.rows[0]?.total_count || 0;
      if (receiverTotal > 0) {
        deletedBy = receiverId;
        console.log(`⚠️ Alıcı conversation'ı tamamen silmiş (${receiverTotal} mesaj, 0 görünür), yeni mesaj deleted_by ile işaretlenecek: ${receiverId}`);
      }
    }
    // NOT: Gönderen conversation'ı silmiş olsa bile, gönderen kendi gönderdiği mesajı görmeli
    // Bu yüzden gönderen için deleted_by işaretleme yapmıyoruz
    
    if (receiverVisible === 0 && senderVisible === 0) {
      console.log(`ℹ️ Yeni conversation oluşturuluyor (her iki kullanıcı için de görünür mesaj yok), silme kontrolü yapılmadı`);
    }

    // deleted_by null ise NULL, değilse UUID olarak cast et
    const deletedByParam = deletedBy || null;
    
    console.log('🔍 Mesaj ekleme parametreleri:', {
      conversationId,
      senderId,
      receiverId,
      listingId,
      message: message.substring(0, 50) + '...',
      deletedBy: deletedByParam
    });
    
    // deleted_by null ise NULL, değilse UUID olarak cast et
    let result;
    if (deletedByParam) {
      // deleted_by var, UUID olarak cast et
      result = await query(
        `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message, deleted_by)
         VALUES ($1, $2::UUID, $3::UUID, $4::UUID, $5, $6::UUID)
         RETURNING *`,
        [conversationId, senderId, receiverId, listingId, message, deletedByParam]
      );
    } else {
      // deleted_by null, NULL gönder
      result = await query(
        `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message, deleted_by)
         VALUES ($1, $2::UUID, $3::UUID, $4::UUID, $5, NULL)
         RETURNING *`,
        [conversationId, senderId, receiverId, listingId, message]
      );
    }

    console.log('Mesaj kaydedildi:', result.rows[0], 'deleted_by:', deletedBy);
    
    // Gönderen bilgisini al (bildirim için)
    const senderResult = await query(
      `SELECT display_name FROM ${schema}.users WHERE id = $1::UUID`,
      [senderId]
    );
    const senderName = senderResult.rows[0]?.display_name || 'Birisi';
    
    // İlan bilgisini al (bildirim için)
    const listingResult = await query(
      `SELECT title FROM ${schema}.listings WHERE id = $1::UUID`,
      [listingId]
    );
    const listingTitle = listingResult.rows[0]?.title || 'İlan';
    
    // Alıcıya bildirim oluştur (sadece deleted_by ile işaretlenmemişse)
    if (!deletedByParam) {
      try {
        const notification = await createNotification(
          receiverId,
          'new_message',
          'Yeni Mesaj',
          `${senderName} size "${listingTitle}" ilanı hakkında mesaj gönderdi.`,
          'info',
          listingId
        );
        if (notification) {
          console.log('✅ Mesaj bildirimi oluşturuldu:', receiverId, 'notificationId:', notification.id);
        }
      } catch (notificationError) {
        console.error('❌ Mesaj bildirimi oluşturulurken hata:', notificationError);
        // Bildirim hatası mesaj göndermeyi engellemez
      }
    } else {
      console.log('ℹ️ Mesaj deleted_by ile işaretlendi, bildirim oluşturulmadı');
    }
    
    // Socket.io ile alıcıya ve gönderene bildirim gönder
    const io = getIO();
    io.to(`user-${receiverId}`).emit('new-message', {
      conversationId,
      message: result.rows[0],
      listingId,
      senderId
    });
    
    io.to(`user-${senderId}`).emit('new-message', {
      conversationId,
      message: result.rows[0],
      listingId,
      senderId
    });
    
    res.json({ success: true, message: result.rows[0] });
  } catch (error) {
    console.error('Mesaj gönderme hatası:', error);
    console.error('Hata detayları:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code
    });
    res.status(500).json({ 
      error: 'Mesaj gönderilirken hata oluştu',
      details: error.message,
      code: error.code
    });
  }
});

// Sohbetleri getir
router.get('/conversations', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('Sohbetler getiriliyor, userId:', userId);

    // Önce tüm conversation_id'leri al (kullanıcının silmediği mesajları içeren conversation'lar)
    // NOT: Conversation silme işlemi yapıldığında, o conversation'daki TÜM mesajlar (hem geçmiş hem gelecek) deleted_by ile işaretlenir
    // Bu yüzden, eğer bir conversation'da kullanıcının silmediği hiç mesaj yoksa, o conversation gösterilmez
    const conversationsResult = await query(
      `SELECT DISTINCT conversation_id, listing_id
       FROM ${schema}.messages
       WHERE (sender_id = $1::UUID OR receiver_id = $1::UUID)
         AND (deleted_by IS NULL OR deleted_by::text != $1::text)`,
      [String(userId)]
    );
    
    // Conversation silme kontrolü: Eğer bir conversation'daki TÜM mesajlar (hem sender hem receiver olarak) deleted_by ile işaretlenmişse,
    // o conversation'ı listeden çıkar
    const filteredConversations = [];
    for (const conv of conversationsResult.rows) {
      // Bu conversation'da kullanıcının silmediği mesaj var mı kontrol et
      const hasVisibleMessages = await query(
        `SELECT COUNT(*)::INTEGER as count
         FROM ${schema}.messages
         WHERE conversation_id = $1
           AND (sender_id = $2::UUID OR receiver_id = $2::UUID)
           AND (deleted_by IS NULL OR deleted_by::text != $2::text)`,
        [conv.conversation_id, String(userId)]
      );
      
      const visibleCount = hasVisibleMessages.rows[0]?.count || 0;
      
      // Toplam mesaj sayısını da kontrol et (debug için)
      const totalMessagesCheck = await query(
        `SELECT COUNT(*)::INTEGER as total_count,
                COUNT(CASE WHEN deleted_by = $2::UUID THEN 1 END)::INTEGER as deleted_count
         FROM ${schema}.messages
         WHERE conversation_id = $1
           AND (sender_id = $2::UUID OR receiver_id = $2::UUID)`,
        [conv.conversation_id, String(userId)]
      );
      
      const totalCount = totalMessagesCheck.rows[0]?.total_count || 0;
      const deletedCount = totalMessagesCheck.rows[0]?.deleted_count || 0;
      
      console.log(`   Conversation: ${conv.conversation_id}`);
      console.log(`     - Toplam mesaj: ${totalCount}, Silinmiş: ${deletedCount}, Görünür: ${visibleCount}`);
      
      if (visibleCount > 0) {
        filteredConversations.push(conv);
        console.log(`     ✅ Conversation eklendi (${visibleCount} görünür mesaj var)`);
      } else {
        console.log(`     🚫 Conversation filtrelendi (tüm mesajlar silinmiş: ${totalCount} toplam, ${deletedCount} silinmiş)`);
      }
    }

    console.log(`📊 Conversation filtreleme - userId: ${userId}`);
    console.log(`   Bulunan sohbet sayısı (ilk sorgu): ${conversationsResult.rows.length}`);
    console.log(`   Filtrelenmiş sohbet sayısı (görünür mesaj kontrolü sonrası): ${filteredConversations.length}`);
    
    // Filtrelenmiş conversation'ları logla
    if (filteredConversations.length > 0) {
      console.log(`   Filtrelenmiş conversation'lar:`);
      for (const conv of filteredConversations) {
        console.log(`     - ${conv.conversation_id}`);
      }
    }

    if (filteredConversations.length === 0) {
      return res.json([]);
    }

    // Her sohbet için detayları al
    const conversations = await Promise.all(
      filteredConversations.map(async (conv) => {
        // Son mesajı al (kullanıcının silmediği mesajlar)
        const lastMessageResult = await query(
          `SELECT message, created_at, sender_id, receiver_id
           FROM ${schema}.messages
           WHERE conversation_id = $1
             AND (deleted_by IS NULL OR deleted_by::text != $2::text)
           ORDER BY created_at DESC
           LIMIT 1`,
          [conv.conversation_id, String(userId)]
        );

        const lastMessage = lastMessageResult.rows[0];
        if (!lastMessage) return null;

        // Diğer kullanıcı ID'sini bul
        const otherUserId = lastMessage.sender_id === userId 
          ? lastMessage.receiver_id 
          : lastMessage.sender_id;

        // Diğer kullanıcı bilgilerini al
        const userResult = await query(
          `SELECT id, display_name, photo_url FROM ${schema}.users WHERE id = $1`,
          [otherUserId]
        );

        // İlan bilgilerini al
        const listingResult = await query(
          `SELECT title, images, image FROM ${schema}.listings WHERE id = $1`,
          [conv.listing_id]
        );

        // Okunmamış mesaj sayısı (kullanıcının silmediği mesajlar)
        const unreadResult = await query(
          `SELECT COUNT(*)::INTEGER as count
           FROM ${schema}.messages
           WHERE conversation_id = $1 
             AND receiver_id = $2 
             AND read = FALSE
             AND (deleted_by IS NULL OR deleted_by::text != $2::text)`,
          [conv.conversation_id, userId]
        );

        // İlan sahibi bilgisini al
        const listingOwnerResult = await query(
          `SELECT user_id FROM ${schema}.listings WHERE id = $1`,
          [conv.listing_id]
        );
        const listingOwnerId = listingOwnerResult.rows[0]?.user_id || null;

        return {
          conversation_id: conv.conversation_id,
          listing_id: conv.listing_id,
          listing_owner_id: listingOwnerId,
          other_user_id: otherUserId,
          other_user_name: userResult.rows[0]?.display_name || 'Kullanıcı',
          other_user_photo: userResult.rows[0]?.photo_url || null,
          listing_title: listingResult.rows[0]?.title || '',
          listing_images: listingResult.rows[0]?.images || null,
          listing_image: listingResult.rows[0]?.image || null,
          last_message: lastMessage.message,
          last_message_time: lastMessage.created_at,
          unread_count: unreadResult.rows[0]?.count || 0
        };
      })
    );

    // Null değerleri filtrele ve sırala
    const validConversations = conversations.filter(c => c !== null);
    validConversations.sort((a, b) => {
      const timeA = a.last_message_time ? new Date(a.last_message_time).getTime() : 0;
      const timeB = b.last_message_time ? new Date(b.last_message_time).getTime() : 0;
      return timeB - timeA;
    });

    console.log('Döndürülen sohbet sayısı:', validConversations.length);
    res.json(validConversations);
  } catch (error) {
    console.error('Sohbetler getirme hatası:', error);
    console.error('Error stack:', error.stack);
    res.status(500).json({ error: 'Sohbetler getirilirken hata oluştu', details: error.message });
  }
});

// Belirli bir sohbetin mesajlarını getir
router.get('/conversation/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Sohbetin kullanıcıya ait olduğunu kontrol et
    const checkResult = await query(
      `SELECT * FROM ${schema}.messages 
       WHERE conversation_id = $1 
       AND (sender_id = $2 OR receiver_id = $2)
       LIMIT 1`,
      [conversationId, userId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(403).json({ error: 'Bu sohbete erişim yetkiniz yok' });
    }

    // Mesajları getir (kullanıcının silmediği mesajları göster)
    // NOT: Kalıcı silme yapılan mesajlar zaten veritabanından silinir, bu sorgu onları getirmez
    // Soft delete yapılan mesajlar deleted_by ile işaretlenir, bu sorgu onları filtreler
    const userIdStr = String(userId).trim();
    const result = await query(
      `SELECT m.*, 
        u1.display_name as sender_name,
        u1.photo_url as sender_photo,
        u2.display_name as receiver_name,
        u2.photo_url as receiver_photo
      FROM ${schema}.messages m
      LEFT JOIN ${schema}.users u1 ON m.sender_id = u1.id
      LEFT JOIN ${schema}.users u2 ON m.receiver_id = u2.id
      WHERE m.conversation_id = $1
        AND (m.deleted_by IS NULL OR m.deleted_by::text != $2)
      ORDER BY m.created_at ASC`,
      [conversationId, userIdStr]
    );
    
    console.log(`🔍 Backend: Conversation ${conversationId} için ${result.rows.length} mesaj getirildi (userId: ${userIdStr})`);
    
    // Silinen mesajları filtrele (ekstra güvenlik için - UUID karşılaştırması)
    const filteredRows = result.rows.filter(msg => {
      if (!msg.deleted_by) return true; // Silinmemiş mesaj
      const deletedByStr = String(msg.deleted_by).trim();
      const isDeleted = deletedByStr === userIdStr;
      if (isDeleted) {
        console.log(`🚫 Backend: Silinen mesaj filtrelendi: ${msg.id}, deleted_by: "${deletedByStr}", userId: "${userIdStr}"`);
      }
      return !isDeleted;
    });
    
    // Eğer filtreleme sonucu farklıysa logla
    if (filteredRows.length !== result.rows.length) {
      const deletedCount = result.rows.length - filteredRows.length;
      console.warn(`⚠️ Backend: Conversation ${conversationId} için ${deletedCount} silinen mesaj filtrelendi (userId: ${userIdStr})`);
      // Silinen mesajları detaylı logla
      const deletedMessages = result.rows.filter(msg => {
        if (!msg.deleted_by) return false;
        return String(msg.deleted_by).trim() === userIdStr;
      });
      deletedMessages.forEach(msg => {
        console.log(`   - Mesaj ID: ${msg.id}, deleted_by: "${String(msg.deleted_by).trim()}", userId: "${userIdStr}"`);
      });
    }
    
    console.log(`📨 Backend: Conversation ${conversationId} için ${filteredRows.length} mesaj döndürülüyor (userId: ${userIdStr}, toplam: ${result.rows.length}, filtrelenen: ${result.rows.length - filteredRows.length})`);
    
    // Filtrelenmiş sonuçları kullan
    result.rows = filteredRows;

    // Mesajları okundu olarak işaretle
    await query(
      `UPDATE ${schema}.messages 
       SET read = TRUE 
       WHERE conversation_id = $1 AND receiver_id = $2 AND read = FALSE`,
      [conversationId, userId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Mesajlar getirme hatası:', error);
    res.status(500).json({ error: 'Mesajlar getirilirken hata oluştu' });
  }
});

// Mesajları okundu olarak işaretle
router.put('/read/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    const result = await query(
      `UPDATE ${schema}.messages 
       SET read = TRUE 
       WHERE conversation_id = $1 AND receiver_id = $2 AND read = FALSE
       RETURNING id`,
      [conversationId, userId]
    );

    // Eğer mesajlar okundu olarak işaretlendiyse, socket.io ile bildir
    if (result.rows.length > 0) {
      try {
        const io = getIO();
        // Conversation güncellemesi için event gönder
        io.to(`user-${userId}`).emit('messages-read', { conversationId });
        console.log(`✅ Mesajlar okundu işaretlendi: ${conversationId} by ${userId}`);
      } catch (socketError) {
        console.error('Socket.io event gönderme hatası:', socketError);
      }
    }

    res.json({ success: true, updatedCount: result.rows.length });
  } catch (error) {
    console.error('Mesaj okundu işaretleme hatası:', error);
    res.status(500).json({ error: 'Mesaj okundu işaretlenirken hata oluştu' });
  }
});

// İlanı rezerve et
router.post('/reserve', authenticateToken, async (req, res) => {
  try {
    const { listingId, hours, reservedUserId } = req.body;
    const userId = req.user.id;

    if (!listingId || !hours || !reservedUserId) {
      return res.status(400).json({ error: 'İlan ID, saat bilgisi ve rezerve edilecek kullanıcı ID gerekli' });
    }

    if (hours < 1 || hours > 72) {
      return res.status(400).json({ error: 'Rezerve süresi 1-72 saat arasında olmalı' });
    }

    // İlanın sahibi mi kontrol et
    const listingCheck = await query(
      `SELECT user_id, status, reserved_until, reserved_by FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );

    if (listingCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = listingCheck.rows[0];

    if (listing.user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanı sadece sahibi rezerve edebilir' });
    }

    if (listing.status === 'sold') {
      return res.status(400).json({ error: 'Satılmış ilan rezerve edilemez' });
    }

    // Rezerve süresini hesapla
    const reservedUntil = new Date();
    reservedUntil.setHours(reservedUntil.getHours() + parseInt(hours));

    // İlanı rezerve et
    await query(
      `UPDATE ${schema}.listings 
       SET reserved_until = $1, reserved_by = $2, status = 'reserved'
       WHERE id = $3`,
      [reservedUntil, reservedUserId, listingId]
    );

    // İlan bilgilerini al
    const listingInfo = await query(
      `SELECT title FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );
    const listingTitle = listingInfo.rows[0]?.title || 'İlan';

    // Rezerve edilen kullanıcıya MESAJ gönder (bildirim değil)
    if (reservedUserId) {
      try {
        const conversationId = getConversationId(listingId, userId, reservedUserId);
        const messageText = `"${listingTitle}" ilanı size rezerve edildi. ${hours} saat içinde işlem yapabilirsiniz.`;
        
        // Mesajı veritabanına kaydet
        const messageResult = await query(
          `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [conversationId, userId, reservedUserId, listingId, messageText]
        );
        
        console.log('Rezerve mesajı gönderildi:', reservedUserId);
        
        // Socket.io ile mesaj gönder
        const io = getIO();
        io.to(`user-${reservedUserId}`).emit('new-message', {
          conversationId,
          message: messageResult.rows[0],
          listingId,
          senderId: userId
        });
        
        io.to(`user-${userId}`).emit('new-message', {
          conversationId,
          message: messageResult.rows[0],
          listingId,
          senderId: userId
        });
      } catch (messageError) {
        console.error('Rezerve mesajı gönderilirken hata:', messageError);
      }
    }

    // Bu ilanla ilgili diğer tüm kullanıcılara BİLDİRİM gönder (mesaj atmış olanlar)
    // İlan sahibi (userId) ile mesajlaşmış olan TÜM kullanıcıları bul
    // Ama rezerve edilen kullanıcıyı (reservedUserId) hariç tut
    
    // Önce bu ilanla ilgili tüm mesajları kontrol et
    const allMessagesResult = await query(
      `SELECT sender_id, receiver_id 
       FROM ${schema}.messages 
       WHERE listing_id = $1 
       AND (sender_id = $2 OR receiver_id = $2)`,
      [listingId, userId]
    );
    
    console.log('Bu ilanla ilgili toplam mesaj sayısı:', allMessagesResult.rows.length);
    console.log('Mesajlar:', allMessagesResult.rows);
    
    // Diğer kullanıcıları bul (ilan sahibi ve rezerve edilen hariç)
    const otherUserIds = new Set();
    for (const msg of allMessagesResult.rows) {
      const otherUserId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
      if (otherUserId && otherUserId !== userId && otherUserId !== reservedUserId) {
        otherUserIds.add(otherUserId);
      }
    }
    
    console.log('Rezerve bildirimi gönderilecek kullanıcı sayısı:', otherUserIds.size);
    console.log('Rezerve bildirimi gönderilecek kullanıcılar:', Array.from(otherUserIds));
    
    if (otherUserIds.size === 0) {
      console.log('⚠️ Bildirim gönderilecek kullanıcı bulunamadı. Bu ilanla ilgili mesaj atmış kullanıcı yok.');
    }

    // Her kullanıcıya bildirim gönder
    for (const otherUserId of otherUserIds) {
      try {
        console.log(`📬 Bildirim gönderiliyor: userId=${otherUserId}, listingId=${listingId}, listingTitle=${listingTitle}`);
        const notification = await createNotification(
          otherUserId,
          'listing_reserved',
          'İlan Rezerve Edildi',
          `"${listingTitle}" ilanı başka bir kullanıcıya rezerve edildi.`,
          'info',
          listingId
        );
        if (notification) {
          console.log('✅ Diğer kullanıcıya rezerve bildirimi gönderildi:', otherUserId, 'notificationId:', notification.id);
        } else {
          console.error('❌ Bildirim oluşturulamadı (null döndü):', otherUserId);
          // Bildirim oluşturulamadıysa, manuel olarak veritabanına kaydetmeyi dene
          try {
            const manualResult = await query(
              `INSERT INTO ${schema}.notifications (type, title, message, severity, user_id, listing_id)
               VALUES ($1, $2, $3, $4, $5, $6)
               RETURNING *`,
              ['listing_reserved', 'İlan Rezerve Edildi', `"${listingTitle}" ilanı başka bir kullanıcıya rezerve edildi.`, 'info', otherUserId, listingId]
            );
            if (manualResult.rows && manualResult.rows.length > 0) {
              const io = getIO();
              io.to(`user-${otherUserId}`).emit('new-notification', manualResult.rows[0]);
              console.log('✅ Manuel bildirim gönderildi:', otherUserId);
            }
          } catch (manualError) {
            console.error('❌ Manuel bildirim gönderme hatası:', manualError);
          }
        }
      } catch (notifError) {
        console.error('❌ Diğer kullanıcıya bildirim gönderilirken hata:', otherUserId, notifError);
        console.error('Hata detayları:', notifError.message, notifError.stack);
      }
        }
        
        // Listing güncellemesi için event gönder (reserved_until ve reserved_by bilgileri ile)
    const io = getIO();
    const listingUpdateData = { 
      listingId, 
      status: 'reserved',
      reserved_until: reservedUntil.toISOString(),
      reserved_by: reservedUserId
    };
    if (reservedUserId) {
        io.to(`user-${reservedUserId}`).emit('listing-updated', listingUpdateData);
    }
        io.to(`user-${userId}`).emit('listing-updated', listingUpdateData);
    // Tüm kullanıcılara da gönder (ilan kartlarını güncellemek için)
    io.emit('listing-updated', listingUpdateData);

    res.json({ success: true, reservedUntil });
  } catch (error) {
    console.error('Rezerve etme hatası:', error);
    res.status(500).json({ error: 'Rezerve edilirken hata oluştu', details: error.message });
  }
});

// İlanı satıldı olarak işaretle
router.post('/mark-sold', authenticateToken, async (req, res) => {
  try {
    const { listingId } = req.body;
    const userId = req.user.id;

    if (!listingId) {
      return res.status(400).json({ error: 'İlan ID gerekli' });
    }

    // İlanın sahibi mi kontrol et ve rezerve eden kullanıcıyı al
    const listingCheck = await query(
      `SELECT user_id, status, reserved_by FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );

    if (listingCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = listingCheck.rows[0];
    const reservedByUserId = listing.reserved_by; // Rezerve eden kullanıcı (satın alan)

    if (listing.user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanı sadece sahibi satıldı olarak işaretleyebilir' });
    }

    // İlan bilgilerini al
    const listingInfo = await query(
      `SELECT title FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );
    const listingTitle = listingInfo.rows[0]?.title || 'İlan';

    // İlanı satıldı olarak işaretle ve yayından kaldır
    await query(
      `UPDATE ${schema}.listings 
       SET status = 'sold', reserved_until = NULL, reserved_by = NULL
       WHERE id = $1`,
      [listingId]
    );

    // Rezerve eden (satın alan) kullanıcıya MESAJ gönder (bildirim değil)
    if (reservedByUserId) {
      try {
        const conversationId = getConversationId(listingId, userId, reservedByUserId);
        const messageText = `"${listingTitle}" ilanı satıldı. İşlem tamamlandı.`;
        
        // Mesajı veritabanına kaydet
        const messageResult = await query(
          `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [conversationId, userId, reservedByUserId, listingId, messageText]
        );
        
        console.log('Satıldı mesajı gönderildi:', reservedByUserId);
        
        // Socket.io ile mesaj gönder
        const io = getIO();
        io.to(`user-${reservedByUserId}`).emit('new-message', {
          conversationId,
          message: messageResult.rows[0],
          listingId,
          senderId: userId
        });
        
        io.to(`user-${userId}`).emit('new-message', {
          conversationId,
          message: messageResult.rows[0],
          listingId,
          senderId: userId
        });
      } catch (messageError) {
        console.error('Satıldı mesajı gönderilirken hata:', messageError);
      }
    }

    // Bu ilanla ilgili diğer tüm kullanıcılara BİLDİRİM gönder (mesaj atmış olanlar)
    const allMessagesResult = await query(
      `SELECT sender_id, receiver_id 
       FROM ${schema}.messages 
       WHERE listing_id = $1 
       AND (sender_id = $2 OR receiver_id = $2)`,
      [listingId, userId]
    );
    
    // Diğer kullanıcıları bul (ilan sahibi ve satın alan hariç)
    const otherUserIds = new Set();
    for (const msg of allMessagesResult.rows) {
      const otherUserId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
      if (otherUserId && otherUserId !== userId && otherUserId !== reservedByUserId) {
        otherUserIds.add(otherUserId);
      }
    }
    
    console.log('Satıldı bildirimi gönderilecek kullanıcı sayısı:', otherUserIds.size);
    console.log('Satıldı bildirimi gönderilecek kullanıcılar:', Array.from(otherUserIds));

    for (const otherUserId of otherUserIds) {
      try {
        const notification = await createNotification(
          otherUserId,
          'listing_sold',
          'İlan Satıldı',
          `"${listingTitle}" ilanı satıldı ve yayından kaldırıldı.`,
          'warning',
          listingId
        );
        if (notification) {
          console.log('✅ Diğer kullanıcıya satıldı bildirimi gönderildi:', otherUserId);
        } else {
          console.error('❌ Bildirim oluşturulamadı (null döndü):', otherUserId);
        }
      } catch (notifError) {
        console.error('❌ Diğer kullanıcıya bildirim gönderilirken hata:', otherUserId, notifError);
      }
    }
    
    // Listing güncellemesi için event gönder
    const io = getIO();
    io.emit('listing-updated', { 
      listingId, 
      status: 'sold',
      reserved_until: null,
      reserved_by: null
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Satıldı işaretleme hatası:', error);
    res.status(500).json({ error: 'Satıldı işaretlenirken hata oluştu', details: error.message });
  }
});

// Rezerve iptal et
router.post('/cancel-reserve', authenticateToken, async (req, res) => {
  try {
    const { listingId } = req.body;
    const userId = req.user.id;

    if (!listingId) {
      return res.status(400).json({ error: 'İlan ID gerekli' });
    }

    // İlanın sahibi mi kontrol et
    const listingCheck = await query(
      `SELECT user_id, status, reserved_until, reserved_by FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );

    if (listingCheck.rows.length === 0) {
      return res.status(404).json({ error: 'İlan bulunamadı' });
    }

    const listing = listingCheck.rows[0];

    if (listing.user_id !== userId) {
      return res.status(403).json({ error: 'Bu ilanı sadece sahibi rezerve iptal edebilir' });
    }

    if (listing.status !== 'reserved') {
      return res.status(400).json({ error: 'İlan rezerve edilmemiş' });
    }

    // Rezerve edilen kullanıcıyı al
    const reservedUserId = listing.reserved_by;

    // İlan bilgilerini al
    const listingInfo = await query(
      `SELECT title FROM ${schema}.listings WHERE id = $1`,
      [listingId]
    );
    const listingTitle = listingInfo.rows[0]?.title || 'İlan';

    // Rezerve iptal et
    await query(
      `UPDATE ${schema}.listings 
       SET reserved_until = NULL, reserved_by = NULL, status = 'active'
       WHERE id = $1`,
      [listingId]
    );

    // Rezerve edilen kullanıcıya MESAJ gönder (bildirim değil)
    if (reservedUserId) {
      try {
        const conversationId = getConversationId(listingId, userId, reservedUserId);
        const messageText = `"${listingTitle}" ilanı için rezerve iptal edildi.`;
        
        // Mesajı veritabanına kaydet
      const messageResult = await query(
        `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
          [conversationId, userId, reservedUserId, listingId, messageText]
        );
        
        console.log('Rezerve iptal mesajı gönderildi:', reservedUserId);
      
        // Socket.io ile mesaj gönder
      const io = getIO();
      io.to(`user-${reservedUserId}`).emit('new-message', {
          conversationId,
          message: messageResult.rows[0],
          listingId,
          senderId: userId
        });
        
        io.to(`user-${userId}`).emit('new-message', {
          conversationId,
        message: messageResult.rows[0],
        listingId,
        senderId: userId
      });
      
        // Listing güncellemesi için event gönder (tüm kullanıcılara)
        io.emit('listing-updated', { 
          listingId, 
          status: 'active',
          reserved_until: null,
          reserved_by: null
        });
      } catch (messageError) {
        console.error('Rezerve iptal mesajı gönderilirken hata:', messageError);
      }
    }

    // Bu ilanla ilgili diğer tüm kullanıcılara BİLDİRİM gönder (mesaj atmış olanlar)
    const allMessagesResult = await query(
      `SELECT sender_id, receiver_id 
       FROM ${schema}.messages 
       WHERE listing_id = $1 
       AND (sender_id = $2 OR receiver_id = $2)`,
      [listingId, userId]
    );
    
    // Diğer kullanıcıları bul (ilan sahibi ve rezerve edilen hariç)
    const otherUserIds = new Set();
    for (const msg of allMessagesResult.rows) {
      const otherUserId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id;
      if (otherUserId && otherUserId !== userId && otherUserId !== reservedUserId) {
        otherUserIds.add(otherUserId);
      }
    }
    
    console.log('Rezerve iptal bildirimi gönderilecek kullanıcı sayısı:', otherUserIds.size);
    console.log('Rezerve iptal bildirimi gönderilecek kullanıcılar:', Array.from(otherUserIds));

    for (const otherUserId of otherUserIds) {
      try {
        const notification = await createNotification(
          otherUserId,
          'reserve_cancelled',
          'Rezerve İptal Edildi',
          `"${listingTitle}" ilanı için rezerve iptal edildi.`,
          'info',
          listingId
        );
        if (notification) {
          console.log('✅ Diğer kullanıcıya rezerve iptal bildirimi gönderildi:', otherUserId);
        } else {
          console.error('❌ Bildirim oluşturulamadı (null döndü):', otherUserId);
        }
      } catch (notifError) {
        console.error('❌ Diğer kullanıcıya bildirim gönderilirken hata:', otherUserId, notifError);
      }
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Rezerve iptal hatası:', error);
    res.status(500).json({ error: 'Rezerve iptal edilirken hata oluştu', details: error.message });
  }
});

// Conversation sil (soft delete - conversation'daki tüm mesajları kullanıcının görünümünden kaldır)
router.delete('/conversation/:conversationId', authenticateToken, async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Conversation'ın kullanıcıya ait olduğunu kontrol et
    const checkResult = await query(
      `SELECT * FROM ${schema}.messages 
       WHERE conversation_id = $1 
       AND (sender_id = $2 OR receiver_id = $2)
       LIMIT 1`,
      [conversationId, userId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(403).json({ error: 'Bu konuşmaya erişim yetkiniz yok' });
    }

    // Conversation'daki tüm mesajları kullanıcının görünümünden kaldır (soft delete)
    // NOT: Hem kullanıcının gönderdiği hem aldığı TÜM mesajları sil
    // Bu sayede, gelecekte gelen yeni mesajlar da otomatik olarak silinmiş olur (çünkü conversation'da hiç görünür mesaj kalmayacak)
    
    // Önce mevcut durumu kontrol et
    const beforeCheck = await query(
      `SELECT COUNT(*)::INTEGER as total_count,
              COUNT(CASE WHEN deleted_by = $1::UUID THEN 1 END)::INTEGER as already_deleted_count,
              COUNT(CASE WHEN deleted_by IS NULL OR deleted_by::text != $1::text THEN 1 END)::INTEGER as visible_count
       FROM ${schema}.messages
       WHERE conversation_id = $2
         AND (sender_id = $1::UUID OR receiver_id = $1::UUID)`,
      [userId, conversationId]
    );
    
    const beforeTotal = beforeCheck.rows[0]?.total_count || 0;
    const beforeAlreadyDeleted = beforeCheck.rows[0]?.already_deleted_count || 0;
    const beforeVisible = beforeCheck.rows[0]?.visible_count || 0;
    
    console.log(`🔍 Conversation silme öncesi - userId: ${userId}, conversationId: ${conversationId}`);
    console.log(`   Toplam mesaj: ${beforeTotal}, Zaten silinmiş: ${beforeAlreadyDeleted}, Görünür: ${beforeVisible}`);
    
    // Eğer conversation'da başka bir kullanıcı tarafından silinmiş mesajlar varsa, onları hard delete yap
    // Çünkü her iki kullanıcı da conversation'ı silmek istiyor
    const otherUserDeletedCheck = await query(
      `SELECT COUNT(*)::INTEGER as count
       FROM ${schema}.messages
       WHERE conversation_id = $2
         AND (sender_id = $1::UUID OR receiver_id = $1::UUID)
         AND deleted_by IS NOT NULL
         AND deleted_by::text != $1::text`,
      [userId, conversationId]
    );
    
    const otherUserDeletedCount = otherUserDeletedCheck.rows[0]?.count || 0;
    console.log(`🔍 Başka kullanıcı tarafından silinmiş mesaj sayısı: ${otherUserDeletedCount}`);
    
    let hardDeletedCount = 0;
    if (otherUserDeletedCount > 0) {
      // Başka kullanıcı tarafından silinmiş mesajları hard delete yap
      const hardDeleteResult = await query(
        `DELETE FROM ${schema}.messages
         WHERE conversation_id = $2
           AND (sender_id = $1::UUID OR receiver_id = $1::UUID)
           AND deleted_by IS NOT NULL
           AND deleted_by::text != $1::text`,
        [userId, conversationId]
      );
      hardDeletedCount = hardDeleteResult.rowCount || 0;
      console.log(`🗑️ ${hardDeletedCount} mesaj hard delete yapıldı (her iki kullanıcı da conversation'ı sildi)`);
    }
    
    // Kalan mesajları soft delete yap
    const updateResult = await query(
      `UPDATE ${schema}.messages 
       SET deleted_by = $1::UUID
       WHERE conversation_id = $2 
         AND (sender_id = $1::UUID OR receiver_id = $1::UUID)
         AND (deleted_by IS NULL OR deleted_by::text != $1::text)`,
        [userId, conversationId]
    );

    const softDeletedCount = updateResult.rowCount || 0;
    console.log(`✅ Conversation silindi (soft delete): ${conversationId} by ${userId}, ${softDeletedCount} mesaj işaretlendi, ${hardDeletedCount} mesaj hard delete yapıldı`);
    
    // Doğrulama: Conversation'da kullanıcının silmediği mesaj kaldı mı kontrol et
    const verifyResult = await query(
      `SELECT COUNT(*)::INTEGER as count
       FROM ${schema}.messages
       WHERE conversation_id = $1
         AND (sender_id = $2::UUID OR receiver_id = $2::UUID)
         AND (deleted_by IS NULL OR deleted_by::text != $2::text)`,
      [conversationId, userId]
    );
    
    const afterVisible = verifyResult.rows[0]?.count || 0;
    
    // Detaylı doğrulama
    const detailedCheck = await query(
      `SELECT COUNT(*)::INTEGER as total_count,
              COUNT(CASE WHEN deleted_by = $1::UUID THEN 1 END)::INTEGER as deleted_count,
              COUNT(CASE WHEN deleted_by IS NULL OR deleted_by::text != $1::text THEN 1 END)::INTEGER as visible_count
       FROM ${schema}.messages
       WHERE conversation_id = $2
         AND (sender_id = $1::UUID OR receiver_id = $1::UUID)`,
      [userId, conversationId]
    );
    
    const afterTotal = detailedCheck.rows[0]?.total_count || 0;
    const afterDeleted = detailedCheck.rows[0]?.deleted_count || 0;
    const afterVisibleDetailed = detailedCheck.rows[0]?.visible_count || 0;
    
    console.log(`🔍 Conversation silme sonrası - userId: ${userId}`);
    console.log(`   Toplam mesaj: ${afterTotal}, Silinmiş: ${afterDeleted}, Görünür: ${afterVisibleDetailed}`);
    
    if (afterVisible > 0) {
      console.warn(`⚠️ Conversation silme sonrası hala ${afterVisible} görünür mesaj var: ${conversationId}`);
    } else {
      console.log(`✅ Conversation tamamen silindi, görünür mesaj kalmadı: ${conversationId}`);
    }

    res.json({ success: true, message: 'Konuşma silindi' });
  } catch (error) {
    console.error('Conversation silme hatası:', error);
    res.status(500).json({ error: 'Konuşma silinirken hata oluştu', details: error.message });
  }
});

// Mesaj sil
// - Kullanıcı kendi gönderdiği mesajı silerse → kalıcı silme (hard delete)
// - Kullanıcı başkasının gönderdiği mesajı silerse → soft delete (sadece kendi görünümünden)
router.delete('/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.id;
    
    console.log(`🗑️ Mesaj silme isteği alındı: messageId=${messageId}, userId=${userId}`);

    // Mesajı kontrol et
    const messageCheck = await query(
      `SELECT sender_id, receiver_id, conversation_id FROM ${schema}.messages WHERE id = $1::UUID`,
      [messageId]
    );

    if (messageCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Mesaj bulunamadı' });
    }

    const message = messageCheck.rows[0];

    // Mesajı sadece gönderen veya alan silebilir
    if (message.sender_id !== userId && message.receiver_id !== userId) {
      return res.status(403).json({ error: 'Bu mesajı silme yetkiniz yok' });
    }

    const io = getIO();
    let deletedMessage;
    let isPermanent = false; // Hard delete durumunu takip et

    // Kullanıcı kendi gönderdiği mesajı siliyorsa → kalıcı silme
    if (message.sender_id === userId) {
      // Önce mesaj bilgilerini kaydet (silme işleminden önce)
      deletedMessage = {
        conversation_id: message.conversation_id,
        sender_id: message.sender_id,
        receiver_id: message.receiver_id
      };
      
      // Mesajı tamamen sil
      const deleteResult = await query(
        `DELETE FROM ${schema}.messages WHERE id = $1`,
        [messageId]
      );

      // DELETE işlemi başarılı olup olmadığını kontrol et
      if (deleteResult.rowCount > 0) {
        isPermanent = true; // Hard delete yapıldı
        console.log(`✅ Mesaj kalıcı olarak silindi (hard delete): ${messageId} by ${userId}, rowCount: ${deleteResult.rowCount}`);
      } else {
        console.error(`❌ Mesaj silinemedi: ${messageId} by ${userId}, rowCount: ${deleteResult.rowCount}`);
        return res.status(500).json({ error: 'Mesaj silinemedi' });
      }
    } else {
      // Kullanıcı başkasının gönderdiği mesajı siliyorsa → soft delete
      // Önce mesajın mevcut durumunu kontrol et
      const currentMessage = await query(
        `SELECT deleted_by, conversation_id, sender_id, receiver_id FROM ${schema}.messages WHERE id = $1::UUID`,
        [messageId]
      );
      
      if (currentMessage.rows.length === 0) {
        console.log(`❌ Mesaj bulunamadı (zaten silinmiş olabilir): ${messageId}`);
        return res.status(404).json({ error: 'Mesaj bulunamadı' });
      }
      
      const currentDeletedBy = currentMessage.rows[0].deleted_by;
      const currentDeletedByStr = currentDeletedBy ? String(currentDeletedBy).trim() : null;
      const userIdStr = String(userId).trim();
      const isAlreadyDeleted = currentDeletedByStr && currentDeletedByStr === userIdStr;
      
      console.log(`🔍 Mesaj silme kontrolü - messageId: ${messageId}, userId: ${userIdStr}, currentDeletedBy: ${currentDeletedByStr}, isAlreadyDeleted: ${isAlreadyDeleted}`);
      
      if (isAlreadyDeleted) {
        console.log(`⚠️ Mesaj zaten bu kullanıcı tarafından silinmiş: ${messageId} by ${userIdStr}`);
        deletedMessage = {
          conversation_id: currentMessage.rows[0].conversation_id,
          sender_id: currentMessage.rows[0].sender_id,
          receiver_id: currentMessage.rows[0].receiver_id
        };
        // Zaten silinmiş, başarılı say
      } else {
        // Soft delete - deleted_by kolonunu güncelle
        const senderId = currentMessage.rows[0].sender_id;
        const receiverId = currentMessage.rows[0].receiver_id;
        
        console.log(`🔍 Mesaj mevcut durumu - deleted_by: ${currentDeletedByStr} (tip: ${typeof currentDeletedBy}), userId: ${userIdStr} (tip: ${typeof userId}), sender: ${senderId}, receiver: ${receiverId}`);
        
        // Eğer mesaj zaten başka bir kullanıcı tarafından silinmişse (deleted_by != NULL ve deleted_by != userId)
        // ve bu kullanıcı da mesajı silmek istiyorsa, mesajı hard delete yap (tamamen sil)
        // Çünkü her iki kullanıcı da mesajı silmek istiyor, bu durumda mesajın hiçbir yerde görünmemesi gerekiyor
        
        // UUID karşılaştırması - hem string hem UUID formatında kontrol et
        let isDeletedByOtherUser = false;
        if (currentDeletedBy) {
          // UUID karşılaştırması için string'e çevir ve normalize et
          const deletedByNormalized = String(currentDeletedBy).trim().toLowerCase();
          const userIdNormalized = String(userId).trim().toLowerCase();
          isDeletedByOtherUser = deletedByNormalized !== userIdNormalized;
        }
        
        console.log(`🔍 Hard delete kontrolü - currentDeletedBy: ${currentDeletedBy} (${typeof currentDeletedBy}), userId: ${userId} (${typeof userId})`);
        console.log(`   currentDeletedByStr: "${currentDeletedByStr}", userIdStr: "${userIdStr}"`);
        console.log(`   Normalize edilmiş karşılaştırma: "${String(currentDeletedBy).trim().toLowerCase()}" !== "${String(userId).trim().toLowerCase()}" = ${isDeletedByOtherUser}`);
        
        if (isDeletedByOtherUser) {
          // Mesaj zaten başka bir kullanıcı tarafından silinmiş, bu kullanıcı da silmek istiyor
          // Her iki kullanıcı da mesajı silmek istediği için, mesajı tamamen sil (hard delete)
          console.log(`⚠️ Mesaj zaten başka bir kullanıcı tarafından silinmiş (deleted_by: ${currentDeletedByStr}), her iki kullanıcı da silmek istediği için hard delete yapılıyor`);
          
          const deleteResult = await query(
            `DELETE FROM ${schema}.messages WHERE id = $1::UUID`,
            [messageId]
          );
          
          if (deleteResult.rowCount > 0) {
            deletedMessage = {
              conversation_id: currentMessage.rows[0].conversation_id,
              sender_id: senderId,
              receiver_id: receiverId
            };
            isPermanent = true; // Hard delete yapıldı
            console.log(`✅ Mesaj kalıcı olarak silindi (hard delete - her iki kullanıcı da sildi): ${messageId}`);
          } else {
            console.error(`❌ Mesaj silinemedi (hard delete): ${messageId}`);
            return res.status(500).json({ error: 'Mesaj silinemedi' });
          }
        } else {
          // Mesaj henüz silinmemiş veya bu kullanıcı tarafından silinmiş, soft delete yap
          const updateResult = await query(
            `UPDATE ${schema}.messages 
             SET deleted_by = $1::UUID
             WHERE id = $2::UUID
               AND (deleted_by IS NULL OR deleted_by::text != $1::text)
             RETURNING id, conversation_id, sender_id, receiver_id, deleted_by`,
            [userId, messageId]
          );

          if (updateResult.rows.length > 0) {
            deletedMessage = {
              conversation_id: updateResult.rows[0].conversation_id,
              sender_id: updateResult.rows[0].sender_id,
              receiver_id: updateResult.rows[0].receiver_id
            };
            console.log(`✅ Mesaj silindi (soft delete - sadece kullanıcının görünümünden): ${messageId} by ${userId}`);
            console.log(`   Güncellenmiş deleted_by: ${updateResult.rows[0].deleted_by} (tip: ${typeof updateResult.rows[0].deleted_by})`);
            
            // Doğrulama: Güncellenmiş mesajı tekrar kontrol et
            const verifyResult = await query(
              `SELECT deleted_by FROM ${schema}.messages WHERE id = $1::UUID`,
              [messageId]
            );
            if (verifyResult.rows.length > 0) {
              console.log(`   ✅ Doğrulama - deleted_by: ${verifyResult.rows[0].deleted_by}`);
            }
          } else {
            // UPDATE başarısız oldu, nedenini kontrol et
            const checkAfter = await query(
              `SELECT deleted_by, sender_id, receiver_id FROM ${schema}.messages WHERE id = $1::UUID`,
              [messageId]
            );
            if (checkAfter.rows.length > 0) {
              const msg = checkAfter.rows[0];
              console.error(`❌ Mesaj silinemedi (soft delete): ${messageId} by ${userId}`);
              console.error(`   Mevcut deleted_by: ${msg.deleted_by} (tip: ${typeof msg.deleted_by})`);
              console.error(`   Mesaj gönderen: ${msg.sender_id}, alan: ${msg.receiver_id}`);
              console.error(`   updateResult.rows.length: ${updateResult.rows.length}`);
              
              // Eğer deleted_by zaten bu kullanıcıya aitse, başarılı say
              if (msg.deleted_by && String(msg.deleted_by) === String(userId)) {
                console.log(`   ℹ️ Mesaj zaten bu kullanıcı tarafından silinmiş, başarılı sayılıyor`);
                deletedMessage = {
                  conversation_id: currentMessage.rows[0].conversation_id,
                  sender_id: msg.sender_id,
                  receiver_id: msg.receiver_id
                };
              } else {
                return res.status(500).json({ error: 'Mesaj silinemedi' });
              }
            } else {
              return res.status(404).json({ error: 'Mesaj bulunamadı' });
            }
          }
        }
      }
    }

    if (deletedMessage) {
      // Socket.io ile mesaj silme event'i gönder
      try {
        // isPermanent zaten yukarıda set edildi (hard delete durumunda true, soft delete durumunda false)
        // Hem gönderen hem alan kullanıcıya bildir
        io.to(`user-${deletedMessage.sender_id}`).emit('message-deleted', { 
          messageId, 
          conversationId: deletedMessage.conversation_id,
          permanent: isPermanent
        });
        io.to(`user-${deletedMessage.receiver_id}`).emit('message-deleted', { 
          messageId, 
          conversationId: deletedMessage.conversation_id,
          permanent: isPermanent
        });
        console.log(`📡 Mesaj silme event gönderildi: ${messageId}, permanent: ${isPermanent}`);
      } catch (socketError) {
        console.error('Socket.io event gönderme hatası:', socketError);
      }
    } else {
      console.error(`❌ Mesaj silme işlemi başarısız: ${messageId} by ${userId}`);
      return res.status(500).json({ error: 'Mesaj silinemedi' });
    }

    res.json({ 
      success: true, 
      message: message.sender_id === userId ? 'Mesaj kalıcı olarak silindi' : 'Mesaj silindi (sadece sizin için)',
      permanent: message.sender_id === userId
    });
  } catch (error) {
    console.error('Mesaj silme hatası:', error);
    res.status(500).json({ error: 'Mesaj silinirken hata oluştu', details: error.message });
  }
});

export default router;

