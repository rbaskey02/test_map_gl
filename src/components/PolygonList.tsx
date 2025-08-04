'use client';
import { usePolygonStore } from '@/store/usePolygonStore';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Trash2, MapPin, Thermometer } from 'lucide-react';
import { Button } from './ui/button';

const PolygonList = () => {
  const { polygons, removePolygon } = usePolygonStore();

  return (
    <div className="flex-1 p-4">
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">
        Polygons ({polygons.length})
      </h2>
      <ScrollArea className="h-48">
        <div className="space-y-2">
          {polygons.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/30 bg-muted/20 p-6 text-center">
              <MapPin className="mb-2 h-8 w-8 text-muted-foreground/50" />
              <p className="text-sm font-medium text-muted-foreground">
                No polygons drawn
              </p>
              <p className="text-xs text-muted-foreground/80">
                Use the drawing tools on the map to create a new polygon.
              </p>
            </div>
          ) : (
            polygons.map((polygon) => (
              <Card key={polygon.id} className="group transition-colors hover:bg-muted/50">
                <CardContent className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-8 w-8 items-center justify-center rounded-md"
                      style={{ backgroundColor: polygon.properties.color || '#3F51B530', color: polygon.properties.color || '#3F51B5' }}
                    >
                        <MapPin className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm">Polygon {String(polygon.id).slice(0, 5)}</p>
                      <p className="text-xs text-muted-foreground">
                        {polygon.properties?.dataSource || 'No data source'}
                      </p>
                    </div>
                  </div>
                   <div className="flex items-center gap-2 text-sm">
                      {polygon.properties.value && (
                        <>
                          <Thermometer className="h-4 w-4" style={{color: polygon.properties.color || 'currentColor'}}/>
                          <span>{polygon.properties.value}</span>
                        </>
                      )}
                    </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 transition-opacity group-hover:opacity-100"
                    onClick={() => removePolygon(polygon.id as string)}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="sr-only">Delete polygon</span>
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

export default PolygonList;
