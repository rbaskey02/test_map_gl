'use client';

import dynamic from 'next/dynamic';
import Sidebar from '@/components/Sidebar';

const InteractiveMap = dynamic(() => import('@/components/InteractiveMap'), {
  ssr: false,
});

export default function Home() {
  return (
    <div className="flex h-screen w-full bg-background text-foreground">
      <Sidebar />
      <main className="flex-1">
        <InteractiveMap />
      </main>
    </div>
  );
}
