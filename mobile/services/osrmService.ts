import { BASE_URL } from './api';

// Derive OSRM URL from the backend BASE_URL
// Assumes OSRM is running on port 5001 on the same host
const OSRM_URL = BASE_URL.replace(/:(\d+)$/, ':5001');

export interface RouteCoordinates {
  latitude: number;
  longitude: number;
}

/**
 * Fetches the driving route between two points using the local OSRM API.
 * @param startLat Starting latitude
 * @param startLng Starting longitude
 * @param endLat Destination latitude
 * @param endLng Destination longitude
 * @returns Array of coordinates to draw a Polyline, or null if an error occurs.
 */
export async function getRoute(
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number
): Promise<RouteCoordinates[] | null> {
  try {
    // OSRM coordinates format: longitude,latitude
    const url = `${OSRM_URL}/route/v1/driving/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson`;
    
    const response = await fetch(url);
    if (!response.ok) {
      console.warn(`[OSRM] API returned status ${response.status}`);
      return null;
    }

    const data = await response.json();
    if (data.routes && data.routes.length > 0) {
      // GeoJSON returns coordinates as an array of [longitude, latitude]
      const coordinates: RouteCoordinates[] = data.routes[0].geometry.coordinates.map(
        (coord: [number, number]) => ({
          latitude: coord[1],
          longitude: coord[0],
        })
      );
      return coordinates;
    }
    return null;
  } catch (error) {
    console.error('[OSRM] Error fetching route:', error);
    return null;
  }
}
