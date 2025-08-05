'use client';

import { useState } from 'react';
import DashboardHeader from './DashboardHeader';
import InteractiveMap from './InteractiveMap';
import Sidebar from './Sidebar';
import { PanelRightOpen, PanelRightClose } from 'lucide-react';
import { Button } from './ui/button';
import { useInitializeWeatherData } from '@/hooks/useInitializeWeatherData';

export default function Dashboard() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  useInitializeWeatherData();

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border px-4">
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 256 256"
            className="h-6 w-6 text-primary"
          >
            <rect width="256" height="256" fill="none" />
            <path
              d="M128,24a104,104,0,1,0,104,104A104.2,104.2,0,0,0,128,24Zm-21.2,52.4a8,8,0,0,1,8-1.2l80,24a8,8,0,0,1,4.9,9.2l-24,80a8,8,0,0,1-14.8-4.4l22-73.2-73.2,22a8,8,0,0,1-10-10Z"
              fill="currentColor"
            />
          </svg>

          <h1 className="text-xl font-semibold">MeteoMapper</h1>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden"
          >
            {isSidebarOpen ? <PanelRightClose /> : <PanelRightOpen />}
          </Button>
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 flex flex-col overflow-y-auto">
          <div className="p-4 border-b">
            <DashboardHeader />
          </div>
          <div className="flex-1 relative">
            <InteractiveMap />
          </div>
        </main>
        <div
          className={`
            border-l border-border transition-all duration-300 ease-in-out
            ${isSidebarOpen ? 'w-full md:w-[400px]' : 'w-0'}
            md:relative absolute top-0 right-0 h-full bg-background md:block
            ${isSidebarOpen ? 'block' : 'hidden'}
          `}
        >
          <Sidebar
            isSidebarOpen={isSidebarOpen}
            setIsSidebarOpen={setIsSidebarOpen}
          />
        </div>
      </div>
    </div>
  );
}
