'use client';

import Dashboard from '@/components/Dashboard';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { useInitializeWeatherData } from '@/hooks/useInitializeWeatherData';

function Initializer() {
  useInitializeWeatherData();
  return null;
}

export default function Home() {
  return (
    <DndProvider backend={HTML5Backend}>
      <Initializer />
      <Dashboard />
    </DndProvider>
  );
}
