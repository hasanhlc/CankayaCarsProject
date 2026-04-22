import AsyncStorage from '@react-native-async-storage/async-storage';

// Backend URL — Expo Go üzerinden test ederken bilgisayarın IP adresini kullanın
// Android emülatörde: http://10.0.2.2:8000
// iOS simülatörde: http://localhost:8000
// Gerçek cihazda: http://<bilgisayarınızın-ip-adresi>:8000
const BASE_URL = 'http://localhost:8000';

const TOKEN_KEY = 'auth_token';

// ── Token Yönetimi ──────────────────────────────────

async function getToken(): Promise<string | null> {
  return await AsyncStorage.getItem(TOKEN_KEY);
}

async function setToken(token: string): Promise<void> {
  await AsyncStorage.setItem(TOKEN_KEY, token);
}

async function removeToken(): Promise<void> {
  await AsyncStorage.removeItem(TOKEN_KEY);
}

// ── HTTP İstek Yardımcısı ───────────────────────────

async function request(
  endpoint: string,
  options: RequestInit = {}
): Promise<any> {
  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.detail || `HTTP ${response.status}`);
  }

  return response.json();
}

// ── Auth API ────────────────────────────────────────

export const authAPI = {
  register: async (name: string, email: string, password: string) => {
    const data = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    await setToken(data.access_token);
    return data;
  },

  login: async (name: string, password: string) => {
    const data = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ name, password }),
    });
    await setToken(data.access_token);
    return data;
  },

  logout: async () => {
    await removeToken();
  },

  isAuthenticated: async () => {
    const token = await getToken();
    return !!token;
  },
};

// ── User API ────────────────────────────────────────

export const userAPI = {
  getProfile: () => request('/users/me'),

  updateProfile: (data: { role?: string }) =>
    request('/users/me', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  updateLocation: (latitude: number, longitude: number) =>
    request('/users/me/location', {
      method: 'PUT',
      body: JSON.stringify({ latitude, longitude }),
    }),

  toggleOnline: (is_online: boolean) =>
    request('/users/me/online', {
      method: 'PUT',
      body: JSON.stringify({ is_online }),
    }),

  getOnlineDrivers: () => request('/users/drivers/online'),
};

// ── Ride API ────────────────────────────────────────

export const rideAPI = {
  createRide: (pickup_lat: number, pickup_lng: number, dropoff_lat: number, dropoff_lng: number) =>
    request('/rides/', {
      method: 'POST',
      body: JSON.stringify({ pickup_lat, pickup_lng, dropoff_lat, dropoff_lng }),
    }),

  getPendingRides: () => request('/rides/pending'),

  acceptRide: (rideId: number) =>
    request(`/rides/${rideId}/accept`, { method: 'PUT' }),

  rejectRide: (rideId: number) =>
    request(`/rides/${rideId}/reject`, { method: 'PUT' }),

  getMyRides: () => request('/rides/my'),

  cancelRide: (rideId: number) =>
    request(`/rides/${rideId}/cancel`, { method: 'PUT' }),

  completeRide: (rideId: number) =>
    request(`/rides/${rideId}/complete`, { method: 'PUT' }),
};

export { getToken, setToken, removeToken, BASE_URL };
