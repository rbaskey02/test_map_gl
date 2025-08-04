'use client';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const chartData = [
    { date: 'Jan 1', desktop: 12000, mobile: 18000 },
    { date: 'Jan 2', desktop: 14000, mobile: 20000 },
    { date: 'Jan 3', desktop: 15000, mobile: 22000 },
    { date: 'Jan 4', desktop: 17000, mobile: 24000 },
    { date: 'Jan 5', desktop: 16000, mobile: 23000 },
];

export default function UserActivityChart() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>User Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-80 w-full">
          <ResponsiveContainer>
            <AreaChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                    <linearGradient id="colorDesktop" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1E90FF" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#1E90FF" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorMobile" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#32CD32" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#32CD32" stopOpacity={0}/>
                    </linearGradient>
                </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border) / 0.5)" />
              <XAxis dataKey="date" tickLine={false} axisLine={false} />
              <YAxis 
                tickFormatter={(value) => `${value / 1000}K`} 
                tickLine={false} 
                axisLine={false}
                domain={[0, 'dataMax + 10000']}
              />
              <Tooltip 
                contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderColor: 'hsl(var(--border))',
                    color: 'hsl(var(--card-foreground))'
                }}
                labelStyle={{color: 'hsl(var(--card-foreground))'}}
              />
              <Area type="monotone" dataKey="desktop" stackId="1" stroke="#1E90FF" fillOpacity={1} fill="url(#colorDesktop)" />
              <Area type="monotone" dataKey="mobile" stackId="1" stroke="#32CD32" fillOpacity={1} fill="url(#colorMobile)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
