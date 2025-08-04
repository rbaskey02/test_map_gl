import mapboxgl from 'mapbox-gl';

if (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN) {
  mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
} else {
  console.warn('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN is not set. The map will not be displayed.');
  // You can optionally throw an error here to make it more obvious
  // throw new Error('NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN is not set.');
}

export default mapboxgl;
