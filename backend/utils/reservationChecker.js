import { query, getSchema } from '../database.js';
import { getIO } from '../socket.js';
import { createNotification } from '../routes/notifications.js';

const schema = getSchema();

// Rezerve süresi biten ilanları kontrol et ve aktif hale getir
export const checkExpiredReservations = async () => {
  try {
    console.log('⏰ Rezerve süresi kontrol ediliyor...');
    
    // Rezerve süresi bitmiş ama hala reserved durumunda olan ilanları bul
    const expiredReservations = await query(`
      SELECT 
        l.id,
        l.title,
        l.reserved_by,
        l.user_id as listing_owner_id
      FROM ${schema}.listings l
      WHERE l.status = 'reserved'
        AND l.reserved_until IS NOT NULL
        AND l.reserved_until < NOW()
    `);
    
    console.log(`📋 ${expiredReservations.rows.length} adet süresi dolmuş rezerve bulundu`);
    
    for (const listing of expiredReservations.rows) {
      const listingId = listing.id;
      const listingTitle = listing.title;
      const reservedUserId = listing.reserved_by;
      const listingOwnerId = listing.listing_owner_id;
      
      // İlanı aktif hale getir
      await query(`
        UPDATE ${schema}.listings
        SET status = 'active',
            reserved_until = NULL,
            reserved_by = NULL
        WHERE id = $1
      `, [listingId]);
      
      console.log(`✅ İlan aktif hale getirildi: ${listingId} - ${listingTitle}`);
      
      // Rezerve eden kullanıcıya bildirim gönder (mesaj olarak)
      if (reservedUserId) {
        try {
          // Conversation ID oluştur (listing_id ve kullanıcı ID'lerinden)
          const ids = [listingOwnerId, reservedUserId].sort();
          const conversationId = `${listingId}_${ids[0]}_${ids[1]}`;
          const messageText = `"${listingTitle}" ilanı için rezerve süresi doldu. İlan tekrar aktif duruma geçti.`;
          
          // Mesajı veritabanına kaydet
          const messageResult = await query(
            `INSERT INTO ${schema}.messages (conversation_id, sender_id, receiver_id, listing_id, message)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING *`,
            [conversationId, listingOwnerId, reservedUserId, listingId, messageText]
          );
          
          // Socket.io ile mesaj gönder
          const io = getIO();
          io.to(`user-${reservedUserId}`).emit('new-message', {
            conversationId,
            message: messageResult.rows[0],
            listingId,
            senderId: listingOwnerId
          });
          
          io.to(`user-${listingOwnerId}`).emit('new-message', {
            conversationId,
            message: messageResult.rows[0],
            listingId,
            senderId: listingOwnerId
          });
          
          console.log(`📨 Rezerve eden kullanıcıya mesaj gönderildi: ${reservedUserId}`);
        } catch (messageError) {
          console.error('Rezerve bitiş mesajı gönderilirken hata:', messageError);
        }
      }
      
      // Bu ilanla ilgili diğer tüm kullanıcılara BİLDİRİM gönder (mesaj atmış olanlar)
      const allMessagesResult = await query(
        `SELECT sender_id, receiver_id 
         FROM ${schema}.messages 
         WHERE listing_id = $1 
         AND (sender_id = $2 OR receiver_id = $2)`,
        [listingId, listingOwnerId]
      );
      
      // Diğer kullanıcıları bul (ilan sahibi ve rezerve eden hariç)
      const otherUserIds = new Set();
      for (const msg of allMessagesResult.rows) {
        const otherUserId = msg.sender_id === listingOwnerId ? msg.receiver_id : msg.sender_id;
        if (otherUserId && otherUserId !== listingOwnerId && otherUserId !== reservedUserId) {
          otherUserIds.add(otherUserId);
        }
      }
      
      console.log(`📬 ${otherUserIds.size} kullanıcıya bildirim gönderilecek`);
      
      // Her kullanıcıya bildirim gönder
      for (const otherUserId of otherUserIds) {
        try {
          const notification = await createNotification(
            otherUserId,
            'reservation_expired',
            'Rezerve Süresi Doldu',
            `"${listingTitle}" ilanı için rezerve süresi doldu. İlan tekrar aktif ve teklif verebilirsiniz.`,
            'info',
            listingId
          );
          if (notification) {
            console.log(`✅ Bildirim gönderildi: ${otherUserId}`);
          }
        } catch (notifError) {
          console.error(`❌ Bildirim gönderilirken hata (${otherUserId}):`, notifError);
        }
      }
      
      // İlan sahibine de bildirim gönder
      if (listingOwnerId) {
        try {
          const notification = await createNotification(
            listingOwnerId,
            'reservation_expired',
            'Rezerve Süresi Doldu',
            `"${listingTitle}" ilanınız için rezerve süresi doldu. İlan tekrar aktif duruma geçti.`,
            'info',
            listingId
          );
          if (notification) {
            console.log(`✅ İlan sahibine bildirim gönderildi: ${listingOwnerId}`);
          }
        } catch (notifError) {
          console.error(`❌ İlan sahibine bildirim gönderilirken hata:`, notifError);
        }
      }
      
      // Socket.io ile listing güncellemesi gönder
      try {
        const io = getIO();
        io.emit('listing-updated', { listingId, status: 'active' });
        console.log(`📡 Listing güncelleme event gönderildi: ${listingId}`);
      } catch (socketError) {
        console.error('Socket.io event gönderme hatası:', socketError);
      }
    }
    
    return expiredReservations.rows.length;
  } catch (error) {
    console.error('❌ Rezerve süresi kontrol hatası:', error);
    return 0;
  }
};

