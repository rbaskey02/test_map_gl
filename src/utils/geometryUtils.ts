import * as turf from '@turf/turf';
import { Feature, Polygon } from 'geojson';

/**
 * Calculates the area of a polygon in square kilometers.
 * @param polygon - A GeoJSON Feature with a Polygon geometry.
 * @returns The area in square kilometers.
 */
export const calculateArea = (polygon: Feature<Polygon>): number => {
  const areaInSquareMeters = turf.area(polygon);
  return areaInSquareMeters / 1000000; // Convert to square kilometers
};
