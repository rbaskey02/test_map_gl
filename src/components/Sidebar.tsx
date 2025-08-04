'use client';
import { Separator } from '@/components/ui/separator';
import PolygonList from './PolygonList';
import DataSettings from './DataSettings';
import dynamic from 'next/dynamic';

const TimelineSlider = dynamic(() => import('./TimelineSlider'), {
  ssr: false,
});

const Sidebar = () => {
  return (
    <aside className="flex h-screen w-96 flex-col border-r bg-card text-card-foreground">
      <div className="flex h-16 items-center justify-between border-b px-4">
        <h1 className="text-lg font-semibold">MeteoMapper</h1>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto">
        <DataSettings />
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
