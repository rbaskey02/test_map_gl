'use client';
import { usePolygonStore, type ColorRule } from '@/store/usePolygonStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from './ui/button';
import { Trash2, Plus, Palette } from 'lucide-react';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import PolygonList from './PolygonList';

export default function PolygonManager() {
  const {
    polygons,
    activePolygonId,
    updatePolygonRules,
  } = usePolygonStore();
  
  const activePolygon = activePolygonId ? polygons[activePolygonId] : null;

  const handleAddRule = () => {
    if (!activePolygon) return;
    const newRule: ColorRule = {
      id: crypto.randomUUID(),
      condition: 'lt',
      value: 0,
      color: '#0000ff',
    };
    const newRules = [...activePolygon.rules, newRule];
    updatePolygonRules(activePolygon.id, newRules);
  };

  const handleUpdateRule = (ruleId: string, field: keyof ColorRule, value: any) => {
    if (!activePolygon) return;
    const newRules = activePolygon.rules.map((rule) =>
      rule.id === ruleId ? { ...rule, [field]: value } : rule
    );
    updatePolygonRules(activePolygon.id, newRules);
  };

  const handleRemoveRule = (ruleId: string) => {
    if (!activePolygon) return;
    const newRules = activePolygon.rules.filter((rule) => rule.id !== ruleId);
    updatePolygonRules(activePolygon.id, newRules);
  };

  return (
    <div className="p-4 space-y-4">
      <PolygonList />

      {activePolygon && (
        <Card>
          <CardHeader>
            <CardTitle>Color Rules for Polygon</CardTitle>
            <CardDescription>
              Define rules to color the polygon based on its average {activePolygon.dataSource}.
              <br/>
              Current average: {activePolygon.currentAverage?.toFixed(2) ?? 'N/A'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScrollArea className="h-64">
                <div className="space-y-3 pr-4">
                {activePolygon.rules.map((rule) => (
                    <div key={rule.id} className="grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-3 text-sm">If value is</span>
                    <Select
                        value={rule.condition}
                        onValueChange={(val: 'lt' | 'gt' | 'eq') => handleUpdateRule(rule.id, 'condition', val)}
                    >
                        <SelectTrigger className="col-span-3">
                        <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                        <SelectItem value="lt">{'< (less than)'}</SelectItem>
                        <SelectItem value="gt">{'> (greater than)'}</SelectItem>
                        <SelectItem value="eq">{'= (equal to)'}</SelectItem>
                        </SelectContent>
                    </Select>
                    <Input
                        type="number"
                        value={rule.value}
                        onChange={(e) => handleUpdateRule(rule.id, 'value', parseFloat(e.target.value))}
                        className="col-span-2"
                    />
                    <Input
                        type="color"
                        value={rule.color}
                        onChange={(e) => handleUpdateRule(rule.id, 'color', e.target.value)}
                        className="col-span-2 p-1"
                    />
                    <Button
                        variant="ghost"
                        size="icon"
                        className="col-span-2 h-8 w-8"
                        onClick={() => handleRemoveRule(rule.id)}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                    </div>
                ))}
                </div>
            </ScrollArea>
            <Separator />
            <Button onClick={handleAddRule} className="w-full">
              <Plus className="mr-2 h-4 w-4" /> Add Rule
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
