import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import api from '../../utils/api';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

export default function MessagesScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [conversations, setConversations] = useState([]);

  useEffect(() => {
    if (user) {
      fetchConversations();
    }
  }, [user]);

  const fetchConversations = async () => {
    try {
      const response = await api.get('/api/conversations');
      setConversations(response.data);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    }
  };

  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={80} color="#9CA3AF" />
          <Text style={styles.emptyTitle}>Mesajlarınız</Text>
          <Text style={styles.emptyText}>Mesajlaşmak için giriş yapın</Text>
          <TouchableOpacity style={styles.loginButton} onPress={() => router.push('/auth/login')}>
            <Text style={styles.loginButtonText}>Giriş Yap</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mesajlar</Text>
      </View>
      {conversations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="chatbubbles-outline" size={80} color="#D1D5DB" />
          <Text style={styles.emptyText}>Henüz mesajınız yok</Text>
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.conversation_id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.conversationItem}
              onPress={() => router.push(`/chat/${item.conversation_id}`)}
            >
              <View style={styles.avatar}>
                <Ionicons name="person" size={24} color="#3B82F6" />
              </View>
              <View style={styles.conversationContent}>
                <View style={styles.conversationHeader}>
                  <Text style={styles.conversationName}>{item.other_user_name}</Text>
                  <Text style={styles.conversationTime}>
                    {formatDistanceToNow(new Date(item.created_at), { addSuffix: true, locale: tr })}
                  </Text>
                </View>
                <Text style={styles.conversationMessage} numberOfLines={1}>{item.message}</Text>
                {item.listing_title && (
                  <Text style={styles.listingTitle} numberOfLines={1}>
                    İlan: {item.listing_title}
                  </Text>
                )}
              </View>
              {!item.read && item.receiver_id === user.id && (
                <View style={styles.unreadBadge} />
              )}
            </TouchableOpacity>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#1F2937' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#1F2937', marginTop: 16 },
  emptyText: { fontSize: 14, color: '#6B7280', marginTop: 8 },
  loginButton: { backgroundColor: '#3B82F6', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8, marginTop: 16 },
  loginButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  conversationItem: { flexDirection: 'row', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  conversationContent: { flex: 1 },
  conversationHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  conversationName: { fontSize: 16, fontWeight: '600', color: '#1F2937' },
  conversationTime: { fontSize: 12, color: '#9CA3AF' },
  conversationMessage: { fontSize: 14, color: '#6B7280', marginBottom: 4 },
  listingTitle: { fontSize: 12, color: '#3B82F6' },
  unreadBadge: { width: 12, height: 12, borderRadius: 6, backgroundColor: '#3B82F6', marginLeft: 8 },
});