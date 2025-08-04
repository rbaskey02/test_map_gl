'use client';
import { usePolygonStore } from '@/store/usePolygonStore';
import { Button } from './ui/button';
import { Trash, MapPin } from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { cn } from '@/lib/utils';

const PolygonList = () => {
  const { polygons, selectedPolygonId, setSelectedPolygonId, removePolygon } = usePolygonStore();

  return (
    <div className="p-4">
      <h3 className="text-lg font-semibold mb-2">Drawn Polygons</h3>
      <ScrollArea className="h-[200px] border rounded-md">
        {polygons.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">
            No polygons drawn yet. Use the tools on the map to draw one.
          </p>
        ) : (
          <ul className="divide-y">
            {polygons.map((polygon) => (
              <li
                key={polygon.id}
                className={cn(
                    "flex items-center justify-between p-2 cursor-pointer hover:bg-muted/50",
                    selectedPolygonId === polygon.id && "bg-muted"
                )}
                onClick={() => setSelectedPolygonId(polygon.id as string)}
              >
                <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-primary"/>
                    <span className="text-sm">{`Polygon ${polygon.id.substring(0, 6)}`}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={(e) => {
                    e.stopPropagation();
                    removePolygon(polygon.id as string);
                  }}
                >
                  <Trash className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </ScrollArea>
    </div>
  );
};

export default PolygonList;
