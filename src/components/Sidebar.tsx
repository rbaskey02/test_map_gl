'use client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PolygonList from './PolygonList';
import DataSettings from './DataSettings';
import { PanelLeftClose } from 'lucide-react';
import { Button } from './ui/button';

interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (open: boolean) => void;
}

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }: SidebarProps) => {
  return (
    <div className="flex flex-col h-full bg-card">
      <div className="flex items-center justify-between p-4 border-b">
         <h2 className="text-xl font-semibold">Controls</h2>
         <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="md:hidden">
            <PanelLeftClose />
         </Button>
      </div>
      <Tabs defaultValue="polygons" className="flex-1 flex flex-col">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="polygons">Polygons</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <div className="flex-1 overflow-y-auto">
          <TabsContent value="polygons">
            <PolygonList />
          </TabsContent>
          <TabsContent value="settings">
            <DataSettings />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};

export default Sidebar;
