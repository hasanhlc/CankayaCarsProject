/**
 * WSContext — WebSocket tabanlı gerçek zamanlı durum yönetimi
 *
 * Sağladığı state:
 *   pendingRides  — sürücü için bekleyen talepler
 *   myRides       — kullanıcının geçmiş sürüşleri
 *   activeRide    — yolcu için aktif talep (pending/accepted)
 *   isWsConnected — WS bağlantı durumu
 *
 * Sağladığı aksiyonlar (WS üzerinden):
 *   sendLocationUpdate, sendToggleOnline, sendRideRequest,
 *   sendAcceptRide, sendRejectRide, sendCancelRide, sendCompleteRide
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
} from 'react';
import wsService from '../services/wsService';

// ── Tipler ─────────────────────────────────────────────────────────────────────

export type RideStatus = 'pending' | 'accepted' | 'picked_up' | 'in_progress' | 'rejected' | 'completed' | 'cancelled';

export interface Ride {
  id: number;
  user_id: number;
  driver_id: number | null;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_lat: number;
  dropoff_lng: number;
  status: RideStatus;
  created_at: string | null;
  updated_at: string | null;
  user_name: string | null;
  driver_name: string | null;
}

interface WSContextType {
  isWsConnected: boolean;
  pendingRides: Ride[];
  myRides: Ride[];
  activeRide: Ride | null;
  driverLocation: { latitude: number; longitude: number } | null;

  sendLocationUpdate: (latitude: number, longitude: number) => void;
  sendToggleOnline: (is_online: boolean) => void;
  sendRideRequest: (
    pickup_lat: number,
    pickup_lng: number,
    dropoff_lat: number,
    dropoff_lng: number
  ) => void;
  sendAcceptRide: (rideId: number) => void;
  sendRejectRide: (rideId: number) => void;
  sendCancelRide: (rideId: number) => void;
  sendCompleteRide: (rideId: number) => void;
  sendPickupPassenger: (rideId: number) => void;
  sendConfirmPickup: (rideId: number) => void;
  refreshMyRides: () => void;
}

// ── Context ────────────────────────────────────────────────────────────────────

const WSContext = createContext<WSContextType | undefined>(undefined);

// ── Provider ───────────────────────────────────────────────────────────────────

export function WSProvider({ children }: { children: ReactNode }) {
  const [isWsConnected, setIsWsConnected] = useState(wsService.isConnected);
  const [pendingRides, setPendingRides] = useState<Ride[]>([]);
  const [myRides, setMyRides] = useState<Ride[]>([]);
  const [activeRide, setActiveRide] = useState<Ride | null>(null);
  const [driverLocation, setDriverLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  // Sürüş state güncelleme yardımcıları
  const upsertMyRide = useCallback((ride: Ride) => {
    setMyRides((prev) => {
      const exists = prev.some((r) => r.id === ride.id);
      if (exists) return prev.map((r) => (r.id === ride.id ? ride : r));
      return [ride, ...prev].slice(0, 20);
    });
  }, []);

  const isActive = (r: Ride) =>
    r.status === 'pending' || r.status === 'accepted' || r.status === 'picked_up' || r.status === 'in_progress';

  // ── WS Event'leri ───────────────────────────────────────────────────────────

  useEffect(() => {
    // Bağlantı durumu
    const offConnected = wsService.on('connected', () => {
      setIsWsConnected(true);
      // Bağlanınca geçmiş sürüşleri iste
      wsService.send({ type: 'get_my_rides' });
    });

    // Ping/pong — bağlantı sağlığı
    const offPong = wsService.on('pong', () => {
      setIsWsConnected(true);
    });

    // ── Yolcu: talep oluşturuldu ──────────────────────────────────────────────
    const offRideCreated = wsService.on('ride_created', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      if (isActive(ride)) setActiveRide(ride);
    });

    // ── Yolcu: sürücü kabul etti ──────────────────────────────────────────────
    const offRideAccepted = wsService.on('ride_accepted', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      if (isActive(ride)) setActiveRide(ride);
      else setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
    });

    // ── Yolcu: sürücü reddetti ─────────────────────────────────────────────────
    const offRideRejected = wsService.on('ride_rejected', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
    });

    // ── Yolcu: sürüş tamamlandı ───────────────────────────────────────────────
    const offRideCompleted = wsService.on('ride_completed', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
      setDriverLocation(null);
    });

    // ── Yolcu: sürüş iptal onayı ──────────────────────────────────────────────
    const offCancelledAck = wsService.on('ride_cancelled_ack', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
      setDriverLocation(null);
    });

    // ── Sürücü: yolcu alındı onayı ──────────────────────────────
    const offPickedUpAck = wsService.on('passenger_picked_up_ack', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide(ride);
    });

    // ── Yolcu: sürücü seni aldı ──────────────────────────────────
    const offPassengerPickedUp = wsService.on('passenger_picked_up', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      if (isActive(ride)) setActiveRide(ride);
    });

    // ── Yolcu: yolcu almaya onay verdiğinde (ack) ─────────────────────────
    const offPickupConfirmedAck = wsService.on('pickup_confirmed_ack', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide(ride);
    });

    // ── Sürücü: yolcu yolculuğu başlattığında (in_progress) ───────────────
    const offRideInProgress = wsService.on('ride_in_progress', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide(ride);
    });

    // ── Sürücü: yeni bekleyen talep ───────────────────────────────────────────
    const offRideNew = wsService.on('ride_new', (data) => {
      const ride: Ride = data.ride;
      setPendingRides((prev) => {
        if (prev.some((r) => r.id === ride.id)) return prev;
        return [ride, ...prev];
      });
    });

    // ── Sürücü: kabul onayı ───────────────────────────────────────────────────
    const offAcceptedAck = wsService.on('ride_accepted_ack', (data) => {
      const ride: Ride = data.ride;
      setPendingRides((prev) => prev.filter((r) => r.id !== ride.id));
      upsertMyRide(ride);
      setActiveRide(ride);
    });

    // ── Sürücü: red onayı ─────────────────────────────────────────────────────
    const offRejectedAck = wsService.on('ride_rejected_ack', (data) => {
      const ride: Ride = data.ride;
      setPendingRides((prev) => prev.filter((r) => r.id !== ride.id));
      upsertMyRide(ride);
    });

    // ── Sürücü: tamamlama onayı ───────────────────────────────────────────────
    const offCompletedAck = wsService.on('ride_completed_ack', (data) => {
      const ride: Ride = data.ride;
      upsertMyRide(ride);
      setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
    });

    // ── Sürücü: talep başka sürücü tarafından alındı ─────────────────────────
    const offRideTaken = wsService.on('ride_taken', (data) => {
      const rideId: number = data.ride_id;
      setPendingRides((prev) => prev.filter((r) => r.id !== rideId));
    });

    // ── Sürücü: talep iptal edildi ────────────────────────────────────────────
    const offRideCancelled = wsService.on('ride_cancelled', (data) => {
      if (data.ride) {
        const ride: Ride = data.ride;
        setPendingRides((prev) => prev.filter((r) => r.id !== ride.id));
        upsertMyRide(ride);
        setActiveRide((prev) => (prev?.id === ride.id ? null : prev));
        setDriverLocation(null);
      } else if (data.ride_id) {
        setPendingRides((prev) => prev.filter((r) => r.id !== data.ride_id));
      }
    });

    // ── Geçmiş sürüşler (get_my_rides yanıtı) ────────────────────────────────
    const offMyRides = wsService.on('my_rides', (data) => {
      const rides: Ride[] = data.rides ?? [];
      setMyRides(rides);
      // Aktif talep var mı?
      const active = rides.find(isActive) ?? null;
      setActiveRide(active);
    });

    // ── Online toggle yanıtı ──────────────────────────────────────────────────
    const offOnlineStatus = wsService.on('online_status_updated', (data) => {
      if (data.pending_rides) {
        setPendingRides(data.pending_rides);
      } else if (!data.is_driver_online) {
        setPendingRides([]);
      }
    });

    // ── Yolcu: sürücü konumunu canlı izleme ──────────────────────────────────
    const offDriverLocation = wsService.on('driver_location_update', (data) => {
      setDriverLocation({ latitude: data.latitude, longitude: data.longitude });
    });

    return () => {
      offPickedUpAck();
      offPassengerPickedUp();
      offPickupConfirmedAck();
      offRideInProgress();
      offConnected();
      offPong();
      offRideCreated();
      offRideAccepted();
      offRideRejected();
      offRideCompleted();
      offCancelledAck();
      offRideNew();
      offAcceptedAck();
      offRejectedAck();
      offCompletedAck();
      offRideTaken();
      offRideCancelled();
      offMyRides();
      offOnlineStatus();
      offDriverLocation();
    };
  }, [upsertMyRide]);

  // ── Aksiyonlar ─────────────────────────────────────────────────────────────

  const sendLocationUpdate = useCallback(
    (latitude: number, longitude: number) => {
      wsService.send({ type: 'location_update', latitude, longitude });
    },
    []
  );

  const sendToggleOnline = useCallback((is_online: boolean) => {
    wsService.send({ type: 'toggle_online', is_online });
  }, []);

  const sendRideRequest = useCallback(
    (
      pickup_lat: number,
      pickup_lng: number,
      dropoff_lat: number,
      dropoff_lng: number
    ) => {
      wsService.send({ type: 'ride_request', pickup_lat, pickup_lng, dropoff_lat, dropoff_lng });
    },
    []
  );

  const sendAcceptRide = useCallback((rideId: number) => {
    wsService.send({ type: 'accept_ride', ride_id: rideId });
  }, []);

  const sendRejectRide = useCallback((rideId: number) => {
    wsService.send({ type: 'reject_ride', ride_id: rideId });
  }, []);

  const sendCancelRide = useCallback((rideId: number) => {
    wsService.send({ type: 'cancel_ride', ride_id: rideId });
  }, []);

  const sendCompleteRide = useCallback((rideId: number) => {
    wsService.send({ type: 'complete_ride', ride_id: rideId });
  }, []);

  const sendPickupPassenger = useCallback((rideId: number) => {
    wsService.send({ type: 'pickup_passenger', ride_id: rideId });
  }, []);

  const sendConfirmPickup = useCallback((rideId: number) => {
    wsService.send({ type: 'confirm_pickup', ride_id: rideId });
  }, []);

  const refreshMyRides = useCallback(() => {
    wsService.send({ type: 'get_my_rides' });
  }, []);

  return (
    <WSContext.Provider
      value={{
        isWsConnected,
        pendingRides,
        myRides,
        activeRide,
        driverLocation,
        sendLocationUpdate,
        sendToggleOnline,
        sendRideRequest,
        sendAcceptRide,
        sendRejectRide,
        sendCancelRide,
        sendCompleteRide,
        sendPickupPassenger,
        sendConfirmPickup,
        refreshMyRides,
      }}
    >
      {children}
    </WSContext.Provider>
  );
}

// ── Hook ────────────────────────────────────────────────────────────────────────

export function useWS(): WSContextType {
  const ctx = useContext(WSContext);
  if (!ctx) {
    throw new Error('useWS must be used within WSProvider');
  }
  return ctx;
}
