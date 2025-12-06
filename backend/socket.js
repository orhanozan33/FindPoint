import { Server } from 'socket.io';

let ioInstance = null;

export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      credentials: true,
      allowedHeaders: ["*"]
    },
    transports: ['polling', 'websocket'], // polling'i önce dene
    allowEIO3: true,
    pingTimeout: 60000,
    pingInterval: 25000,
    upgradeTimeout: 10000,
    maxHttpBufferSize: 1e8, // 100MB
    connectTimeout: 45000
  });
  
  console.log('🔌 Socket.io sunucusu başlatıldı');
  
  // Socket.io bağlantı yönetimi
  ioInstance.on('connection', (socket) => {
    console.log('🔌 Kullanıcı bağlandı:', socket.id);
    
    // Kullanıcı ID'sini sakla
    socket.on('user-connected', (userId) => {
      socket.userId = userId;
      socket.join(`user_${userId}`);
      console.log(`👤 Kullanıcı ${userId} bağlandı`);
    });

    // User room'a katıl (sipariş bildirimleri için)
    socket.on('join-user-room', (userId) => {
      socket.join(`user_${userId}`);
      console.log(`👤 Kullanıcı ${userId} user room'a katıldı`);
    });
    
    socket.on('disconnect', (reason) => {
      console.log('🔌 Kullanıcı ayrıldı:', socket.id, 'Sebep:', reason);
    });
    
    socket.on('error', (error) => {
      console.error('❌ Socket.io hata:', error);
    });
  });
  
  ioInstance.on('connection_error', (error) => {
    console.error('❌ Socket.io bağlantı hatası:', error);
  });
  
  return ioInstance;
};

export const getIO = () => {
  if (!ioInstance) {
    throw new Error('Socket.io henüz initialize edilmedi');
  }
  return ioInstance;
};




