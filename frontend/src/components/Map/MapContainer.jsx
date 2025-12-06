import React, { useState, useEffect, useRef } from 'react';
import { MapContainer as LeafletMap, TileLayer, Marker, Popup, Circle, useMap, useMapEvents, Polyline } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin } from 'lucide-react';
import { getCategoryColor, getCategoryEmoji, calculateDistance } from '../../utils/helpers';
import StreetViewModal from './StreetViewModal';

// Leaflet default icon sorununu düzelt
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Marker ikonları
const createMarkerIcon = (category, isSelected = false, isReserved = false) => {
  const color = getCategoryColor(category);
  const emoji = getCategoryEmoji(category);
  const borderColor = isSelected ? '#FFD700' : (isReserved ? '#FF6B6B' : 'white');
  const borderWidth = isSelected ? 4 : (isReserved ? 3 : 3);
  const scale = isSelected ? 1.2 : 1;

  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div style="position: relative; transform: scale(${scale});">
        <div class="marker-pin" style="
          position: relative;
          width: 40px;
          height: 40px;
          background: ${isReserved ? '#FF6B6B' : color};
          border-radius: 50% 50% 50% 0;
          transform: rotate(-45deg);
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
          border: ${borderWidth}px solid ${borderColor};
        ">
          <span style="transform: rotate(45deg); font-size: 18px;">${emoji}</span>
        </div>
        ${isReserved ? `
          <div style="
            position: absolute;
            top: -12px;
            right: -20px;
            background: #dc2626;
            color: white;
            border-radius: 6px;
            padding: 4px 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: bold;
            white-space: nowrap;
            box-shadow: 0 4px 8px rgba(220, 38, 38, 0.4), inset 0 1px 0 rgba(255,255,255,0.2);
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
            transform: rotate(-1deg);
          ">REZERVE</div>
        ` : ''}
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 40],
    popupAnchor: [0, -40],
  });
};

const userLocationIcon = L.divIcon({
  className: 'user-location-marker',
  html: `
    <div style="position: relative;">
      <div style="
        position: absolute;
        top: 0;
        left: 0;
        width: 32px;
        height: 32px;
        background: radial-gradient(circle, #FF4444 0%, #DC2626 100%);
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        box-shadow: 0 4px 16px rgba(220, 38, 38, 0.5), 0 0 0 3px rgba(255, 255, 255, 0.9), 0 0 0 5px rgba(220, 38, 38, 0.3);
        border: 2px solid #FFFFFF;
      ">
        <div style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%) rotate(45deg);
          width: 12px;
          height: 12px;
          background: white;
          border-radius: 50%;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
        "></div>
      </div>
      <div style="
        position: absolute;
        top: 28px;
        left: 16px;
        width: 0;
        height: 0;
        border-left: 4px solid transparent;
        border-right: 4px solid transparent;
        border-top: 8px solid #DC2626;
        filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));
      "></div>
    </div>
  `,
  iconSize: [32, 40],
  iconAnchor: [16, 40],
  popupAnchor: [0, -40],
});

const LocationHandler = ({ position, radiusKm, selectedListing, onRouteRequest }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedListing && selectedListing.position) {
      map.flyTo(selectedListing.position, 16, { duration: 1 });
      // Rota oluştur
      if (position && Array.isArray(position) && position.length === 2 && onRouteRequest) {
        onRouteRequest([position[0], position[1]], selectedListing.position);
      }
      return;
    }

    if (position && Array.isArray(position) && position.length === 2) {
      const zoomLevel = radiusKm <= 2 ? 14 : radiusKm <= 5 ? 13 : radiusKm <= 10 ? 12 : 11;
      map.flyTo(position, zoomLevel, { duration: 1.5 });
    }
  }, [position, map, radiusKm, selectedListing, onRouteRequest]);

  return null;
};

const MapClickHandler = ({ isStreetViewMode, onStreetViewRequest, locationSelectMode, onLocationSelect }) => {
  useMapEvents({
    click: (e) => {
      if (locationSelectMode && onLocationSelect) {
        onLocationSelect(e.latlng);
      } else if (isStreetViewMode && onStreetViewRequest) {
        onStreetViewRequest(e.latlng);
      }
    },
  });
  return null;
};

