'use client';

import { 
  BarChart, 
  DollarSign, 
  Users, 
  ArrowRightLeft, 
  View,
  TrendingUp,
  Activity
} from 'lucide-react';
import StatCard from './StatCard';
import RevenueTrendChart from './RevenueTrendChart';
import UserActivityChart from './UserActivityChart';
import DashboardHeader from './DashboardHeader';

export default function Dashboard() {
  const stats = [
    {
      title: 'Total Revenue',
      value: '$0.3M',
      change: '+0.0%',
      description: 'vs prev period',
      icon: <DollarSign className="text-green-500" />,
      iconBg: 'bg-green-500/10',
    },
    {
      title: 'Active Users',
      value: '56K',
      change: '+0.0%',
      description: 'vs prev period',
      icon: <Users className="text-blue-500" />,
      iconBg: 'bg-blue-500/10',
    },
    {
      title: 'Sessions',
      value: '83K',
      change: '+0.0%',
      description: 'vs prev period',
      icon: <TrendingUp className="text-purple-500" />,
      iconBg: 'bg-purple-500/10',
    },
    {
      title: 'Conversion Rate',
      value: '3.57%',
      change: '+0.0%',
      description: 'vs prev period',
      icon: <ArrowRightLeft className="text-orange-500" />,
      iconBg: 'bg-orange-500/10',
    },
    {
      title: 'Page Views',
      value: '284K',
      change: '+0.0%',
      description: 'vs prev period',
      icon: <View className="text-teal-500" />,
      iconBg: 'bg-teal-500/10',
    },
  ];

  return (
    <div className="flex h-screen w-full flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border px-6">
        <div className="flex items-center gap-3">
          <BarChart className="h-6 w-6 text-primary" />
          <h1 className="text-xl font-semibold">Analytics Dashboard</h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        <DashboardHeader />
        
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5 my-6">
          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <RevenueTrendChart />
          </div>
          <div className="lg:col-span-2">
            <UserActivityChart />
          </div>
        </div>
      </main>
    </div>
  );
}
