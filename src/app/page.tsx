import InteractiveMap from '@/components/InteractiveMap';
import Sidebar from '@/components/Sidebar';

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