const MapContainer = ({ 
  listings = [], 
  selectedCategory, 
  selectedListing, 
  setSelectedListing,
  radius = 2,
  userLocation,
  onLocationChange,
  onLocationSelect,
  locationSelectMode = false,
  onLocationSelectModeChange
}) => {
  const [userPosition, setUserPosition] = useState(null);
  const [loading, setLoading] = useState(true);
  const [streetViewMode, setStreetViewMode] = useState(false);
  const [streetViewLocation, setStreetViewLocation] = useState(null);
  const [streetViewMessage, setStreetViewMessage] = useState(null);
  const [geoMessage, setGeoMessage] = useState(null);
  const [route, setRoute] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(null);

  useEffect(() => {
    if (userLocation) {
      setUserPosition([userLocation.lat, userLocation.lng]);
      setLoading(false);
    } else {
      // Kullanıcı konumu yoksa merkez sabit bir şehre bağlanmaz,
      // genel bir Kanada görünümü için sadece zoom-out yapılır.
      setUserPosition(null);
      setLoading(false);
    }
  }, [userLocation]);

  // Rota oluşturma fonksiyonu
  const calculateRoute = async (start, end) => {
    try {
      // Basit polyline - gerçek rota için OpenRouteService veya GraphHopper API kullanılabilir
      const routeCoordinates = [
        [start[0], start[1]],
        [end[0], end[1]]
      ];
      setRoute(routeCoordinates);
    } catch (error) {
      console.error('Rota hesaplanırken hata:', error);
      setRoute([
        [start[0], start[1]],
        [end[0], end[1]]
      ]);
    }
  };

  // selectedListing değiştiğinde rota oluştur
  useEffect(() => {
    if (selectedListing && selectedListing.position && userPosition) {
      calculateRoute(userPosition, selectedListing.position);
    } else {
      setRoute(null);
    }
  }, [selectedListing, userPosition]);

  const filteredListings = React.useMemo(() => {
    let filtered = listings;

    if (selectedCategory) {
      // Debug: İşletme kategorisi için özel kontrol
      if (selectedCategory === 'isletme') {
        console.log('🗺️ Harita: İşletme kategorisi seçildi');
        console.log('🗺️ Harita: Toplam ilan sayısı:', listings.length);
        console.log('🗺️ Harita: İşletme ilanları:', listings.filter(l => l.category === 'isletme' || l.details?.businessData));
        filtered = filtered.filter((listing) => {
          const isBusiness = listing.category === 'isletme' || listing.details?.businessData || listing.business_name;
          console.log('🗺️ Harita: İlan kontrolü:', {
            id: listing.id,
            category: listing.category,
            hasBusinessData: !!listing.details?.businessData,
            business_name: listing.business_name,
            isBusiness
          });
          return isBusiness;
        });
      } else {
        filtered = filtered.filter((listing) => listing.category === selectedCategory);
      }
    }

    if (userPosition && Array.isArray(userPosition) && userPosition.length === 2 && radius) {
      filtered = filtered.filter((listing) => {
        if (!listing.position || !Array.isArray(listing.position) || listing.position.length !== 2) {
          return false;
        }
        const distance = calculateDistance(
          userPosition[0],
          userPosition[1],
          listing.position[0],
          listing.position[1]
        );
        const distanceKm = distance / 1000;
        return distanceKm <= radius;
      });
    }

    return filtered;
  }, [selectedCategory, userPosition, radius, listings]);

  // Aynı konumdaki ilanları grupla ve offset hesapla
  const listingsWithOffset = React.useMemo(() => {
    const positionGroups = new Map();
    const tolerance = 0.0001; // Yaklaşık 10-15 metre tolerans
    
    // İlanları konumlarına göre grupla (toleranslı karşılaştırma)
    filteredListings.forEach((listing, index) => {
      if (!listing.position || !Array.isArray(listing.position) || listing.position.length !== 2) {
        return;
      }
      
      // Mevcut gruplardan birine eklenebilir mi kontrol et
      let addedToGroup = false;
      for (const [posKey, group] of positionGroups.entries()) {
        const [groupLat, groupLng] = posKey.split('_').map(Number);
        const latDiff = Math.abs(listing.position[0] - groupLat);
        const lngDiff = Math.abs(listing.position[1] - groupLng);
        
        // Tolerans içindeyse aynı gruba ekle
        if (latDiff <= tolerance && lngDiff <= tolerance) {
          group.push({ listing, index });
          addedToGroup = true;
          break;
        }
      }
      
      // Hiçbir gruba eklenemediyse yeni grup oluştur
      if (!addedToGroup) {
        const posKey = `${listing.position[0].toFixed(6)}_${listing.position[1].toFixed(6)}`;
        positionGroups.set(posKey, [{ listing, index }]);
      }
    });
    
    // Her grup için offset hesapla
    const result = [];
    positionGroups.forEach((group, posKey) => {
      if (group.length === 1) {
        // Tek ilan varsa offset yok
        result.push({ 
          ...group[0].listing, 
          offset: null,
          originalPosition: group[0].listing.position
        });
      } else {
        // Birden fazla ilan varsa yan yana göster
        console.log(`📍 ${group.length} ilan aynı konumda, offset uygulanıyor:`, posKey);
        const [centerLat, centerLng] = posKey.split('_').map(Number);
        
        // Grup merkezini hesapla (tüm ilanların ortalaması)
        const avgLat = group.reduce((sum, item) => sum + item.listing.position[0], 0) / group.length;
        const avgLng = group.reduce((sum, item) => sum + item.listing.position[1], 0) / group.length;
        
        if (group.length === 2) {
          // 2 ilan için: 1. ilan sabit, 2. ilan 20 metre uzağa
          group.forEach((item, idx) => {
            if (idx === 0) {
              // İlk ilan sabit (offset yok)
              result.push({
                ...item.listing,
                offset: null,
                originalPosition: item.listing.position
              });
            } else {
              // İkinci ilan 30 metre doğuya (sağa) kaydır
              const offset = 0.00027; // Yaklaşık 30 metre
              console.log(`  İlan ${idx + 1}: 30 metre doğuya kaydırılıyor`);
              
              result.push({
                ...item.listing,
                offset: [0, offset], // Sadece longitude (doğu-batı) yönünde
                originalPosition: item.listing.position
              });
            }
          });
        } else {
          // 3+ ilan için spiral pattern
          group.forEach((item, idx) => {
            const angle = (idx * (2 * Math.PI)) / group.length;
            const baseRadius = 0.0004; // 40-45 metre
            const latOffset = baseRadius * Math.cos(angle);
            const lngOffset = baseRadius * Math.sin(angle);
            
            console.log(`  İlan ${idx + 1}: offset [${latOffset.toFixed(6)}, ${lngOffset.toFixed(6)}]`);
            
            result.push({
              ...item.listing,
              offset: [latOffset, lngOffset],
              originalPosition: [avgLat, avgLng]
            });
          });
        }
      }
    });
    
    return result;
  }, [filteredListings]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Harita yükleniyor...</p>
        </div>
      </div>
    );
  }

  const handleStreetViewRequest = (latlng) => {
    if (!streetViewMode || !userPosition) {
      return;
    }

    const distance = calculateDistance(
      userPosition[0],
      userPosition[1],
      latlng.lat,
      latlng.lng
    ) / 1000;

    if (distance <= radius) {
      setStreetViewLocation({ lat: latlng.lat, lng: latlng.lng });
      setStreetViewMessage(null);
    } else {
      setStreetViewMessage(`Seçilen nokta yarıçapın dışında (${distance.toFixed(1)} km)`);
      setTimeout(() => setStreetViewMessage(null), 3500);
    }
  };

  return (
    <div className="w-full h-full relative">
      <LeafletMap
        center={userPosition || [56.1304, -106.3468]}
        zoom={userPosition ? 13 : 4}
        className={`w-full h-full z-0 ${streetViewMode ? 'cursor-crosshair' : ''}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <LocationHandler 
          position={userPosition} 
          radiusKm={radius} 
          selectedListing={selectedListing}
          onRouteRequest={calculateRoute}
        />
        
        {/* Rota çizgisi */}
        {route && route.length > 0 && userPosition && selectedListing?.position && (
          <Polyline
            positions={route}
            pathOptions={{
              color: '#3B82F6',
              weight: 4,
              opacity: 0.7,
              dashArray: '10, 10'
            }}
          />
        )}

        <MapClickHandler
          isStreetViewMode={streetViewMode}
          onStreetViewRequest={handleStreetViewRequest}
          locationSelectMode={locationSelectMode}
          onLocationSelect={(latlng) => {
            setSelectedLocation([latlng.lat, latlng.lng]);
            if (onLocationSelect) {
              onLocationSelect({
                lat: latlng.lat,
                lng: latlng.lng
              });
            }
          }}
        />
        
        {/* Seçilen konum marker'ı */}
        {selectedLocation && locationSelectMode && (
          <Marker 
            position={selectedLocation} 
            icon={L.divIcon({
              className: 'custom-marker',
              html: `
                <div style="position: relative;">
                  <div class="marker-pin" style="
                    position: relative;
                    width: 40px;
                    height: 40px;
                    background: #3B82F6;
                    border-radius: 50% 50% 50% 0;
                    transform: rotate(-45deg);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    box-shadow: 0 4px 12px rgba(59,130,246,0.5);
                    border: 3px solid white;
                  ">
                    <span style="transform: rotate(45deg); font-size: 20px;">📍</span>
                  </div>
                </div>
              `,
              iconSize: [40, 40],
              iconAnchor: [20, 40],
              popupAnchor: [0, -40],
            })}
          >
            <Popup>
              <div className="text-center">
                <p className="font-semibold text-blue-600">Seçilen Konum</p>
                <p className="text-xs text-gray-600 mt-1">
                  {selectedLocation[0].toFixed(6)}, {selectedLocation[1].toFixed(6)}
                </p>
              </div>
            </Popup>
          </Marker>
        )}

        {userPosition && (
          <>
            <Marker position={userPosition} icon={userLocationIcon}>
              <Popup>
                <div className="text-center">
                  <p className="font-semibold">📍 Konumunuz</p>
                </div>
              </Popup>
            </Marker>

            <Circle
              center={userPosition}
              radius={radius * 1000}
              pathOptions={{
                color: '#EF4444',
                fillColor: '#EF4444',
                fillOpacity: 0.1,
                weight: 2,
                dashArray: '10, 5',
              }}
            />
          </>
        )}

        {listingsWithOffset.map((listing) => {
          const isSelected = selectedListing?.id === listing.id;
          // Rezerve durumunu kontrol et
          const isReserved = listing.status === 'reserved' && listing.reserved_until;
          const reservedUntil = isReserved ? new Date(listing.reserved_until) : null;
          const isReservedActive = isReserved && reservedUntil && reservedUntil > new Date();
          
          // Offset'i uygula
          const markerPosition = listing.offset && listing.originalPosition
            ? [listing.originalPosition[0] + listing.offset[0], listing.originalPosition[1] + listing.offset[1]]
            : (listing.originalPosition || listing.position);
          
          return (
            <Marker
              key={listing.id}
              position={markerPosition}
              icon={createMarkerIcon(listing.category, isSelected, isReservedActive)}
              eventHandlers={{
                click: () => setSelectedListing(listing),
              }}
            >
              <Popup>
                <div className="w-32">
                  <div className="w-full h-16 bg-gray-100 rounded-t-lg mb-1 overflow-hidden flex items-center justify-center">
                    <img
                      src={listing.image || `https://placehold.co/200x150/3B82F6/white?text=${listing.title}`}
                      alt={listing.title}
                      className="w-full h-full object-contain"
                      style={{ maxWidth: '100%', maxHeight: '100%' }}
                    />
                  </div>
                  <div className="p-1">
                    <h3 className="font-bold text-gray-900 mb-0.5 text-[10px] line-clamp-1">{listing.title}</h3>
                    <p className="text-[10px] font-bold text-red-600 mb-0.5">
                      ₺{listing.price.toLocaleString()}
                    </p>
                    {isReservedActive && reservedUntil && (
                      <div className="mb-1 p-0.5 bg-orange-50 border border-orange-200 rounded text-[9px]">
                        <p className="font-bold text-orange-800 mb-0.5">⚠️ Rezerve Edildi</p>
                        <p className="text-orange-700 font-semibold">
                          {(() => {
                            const now = new Date();
                            const diff = reservedUntil.getTime() - now.getTime();
                            const hours = Math.floor(diff / (1000 * 60 * 60));
                            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                            if (hours > 0) {
                              return `${hours} saat ${minutes} dakika kaldı`;
                            } else {
                              return `${minutes} dakika kaldı`;
                            }
                          })()}
                        </p>
                      </div>
                    )}
                    <button
                      onClick={() => setSelectedListing(listing)}
                      className="w-full py-0.5 bg-blue-500 text-white rounded text-[9px] font-semibold hover:bg-blue-600 transition-colors"
                    >
                      Detayları Gör
                    </button>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </LeafletMap>

      <div className="absolute top-2 right-2 z-[1000] flex flex-col gap-2 items-end">
        {/* Konum Seçme Butonu - Açık buz mavisi */}
        {locationSelectMode ? (
          <button
            onClick={() => {
              // Konum seçildiyse onayla ve modu kapat
              if (onLocationSelect && selectedLocation) {
                onLocationSelect({
                  lat: selectedLocation[0],
                  lng: selectedLocation[1]
                });
                setSelectedLocation(null);
                if (onLocationSelectModeChange) {
                  onLocationSelectModeChange(false);
                }
              }
            }}
            disabled={!selectedLocation}
            className={`px-4 py-2 rounded-lg shadow-lg text-sm font-semibold transition-all ${
              selectedLocation
                ? 'text-white hover:opacity-90'
                : 'bg-gray-400 text-white cursor-not-allowed'
            }`}
            style={{
              backgroundColor: selectedLocation ? '#87CEEB' : undefined
            }}
            title={selectedLocation ? 'Konumu Onayla' : 'Önce haritada bir konum seçin'}
          >
            {selectedLocation ? 'Konum Seç: AÇIK' : 'Konum Seç'}
          </button>
        ) : (
          <button
            onClick={() => {
              if (onLocationSelectModeChange) {
                onLocationSelectModeChange(true);
              }
            }}
            className={`px-4 py-2 rounded-lg shadow-lg text-sm font-semibold transition-all ${
              locationSelectMode
                ? 'text-white hover:opacity-90'
                : 'bg-white text-gray-700 hover:bg-gray-50'
            }`}
            style={{
              backgroundColor: locationSelectMode ? '#87CEEB' : undefined
            }}
            title="Konum seçme modunu aç"
          >
            Konum Seç
          </button>
        )}
        
        <button
          onClick={() => setStreetViewMode((prev) => !prev)}
          className={`px-4 py-2 rounded-lg shadow-lg text-sm font-semibold transition-all ${
            streetViewMode
              ? 'bg-orange-500 text-white hover:bg-orange-600'
              : 'bg-white text-gray-700 hover:bg-gray-50'
          }`}
        >
          {streetViewMode ? 'Street View: AÇIK' : 'Street View'}
        </button>

        <button
          onClick={() => {
            if (navigator.geolocation) {
              navigator.geolocation.getCurrentPosition(
                (position) => {
                  setGeoMessage(null);
                  const newLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    name: 'Konumum',
                  };
                  setUserPosition([newLocation.lat, newLocation.lng]);
                  if (onLocationChange) {
                    onLocationChange(newLocation);
                  }
                },
                (error) => {
                  console.error('Konum alınamadı:', error);
                  let msg = 'Konum alınamadı. Lütfen tarayıcı ayarlarından konum iznini kontrol edin.';
                  const isSecure =
                    window.location.protocol === 'https:' ||
                    window.location.hostname === 'localhost' ||
                    window.location.hostname === '127.0.0.1';

                  if (!isSecure) {
                    msg =
                      'Tarayıcı, güvenli olmayan bağlantıda (http) konum bilgisini kısıtlayabilir. ' +
                      'Masaüstünde http://localhost:5173 ile açın veya mümkünse https üzerinden kullanın. ' +
                      'Mobilde bu nedenle Konum Bul çalışmayabilir.';
                  } else if (error.code === error.PERMISSION_DENIED) {
                    msg = 'Konum izni reddedildi. Lütfen tarayıcıdan bu site için konum iznine izin verin.';
                  }
                  setGeoMessage(msg);
                },
                {
                  enableHighAccuracy: true,
                  timeout: 10000,
                  maximumAge: 0
                }
              );
            }
          }}
          className="p-2 rounded-lg shadow-lg bg-white text-blue-600 hover:bg-blue-50 border border-blue-200"
          title="Konum Bul"
        >
          <MapPin size={20} className="text-blue-600 fill-blue-600" />
        </button>
      </div>

      {streetViewMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-white border border-orange-200 text-orange-700 px-4 py-2 rounded shadow">
          Haritada yarıçap içindeki bir noktaya tıklayın (Street View).
        </div>
      )}

      {locationSelectMode && !selectedLocation && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1000] bg-white border border-blue-200 text-blue-700 px-4 py-2 rounded shadow">
          Haritada bir noktaya tıklayarak konum seçin.
        </div>
      )}

      {streetViewMessage && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-white border border-red-200 text-red-600 px-4 py-2 rounded shadow">
          {streetViewMessage}
        </div>
      )}

      {geoMessage && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[1000] bg-white border border-yellow-200 text-yellow-800 px-4 py-2 rounded shadow max-w-md text-xs md:text-sm text-center">
          {geoMessage}
        </div>
      )}

      {streetViewLocation && (
        <StreetViewModal
          location={streetViewLocation}
          onClose={() => setStreetViewLocation(null)}
        />
      )}
    </div>
  );
};

export default MapContainer;

