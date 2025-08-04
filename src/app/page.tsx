'use client';

import dynamic from 'next/dynamic';
import Sidebar from '@/components/Sidebar';
import { useInitializeWeatherData } from '@/hooks/useInitializeWeatherData';

const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
});

export default function Home() {
  useInitializeWeatherData();
  
  return (
    <div className="flex h-screen w-full bg-background text-foreground">
      <Sidebar />
      <main className="flex-1">
        <InteractiveMap />
      </main>
    </div>
  );
}
