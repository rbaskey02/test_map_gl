import mapboxgl from 'mapbox-gl';

if (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
  mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
} else {
  console.warn('MAPBOX_ACCESS_TOKEN is not set. Map functionality will be limited.');
}

export default mapboxgl;
