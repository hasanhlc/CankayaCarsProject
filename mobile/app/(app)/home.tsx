import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  FlatList,
  Alert,
  Dimensions,
  Platform,
} from 'react-native';
import MapView, { Marker, Region, PROVIDER_DEFAULT, Polyline } from 'react-native-maps';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { useWS } from '../../contexts/WSContext';
import { translations } from '../../constants/i18n';
import { Colors, FontSize, Spacing, BorderRadius, Shadows } from '../../constants/theme';
import Button from '../../components/Button';
import RideRequestCard from '../../components/RideRequestCard';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface LocationCoords {
  latitude: number;
  longitude: number;
}

export default function HomeScreen() {
  const { user, language, refreshUser } = useAuth();
  const {
    pendingRides,
    myRides,
    activeRide,
    sendLocationUpdate,
    sendToggleOnline,
    sendRideRequest,
    sendAcceptRide,
    sendRejectRide,
    sendCancelRide,
    sendCompleteRide,
    sendPickupPassenger,
    sendConfirmPickup,
  } = useWS();
  const router = useRouter();
  const t = translations[language];
  const mapRef = useRef<MapView>(null);

  // State
  const [location, setLocation] = useState<LocationCoords | null>(null);
  const [destination, setDestination] = useState<LocationCoords | null>(null);
  const [isOnline, setIsOnline] = useState(user?.is_driver_online || false);
  const [loadingAction, setLoadingAction] = useState(false);
  const [showRides, setShowRides] = useState(false);

  const isDriver = user?.role === 'driver';

  // Konum izni ve takibi
  useEffect(() => {
    (async () => {
      try {
        // Driver ve User üst üste binmesin diye farklı konumlar verelim
        const coords = isDriver ? {
          latitude: 39.9015,
          longitude: 32.8605,
        } : {
          latitude: 39.9045,
          longitude: 32.8595,
        };
        
        setLocation(coords);

        // WS üzerinden konum gönder
        sendLocationUpdate(coords.latitude, coords.longitude);
      } catch (err) {
        console.warn('Konum güncellenemedi', err);
      }
    })();
  }, [isDriver, sendLocationUpdate]);


  // Harita tıklama — hedef belirle (sadece yolcu)
  const handleMapPress = (e: any) => {
    if (isDriver) return;
    if (activeRide) return;
    const coord = e.nativeEvent.coordinate;
    setDestination({
      latitude: coord.latitude,
      longitude: coord.longitude,
    });
  };

  // Online/Offline değiştir (sürücü)
  const handleToggleOnline = async () => {
    const newState = !isOnline;
    setLoadingAction(true);
    try {
      sendToggleOnline(newState);
      setIsOnline(newState);
      await refreshUser();
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Çankaya Üniversitesi koordinatları
  const CANKAYA_UNIVERSITY = {
    latitude: 39.8196102719218,
    longitude: 32.56482027065352,
  };

  // Sürüş talebi gönder (yolcu)
  const handleRequestRide = async () => {
    if (!location || !destination) return;
    setLoadingAction(true);
    try {
      sendRideRequest(
        location.latitude,
        location.longitude,
        destination.latitude,
        destination.longitude
      );
      setDestination(null);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Çankaya Üniversitesi'ne direkt git (yolcu)
  const handleGoToCankaya = async () => {
    if (!location) return;
    setLoadingAction(true);
    try {
      sendRideRequest(
        location.latitude,
        location.longitude,
        CANKAYA_UNIVERSITY.latitude,
        CANKAYA_UNIVERSITY.longitude
      );
      setDestination(null);
      // Haritayı Çankaya Üniversitesi'ne odakla
      mapRef.current?.animateToRegion({
        latitude: CANKAYA_UNIVERSITY.latitude,
        longitude: CANKAYA_UNIVERSITY.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }, 800);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Sürüş kabul et (sürücü)
  const handleAcceptRide = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendAcceptRide(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Sürüş reddet (sürücü)
  const handleRejectRide = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendRejectRide(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Sürüş iptal et (yolcu)
  const handleCancelRide = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendCancelRide(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Yolcuyu aldım (sürücü)
  const handlePickupPassenger = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendPickupPassenger(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Yolculuk başlangıcını onayla (yolcu)
  const handleConfirmPickup = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendConfirmPickup(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Sürüş tamamla (sürücü)
  const handleCompleteRide = async (rideId: number) => {
    setLoadingAction(true);
    try {
      sendCompleteRide(rideId);
    } catch (err: any) {
      Alert.alert(t.error, err.message);
    } finally {
      setLoadingAction(false);
    }
  };

  // Haritayı verilen koordinata odakla (sürücü navigasyonu)
  const handleNavigatePickup = (lat: number, lng: number) => {
    mapRef.current?.animateToRegion({
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005,
    }, 600);
  };

  const handleNavigateDropoff = (lat: number, lng: number) => {
    mapRef.current?.animateToRegion({
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.005,
      longitudeDelta: 0.005,
    }, 600);
  };

  const defaultRegion: Region = {
    latitude: location?.latitude || 39.9045,
    longitude: location?.longitude || 32.8595,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  };

  return (
    <View style={styles.container}>
      {/* Harita */}
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={defaultRegion}
        region={location ? { ...defaultRegion, latitude: location.latitude, longitude: location.longitude } : defaultRegion}
        showsUserLocation
        showsMyLocationButton={false}
        onPress={handleMapPress}
      >
        {/* Hedef marker */}
        {destination && (
          <Marker
            coordinate={destination}
            title={t.destination}
            pinColor={Colors.danger}
          />
        )}

        {/* Aktif sürüş pickup/dropoff marker ve rota çizgisi */}
        {activeRide && (
          <>
            <Marker
              coordinate={{
                latitude: activeRide.pickup_lat,
                longitude: activeRide.pickup_lng,
              }}
              title={t.pickup}
              pinColor={Colors.success}
            />
            <Marker
              coordinate={{
                latitude: activeRide.dropoff_lat,
                longitude: activeRide.dropoff_lng,
              }}
              title={t.dropoff}
              pinColor={Colors.danger}
            />
            {/* Pickup → Dropoff rota çizgisi */}
            <Polyline
              coordinates={[
                { latitude: activeRide.pickup_lat, longitude: activeRide.pickup_lng },
                { latitude: activeRide.dropoff_lat, longitude: activeRide.dropoff_lng },
              ]}
              strokeColor={Colors.primary}
              strokeWidth={4}
              lineDashPattern={[8, 4]}
            />
          </>
        )}
      </MapView>

      {/* Üst bar */}
      <SafeAreaView style={styles.topBar}>
        <View style={styles.topBarContent}>
          <View style={styles.topBarLeft}>
            <View style={styles.roleBadge}>
              <Text style={styles.roleBadgeText}>
                {isDriver ? '🚗' : '🧑‍💼'} {isDriver ? t.driver : t.rider}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => router.push('/(app)/profile')}
          >
            <Text style={styles.profileButtonText}>
              {user?.name?.[0]?.toUpperCase() || '?'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Alt Panel */}
      <View style={styles.bottomPanel}>
        {activeRide ? (
          <View style={styles.activeRidePanel}>
            {activeRide.status === 'picked_up' && (
              <View style={styles.pickedUpBanner}>
                <Text style={styles.pickedUpBannerEmoji}>🎉</Text>
                <Text style={styles.pickedUpBannerText}>
                  {isDriver ? t.passengerPickedUpDriver : t.passengerPickedUpRider}
                </Text>
              </View>
            )}

            <RideRequestCard
              ride={activeRide}
              language={language}
              isDriver={isDriver}
              onCancel={handleCancelRide}
              onAccept={handleAcceptRide}
              onReject={handleRejectRide}
              onComplete={handleCompleteRide}
              onPickup={handlePickupPassenger}
              onConfirmPickup={handleConfirmPickup}
              onNavigatePickup={handleNavigatePickup}
              onNavigateDropoff={handleNavigateDropoff}
            />
          </View>
        ) : (
          <>
            {/* Sürücü — Online/Offline toggle */}
            {isDriver ? (
              <View style={styles.driverPanel}>
                <Button
                  title={isOnline ? t.goOffline : t.goOnline}
                  variant={isOnline ? 'danger' : 'primary'}
                  size="lg"
                  onPress={handleToggleOnline}
                  loading={loadingAction}
                  style={styles.fullButton}
                />

                {/* Online ise — durum göstergesi */}
                {isOnline && (
                  <View style={styles.onlineIndicator}>
                    <View style={styles.pulsingDot} />
                    <Text style={styles.onlineText}>{t.online}</Text>
                    <Text style={styles.requestCount}>
                      {pendingRides.length} {t.pendingRequests.toLowerCase()}
                    </Text>
                  </View>
                )}

                {/* Bekleyen talepler */}
                {isOnline && pendingRides.length > 0 && (
                  <FlatList
                    data={pendingRides}
                    keyExtractor={(item) => item.id.toString()}
                    renderItem={({ item }) => (
                      <RideRequestCard
                        ride={item}
                        language={language}
                        isDriver
                        onAccept={handleAcceptRide}
                        onReject={handleRejectRide}
                        onComplete={handleCompleteRide}
                        onPickup={handlePickupPassenger}
                        onNavigatePickup={handleNavigatePickup}
                        onNavigateDropoff={handleNavigateDropoff}
                      />
                    )}
                    style={styles.rideList}
                    showsVerticalScrollIndicator={false}
                  />
                )}

                {isOnline && pendingRides.length === 0 && (
                  <View style={styles.noRequests}>
                    <Text style={styles.noRequestsEmoji}>🕐</Text>
                    <Text style={styles.noRequestsText}>{t.noRequests}</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.riderPanel}>
                {!destination && (
                  <View style={styles.hintContainer}>
                    <Text style={styles.hintEmoji}>📍</Text>
                    <Text style={styles.hintText}>{t.tapToSetDestination}</Text>
                    {/* Çankaya Üniversitesi Hızlı Buton */}
                    <TouchableOpacity
                      style={styles.cankayaButton}
                      onPress={handleGoToCankaya}
                      disabled={loadingAction}
                      activeOpacity={0.85}
                    >
                      <View style={styles.cankayaButtonContent}>
                        <Text style={styles.cankayaButtonIcon}>🎓</Text>
                        <View style={styles.cankayaButtonTextContainer}>
                          <Text style={styles.cankayaButtonTitle}>Çankaya'ya Gitmek İstiyorum</Text>
                          <Text style={styles.cankayaButtonSubtitle}>Çankaya Üniversitesi • Otomatik Hedef</Text>
                        </View>
                        <Text style={styles.cankayaButtonArrow}>→</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                )}

                {destination && (
                  <View>
                    <View style={styles.destinationInfo}>
                      <View style={[styles.dot, { backgroundColor: Colors.danger }]} />
                      <View>
                        <Text style={styles.destinationLabel}>{t.destination}</Text>
                        <Text style={styles.destinationCoord}>
                          {destination.latitude.toFixed(4)}, {destination.longitude.toFixed(4)}
                        </Text>
                      </View>
                    </View>
                    <Button
                      title={t.requestRide}
                      variant="primary"
                      size="lg"
                      onPress={handleRequestRide}
                      loading={loadingAction}
                      style={styles.fullButton}
                    />
                  </View>
                )}
              </View>
            )}

            {/* Geçmiş sürüşleri göster butonu */}
            <TouchableOpacity
              style={styles.historyToggle}
              onPress={() => setShowRides(!showRides)}
            >
              <Text style={styles.historyToggleText}>
                {showRides ? '▼' : '▲'} {t.myRides} ({myRides.length})
              </Text>
            </TouchableOpacity>

            {showRides && myRides.length > 0 && (
              <FlatList
                data={myRides.filter((r) => r.status !== 'pending' || !isDriver)}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <RideRequestCard
                    ride={item}
                    language={language}
                    isDriver={isDriver}
                    onComplete={handleCompleteRide}
                    onPickup={handlePickupPassenger}
                    onNavigatePickup={handleNavigatePickup}
                    onNavigateDropoff={handleNavigateDropoff}
                  />
                )}
                style={styles.historyList}
                showsVerticalScrollIndicator={false}
              />
            )}
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },

  // Üst bar
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  topBarContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingTop: Platform.OS === 'android' ? 40 : Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  roleBadge: {
    backgroundColor: Colors.white,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    ...Shadows.md,
  },
  roleBadgeText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.black,
  },
  profileButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.md,
  },
  profileButtonText: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: Colors.black,
  },

  // Alt panel
  bottomPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Platform.OS === 'ios' ? Spacing.xl : Spacing.lg,
    maxHeight: '60%',
    ...Shadows.lg,
  },

  // Aktif sürüş paneli
  activeRidePanel: {
    paddingBottom: Spacing.sm,
  },

  // Sürücü paneli
  driverPanel: {
    marginBottom: Spacing.md,
  },
  fullButton: {
    width: '100%',
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  onlineText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.success,
  },
  requestCount: {
    fontSize: FontSize.sm,
    color: Colors.gray,
    marginLeft: 'auto',
  },
  rideList: {
    maxHeight: 200,
  },
  noRequests: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  noRequestsEmoji: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  noRequestsText: {
    fontSize: FontSize.sm,
    color: Colors.gray,
  },

  // Yolcu paneli
  riderPanel: {
    marginBottom: Spacing.md,
  },
  hintContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.md,
  },
  hintEmoji: {
    fontSize: 28,
    marginBottom: Spacing.sm,
  },
  hintText: {
    fontSize: FontSize.md,
    color: Colors.gray,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  // Çankaya Üniversitesi hızlı buton
  cankayaButton: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    ...Shadows.md,
  },
  cankayaButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  cankayaButtonIcon: {
    fontSize: 28,
  },
  cankayaButtonTextContainer: {
    flex: 1,
  },
  cankayaButtonTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.black,
  },
  cankayaButtonSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.darkGray,
    marginTop: 2,
  },
  cankayaButtonArrow: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  destinationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    backgroundColor: Colors.lightGray,
    borderRadius: BorderRadius.md,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  destinationLabel: {
    fontSize: FontSize.xs,
    color: Colors.gray,
  },
  destinationCoord: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.black,
  },

  // Geçmiş
  historyToggle: {
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.lightGray,
  },
  historyToggleText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.gray,
  },
  historyList: {
    maxHeight: 150,
  },
  pickedUpBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.success + '20', // transparent success
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    gap: Spacing.sm,
  },
  pickedUpBannerEmoji: {
    fontSize: 24,
  },
  pickedUpBannerText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.success,
    fontWeight: '600',
  },
});
