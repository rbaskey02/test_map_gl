'use client';
import { useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { usePolygonStore } from '@/store/usePolygonStore';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Trash } from 'lucide-react';

const availableDataSources = [
  'temperature_2m',
  'relative_humidity_2m',
  'dew_point_2m',
  'apparent_temperature',
  'precipitation',
  'rain',
  'snowfall',
  'cloud_cover',
  'shortwave_radiation',
  'wind_speed_10m',
  'wind_direction_10m',
  'temperature_80m',
];

const DataSettings = () => {
  const {
    selectedPolygonId,
    polygons,
    setPolygonDataSource,
    colorRules,
    addColorRule,
    removeColorRule,
    updateColorRule,
  } = usePolygonStore();

  const selectedPolygon = polygons.find((p) => p.id === selectedPolygonId);

  const [newRule, setNewRule] = useState({
    dataSource: selectedPolygon?.dataSource || 'temperature_2m',
    condition: '>',
    value: 0,
    color: '#FF0000',
  });

  const handleAddRule = () => {
    addColorRule(newRule.dataSource, {
      condition: newRule.condition as '>' | '<' | '=',
      value: newRule.value,
      color: newRule.color,
    });
  };
  
  const rulesForSelectedSource = selectedPolygon?.dataSource ? colorRules[selectedPolygon.dataSource] || [] : [];

  return (
    <div className="p-4 space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2">Data Source</h3>
        <Select
          value={selectedPolygon?.dataSource}
          onValueChange={(value) =>
            selectedPolygonId && setPolygonDataSource(selectedPolygonId, value)
          }
          disabled={!selectedPolygon}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select data source" />
          </SelectTrigger>
          <SelectContent>
            {availableDataSources.map((source) => (
              <SelectItem key={source} value={source}>
                {source.replace(/_/g, ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!selectedPolygon && (
          <p className="text-sm text-muted-foreground mt-2">
            Draw or select a polygon to assign a data source.
          </p>
        )}
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Color Rules</h3>
        {selectedPolygon?.dataSource ? (
          <>
            <div className="space-y-2">
             {rulesForSelectedSource.map((rule, index) => (
                <div key={index} className="flex items-center gap-2">
                  <Select 
                    value={rule.condition}
                    onValueChange={(val) => updateColorRule(selectedPolygon.dataSource, index, {...rule, condition: val as '>' | '<' | '='})}
                  >
                    <SelectTrigger className="w-[60px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value=">">&gt;</SelectItem>
                      <SelectItem value="<">&lt;</SelectItem>
                      <SelectItem value="=">=</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input 
                    type="number"
                    value={rule.value}
                    onChange={(e) => updateColorRule(selectedPolygon.dataSource, index, {...rule, value: parseFloat(e.target.value)})}
                    className="w-[80px]"
                  />
                  <Input 
                    type="color" 
                    value={rule.color}
                    onChange={(e) => updateColorRule(selectedPolygon.dataSource, index, {...rule, color: e.target.value})}
                    className="w-[50px] p-1"
                  />
                   <Button variant="ghost" size="icon" onClick={() => removeColorRule(selectedPolygon.dataSource, index)}>
                    <Trash className="h-4 w-4"/>
                  </Button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 pt-4 border-t">
               <Select
                  value={newRule.condition}
                  onValueChange={(val) => setNewRule({...newRule, condition: val})}
                >
                    <SelectTrigger className="w-[60px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value=">">&gt;</SelectItem>
                      <SelectItem value="<">&lt;</SelectItem>
                      <SelectItem value="=">=</SelectItem>
                    </SelectContent>
                </Select>
              <Input
                type="number"
                placeholder="Value"
                value={newRule.value}
                onChange={(e) => setNewRule({ ...newRule, value: parseFloat(e.target.value) })}
                className="w-[80px]"
              />
              <Input
                type="color"
                value={newRule.color}
                onChange={(e) => setNewRule({ ...newRule, color: e.target.value })}
                 className="w-[50px] p-1"
              />
              <Button onClick={handleAddRule} className="flex-1">Add Rule</Button>
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Select a polygon and data source to manage color rules.
          </p>
        )}
      </div>
    </div>
  );
};

export default DataSettings;
