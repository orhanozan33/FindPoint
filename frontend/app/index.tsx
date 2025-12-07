import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

export default function Index() {
  const router = useRouter();
  const { user, loading } = useAuth();
  const [hasNavigated, setHasNavigated] = useState(false);

  useEffect(() => {
    if (!loading && !hasNavigated) {
      console.log('Index: Navigating based on user:', user ? 'logged in' : 'not logged in');
      if (user) {
        setHasNavigated(true);
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 100);
      } else {
        setHasNavigated(true);
        setTimeout(() => {
          router.replace('/auth/login');
        }, 100);
      }
    }
  }, [loading, user, hasNavigated]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color="#3B82F6" />
      <Text style={styles.text}>Yükleniyor...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  text: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
});
