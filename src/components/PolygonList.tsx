'use client';
import { usePolygonStore } from '@/store/usePolygonStore';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Trash2 } from 'lucide-react';
import { Button } from './ui/button';

const PolygonList = () => {
  const { polygons, removePolygon } = usePolygonStore();

  return (
    <div className="flex-1 p-4">
      <h2 className="mb-2 text-sm font-medium text-muted-foreground">
        Polygons ({polygons.length})
      </h2>
      <ScrollArea className="h-full">
        <div className="space-y-2">
          {polygons.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground">
              No polygons drawn yet.
            </p>
          ) : (
            polygons.map((polygon) => (
              <Card key={polygon.id} className="group">
                <CardContent className="flex items-center justify-between p-3">
                  <div>
                    <p className="font-semibold">Polygon {String(polygon.id).slice(0, 5)}</p>
                    <p className="text-xs text-muted-foreground">
                      Area: {polygon.properties?.area.toFixed(2)} km²
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 opacity-0 group-hover:opacity-100"
                    onClick={() => removePolygon(polygon.id as string)}
                  >
                    <Trash2 className="h-4 w-4" />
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
