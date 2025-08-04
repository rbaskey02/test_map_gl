import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MoreHorizontal } from 'lucide-react';
import React from 'react';

type StatCardProps = {
  title: string;
  value: string;
  change: string;
  description: string;
  icon: React.ReactNode;
  iconBg: string;
};

export default function StatCard({ title, value, change, description, icon, iconBg }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <div className={`flex h-8 w-8 items-center justify-center rounded-md ${iconBg}`}>
            {icon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">
          <span className="text-green-500">{change}</span> {description}
        </p>
      </CardContent>
    </Card>
  );
}
