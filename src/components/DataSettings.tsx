'use client';

import { useState } from 'react';
import { useDataSettingsStore } from '@/store/useDataSettingsStore';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Trash2, Palette } from 'lucide-react';

const dataSources = [
  { value: 'temperature_2m', label: 'Temperature (2m)' },
  { value: 'relative_humidity_2m', label: 'Relative Humidity (2m)' },
  { value: 'precipitation', label: 'Precipitation' },
  { value: 'cloud_cover', label: 'Cloud Cover' },
  { value: 'wind_speed_10m', label: 'Wind Speed (10m)' },
];

const operators = ['<', '<=', '>', '>='] as const;

const DataSettings = () => {
  const {
    dataSource,
    rules,
    setDataSource,
    addRule,
    removeRule,
    updateRule,
  } = useDataSettingsStore();

  const [newRule, setNewRule] = useState({
    operator: '<' as const,
    value: 0,
    color: '#FF9800',
  });

  const handleAddRule = () => {
    addRule(newRule);
    setNewRule({ operator: '<', value: 0, color: '#FF9800' });
  };

  return (
    <div className="p-4 space-y-4">
      <div>
        <Label htmlFor="data-source" className="text-sm font-medium text-muted-foreground">Data Source</Label>
        <Select value={dataSource} onValueChange={setDataSource}>
          <SelectTrigger id="data-source" className="w-full mt-1">
            <SelectValue placeholder="Select a data source" />
          </SelectTrigger>
          <SelectContent>
            {dataSources.map((source) => (
              <SelectItem key={source.value} value={source.value}>
                {source.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader className="p-4">
          <CardTitle className="text-sm font-medium text-muted-foreground">Color Rules</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          <ScrollArea className="h-32">
            <div className="space-y-3 pr-2">
              {rules.map((rule) => (
                <div key={rule.id} className="flex items-center gap-2 p-2 rounded-md bg-muted/50">
                  <Select
                    value={rule.operator}
                    onValueChange={(op) => updateRule(rule.id, { ...rule, operator: op as typeof operators[number] })}
                  >
                    <SelectTrigger className="w-20 h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {operators.map((op) => (
                        <SelectItem key={op} value={op} className="text-xs">
                          {op}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="number"
                    value={rule.value}
                    onChange={(e) => updateRule(rule.id, { ...rule, value: Number(e.target.value) })}
                    className="w-24 h-8 text-xs"
                  />
                  <div className="relative">
                    <Input
                      type="color"
                      value={rule.color}
                      onChange={(e) => updateRule(rule.id, { ...rule, color: e.target.value })}
                      className="w-10 h-8 p-1"
                    />
                    <Palette className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-white mix-blend-difference pointer-events-none" />
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 ml-auto"
                    onClick={() => removeRule(rule.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
           <div className="flex items-center gap-2 pt-2">
            <Select
              value={newRule.operator}
              onValueChange={(op) => setNewRule({ ...newRule, operator: op as typeof operators[number] })}
            >
              <SelectTrigger className="w-20 h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {operators.map((op) => (
                  <SelectItem key={op} value={op} className="text-xs">
                    {op}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              type="number"
              placeholder="Value"
              value={newRule.value}
              onChange={(e) => setNewRule({ ...newRule, value: Number(e.target.value) })}
              className="w-24 h-9 text-xs"
            />
            <div className="relative">
                <Input
                  type="color"
                  value={newRule.color}
                  onChange={(e) => setNewRule({ ...newRule, color: e.target.value })}
                  className="w-10 h-9 p-1"
                />
                <Palette className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-white mix-blend-difference pointer-events-none" />
            </div>
            <Button size="sm" className="ml-auto" onClick={handleAddRule}>
              <Plus className="mr-1 h-4 w-4" /> Add
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DataSettings;
