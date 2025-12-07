import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../contexts/AuthContext';
import { Ionicons } from '@expo/vector-icons';

export default function CreateListingScreen() {
  const { user } = useAuth();
  const router = useRouter();

  // Require login to create listing
  if (!user) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loginRequiredContainer}>
          <Ionicons name="lock-closed-outline" size={80} color="#9CA3AF" />
          <Text style={styles.loginRequiredTitle}>Giriş Gerekli</Text>
          <Text style={styles.loginRequiredSubtitle}>
            İlan oluşturmak için giriş yapmanız gerekiyor
          </Text>
          
          <TouchableOpacity
            style={styles.loginButton}
            onPress={() => router.push('/auth/login')}
          >
            <Text style={styles.loginButtonText}>Giriş Yap</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => router.push('/auth/register')}
          >
            <Text style={styles.registerButtonText}>Hesap Oluştur</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Logged in - show create listing form
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Yeni İlan Oluştur</Text>
          <Text style={styles.headerSubtitle}>İlanınızı oluşturmaya başlayın</Text>
        </View>

        <View style={styles.content}>
          <Text style={styles.comingSoonText}>🚧 İlan oluşturma formu yakında eklenecek!</Text>
          
          <View style={styles.featureList}>
            <Text style={styles.featureTitle}>Gelecek özellikler:</Text>
            <View style={styles.featureItem}>
              <Ionicons name="camera" size={24} color="#3B82F6" />
              <Text style={styles.featureText}>Kamera ile fotoğraf çek</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="images" size={24} color="#3B82F6" />
              <Text style={styles.featureText}>Galeriden resim seç</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="videocam" size={24} color="#3B82F6" />
              <Text style={styles.featureText}>Video ekle</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="location" size={24} color="#3B82F6" />
              <Text style={styles.featureText}>Konum seç</Text>
            </View>
            <View style={styles.featureItem}>
              <Ionicons name="pricetag" size={24} color="#3B82F6" />
              <Text style={styles.featureText}>Fiyat ve detaylar</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loginRequiredContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loginRequiredTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginTop: 24,
    marginBottom: 8,
  },
  loginRequiredSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 32,
  },
  loginButton: {
    width: '100%',
    backgroundColor: '#3B82F6',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  registerButton: {
    width: '100%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  registerButtonText: {
    color: '#3B82F6',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    padding: 24,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  content: {
    padding: 24,
  },
  comingSoonText: {
    fontSize: 18,
    textAlign: 'center',
    color: '#6B7280',
    marginBottom: 32,
  },
  featureList: {
    backgroundColor: '#F9FAFB',
    padding: 20,
    borderRadius: 12,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  featureText: {
    fontSize: 15,
    color: '#4B5563',
  },
});
