import React from 'react';
import { View, Text, StyleSheet, Linking, Platform } from 'react-native';
import { Colors, BorderRadius, FontSize, Spacing, Shadows } from '../constants/theme';
import { translations, Language } from '../constants/i18n';
import Button from './Button';

interface RideRequestCardProps {
  ride: {
    id: number;
    user_name?: string | null;
    pickup_lat: number;
    pickup_lng: number;
    dropoff_lat: number;
    dropoff_lng: number;
    status: string;
    created_at?: string | null;
  };
  language: Language;
  isDriver?: boolean;
  onAccept?: (id: number) => void;
  onReject?: (id: number) => void;
  onCancel?: (id: number) => void;
  onComplete?: (id: number) => void;
  onPickup?: (id: number) => void;
  onConfirmPickup?: (id: number) => void;
  onNavigatePickup?: (lat: number, lng: number) => void;
  onNavigateDropoff?: (lat: number, lng: number) => void;
}

export default function RideRequestCard({
  ride,
  language,
  isDriver = false,
  onAccept,
  onReject,
  onCancel,
  onComplete,
  onPickup,
  onConfirmPickup,
  onNavigatePickup,
  onNavigateDropoff,
}: RideRequestCardProps) {
  const t = translations[language];

  // Telefon harita uygulamasını aç (iOS → Apple Maps, Android → Google Maps)
  const openMapsNavigation = (lat: number, lng: number, label: string) => {
    const url = Platform.OS === 'ios'
      ? `maps://?daddr=${lat},${lng}&dirflg=d`
      : `google.navigation:q=${lat},${lng}`;
    Linking.canOpenURL(url).then((supported) => {
      if (supported) {
        Linking.openURL(url);
      } else {
        // Fallback: tarayıcıda Google Maps aç
        Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`);
      }
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return Colors.primary;
      case 'accepted': return Colors.primary;
      case 'picked_up': return Colors.success;
      case 'in_progress': return Colors.success;
      case 'rejected': return Colors.danger;
      case 'completed': return Colors.darkGray;
      case 'cancelled': return Colors.gray;
      default: return Colors.gray;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return t.statusPending;
      case 'accepted': return t.statusAccepted;
      case 'picked_up': return t.statusPickedUp || 'Yolcu Alındı';
      case 'in_progress': return t.statusInProgress || 'Yolculuk Başladı';
      case 'rejected': return t.statusRejected;
      case 'completed': return t.statusCompleted;
      case 'cancelled': return t.statusCancelled;
      default: return status;
    }
  };

  return (
    <View style={styles.card}>
      {/* Üst başlık */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {ride.user_name ? ride.user_name[0].toUpperCase() : '?'}
            </Text>
          </View>
          <View>
            <Text style={styles.name}>{ride.user_name || t.rideFrom}</Text>
            <Text style={styles.time}>
              {ride.created_at ? new Date(ride.created_at).toLocaleTimeString() : ''}
            </Text>
          </View>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(ride.status) + '20' }]}>
          <View style={[styles.statusDot, { backgroundColor: getStatusColor(ride.status) }]} />
          <Text style={[styles.statusText, { color: getStatusColor(ride.status) }]}>
            {getStatusText(ride.status)}
          </Text>
        </View>
      </View>

      {/* Konum bilgileri */}
      <View style={styles.locations}>
        <View style={styles.locationRow}>
          <View style={[styles.dot, { backgroundColor: Colors.success }]} />
          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>{t.pickup}</Text>
            <Text style={styles.locationCoord}>
              {ride.pickup_lat.toFixed(4)}, {ride.pickup_lng.toFixed(4)}
            </Text>
          </View>
        </View>
        <View style={styles.connector} />
        <View style={styles.locationRow}>
          <View style={[styles.dot, { backgroundColor: Colors.danger }]} />
          <View style={styles.locationInfo}>
            <Text style={styles.locationLabel}>{t.dropoff}</Text>
            <Text style={styles.locationCoord}>
              {ride.dropoff_lat.toFixed(4)}, {ride.dropoff_lng.toFixed(4)}
            </Text>
          </View>
        </View>
      </View>

      {/* Aksiyonlar */}
      {isDriver && (
        <>
          {ride.status === 'pending' && (
            <View style={styles.actions}>
              <Button
                title={t.reject}
                variant="outline"
                size="sm"
                onPress={() => onReject?.(ride.id)}
                style={{ flex: 1 }}
              />
              <Button
                title={t.accept}
                variant="success"
                size="sm"
                onPress={() => onAccept?.(ride.id)}
                style={{ flex: 1 }}
              />
            </View>
          )}

          {ride.status === 'accepted' && (
            <View style={styles.driverAcceptedActions}>
              <Button
                title={t.navigateToPickup}
                variant="outline"
                size="sm"
                onPress={() => {
                  openMapsNavigation(ride.pickup_lat, ride.pickup_lng, 'Yolcu');
                  onNavigatePickup?.(ride.pickup_lat, ride.pickup_lng);
                }}
                style={{ marginBottom: Spacing.sm }}
              />
              <Button
                title={t.pickupPassenger || 'Yolcuyu Aldım'}
                variant="primary"
                size="sm"
                onPress={() => onPickup?.(ride.id)}
                style={{ width: '100%' }}
              />
            </View>
          )}

          {ride.status === 'picked_up' && (
            <View style={styles.driverAcceptedActions}>
              <Text style={{ textAlign: 'center', marginVertical: Spacing.sm, color: Colors.gray, fontSize: FontSize.sm }}>
                Yolcunun araca bindiğini onaylaması bekleniyor...
              </Text>
            </View>
          )}

          {ride.status === 'in_progress' && (
            <View style={styles.driverAcceptedActions}>
              <Button
                title={t.navigateToDropoff}
                variant="outline"
                size="sm"
                onPress={() => {
                  openMapsNavigation(ride.dropoff_lat, ride.dropoff_lng, 'Hedef');
                  onNavigateDropoff?.(ride.dropoff_lat, ride.dropoff_lng);
                }}
                style={{ marginBottom: Spacing.sm }}
              />
              <Button
                title={t.complete}
                variant="success"
                size="sm"
                onPress={() => onComplete?.(ride.id)}
                style={{ width: '100%' }}
              />
            </View>
          )}
        </>
      )}

      {!isDriver && (
        <>
          {(ride.status === 'pending' || ride.status === 'accepted') && (
            <View style={styles.actions}>
              <Button
                title={t.cancelRide}
                variant="danger"
                size="sm"
                onPress={() => onCancel?.(ride.id)}
                style={{ flex: 1 }}
              />
            </View>
          )}

          {ride.status === 'picked_up' && (
            <View style={styles.actions}>
              <Button
                title={t.confirmPickup || 'Yolculuğu Başlat'}
                variant="success"
                size="sm"
                onPress={() => onConfirmPickup?.(ride.id)}
                style={{ width: '100%' }}
              />
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.black,
  },
  name: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.black,
  },
  time: {
    fontSize: FontSize.xs,
    color: Colors.gray,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    gap: 4,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
  },
  locations: {
    marginBottom: Spacing.md,
    paddingLeft: Spacing.xs,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  connector: {
    width: 2,
    height: 20,
    backgroundColor: Colors.lightGray,
    marginLeft: 4,
  },
  locationInfo: {
    flex: 1,
  },
  locationLabel: {
    fontSize: FontSize.xs,
    color: Colors.gray,
    fontWeight: '500',
  },
  locationCoord: {
    fontSize: FontSize.sm,
    color: Colors.darkGray,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  driverAcceptedActions: {
    gap: Spacing.sm,
  },
  navButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
});
