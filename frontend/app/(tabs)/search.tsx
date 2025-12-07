import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker } from 'react-native-maps';

export default function SearchScreen() {
  const [searchText, setSearchText] = useState('');
  const [showMap, setShowMap] = useState(false);
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    city: '',
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Ara & Filtrele</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={20} color="#9CA3AF" />
          <TextInput
            style={styles.searchInput}
            placeholder="İlan ara..."
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#9CA3AF"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Fiyat Aralığı</Text>
          <View style={styles.priceRow}>
            <TextInput
              style={styles.priceInput}
              placeholder="Min"
              value={filters.minPrice}
              onChangeText={(val) => setFilters({ ...filters, minPrice: val })}
              keyboardType="numeric"
              placeholderTextColor="#9CA3AF"
            />
            <Text style={styles.priceSeparator}>-</Text>
            <TextInput
              style={styles.priceInput}
              placeholder="Max"
              value={filters.maxPrice}
              onChangeText={(val) => setFilters({ ...filters, maxPrice: val })}
              keyboardType="numeric"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Konum</Text>
          <TextInput
            style={styles.input}
            placeholder="Şehir giriniz"
            value={filters.city}
            onChangeText={(val) => setFilters({ ...filters, city: val })}
            placeholderTextColor="#9CA3AF"
          />
          <TouchableOpacity
            style={styles.mapButton}
            onPress={() => setShowMap(!showMap)}
          >
            <Ionicons name="map" size={20} color="#3B82F6" />
            <Text style={styles.mapButtonText}>
              {showMap ? 'Haritayı Gizle' : 'Haritada Göster'}
            </Text>
          </TouchableOpacity>
        </View>

        {showMap && (
          <View style={styles.mapContainer}>
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: 39.9334,
                longitude: 32.8597,
                latitudeDelta: 5,
                longitudeDelta: 5,
              }}
            >
              <Marker coordinate={{ latitude: 41.0082, longitude: 28.9784 }} title="İstanbul" />
              <Marker coordinate={{ latitude: 39.9334, longitude: 32.8597 }} title="Ankara" />
              <Marker coordinate={{ latitude: 38.4192, longitude: 27.1287 }} title="İzmir" />
            </MapView>
          </View>
        )}

        <TouchableOpacity style={styles.searchButton}>
          <Text style={styles.searchButtonText}>Ara</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' },
  headerTitle: { fontSize: 24, fontWeight: 'bold', color: '#1F2937' },
  content: { flex: 1, padding: 16 },
  searchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F3F4F6', borderRadius: 12, padding: 12, marginBottom: 24 },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 16 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1F2937', marginBottom: 12 },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priceInput: { flex: 1, borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, padding: 12, fontSize: 16 },
  priceSeparator: { fontSize: 18, color: '#6B7280' },
  input: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 8, padding: 12, fontSize: 16 },
  mapButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginTop: 12, padding: 12, gap: 8 },
  mapButtonText: { color: '#3B82F6', fontSize: 14, fontWeight: '600' },
  mapContainer: { height: 300, borderRadius: 12, overflow: 'hidden', marginBottom: 24 },
  map: { flex: 1 },
  searchButton: { backgroundColor: '#3B82F6', padding: 16, borderRadius: 12, alignItems: 'center' },
  searchButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});