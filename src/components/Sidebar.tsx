'use client';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { PenSquare } from 'lucide-react';
import PolygonList from './PolygonList';
import dynamic from 'next/dynamic';

const TimelineSlider = dynamic(() => import('./TimelineSlider'), {
  ssr: false,
});

const Sidebar = () => {
  return (
    <aside className="flex h-screen w-80 flex-col border-r bg-card text-card-foreground">
      <div className="flex h-16 items-center justify-between border-b px-4">
        <h1 className="text-lg font-semibold">MeteoMapper</h1>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="p-4">
          <Button className="w-full">
            <PenSquare className="mr-2 h-4 w-4" /> Draw Polygon
          </Button>
        </div>
        <Separator />
        <PolygonList />
      </div>
      <div className="border-t">
        <TimelineSlider />
      </div>
    </aside>
  );
};

export default Sidebar;
