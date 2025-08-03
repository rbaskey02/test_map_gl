'use client';
import { useAppStore, type ColorRule } from '@/store/useAppStore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from './ui/button';
import { Trash2, Plus, Palette } from 'lucide-react';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';

export default function PolygonManager() {
  const {
    polygons,
    activePolygonId,
    setActivePolygonId,
    removePolygon,
    updatePolygonRules,
    updatePolygonColor,
  } = useAppStore();
  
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

  const polygonList = Object.values(polygons);

  return (
    <div className="p-4 space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Polygons</CardTitle>
          <CardDescription>
            {polygonList.length > 0 ? 'Select a polygon to manage its rules.' : 'Draw a polygon on the map to begin.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-48">
            <div className="space-y-2">
              {polygonList.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setActivePolygonId(p.id)}
                  className={`flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors ${
                    activePolygonId === p.id ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Palette className="h-4 w-4" style={{ color: p.color }} />
                    <span className="font-mono text-xs">ID: {p.id.substring(0, 8)}...</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      removePolygon(p.id);
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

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
