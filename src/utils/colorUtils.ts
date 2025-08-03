import type { ColorRule } from '@/store/usePolygonStore';

const DEFAULT_COLOR = '#808080'; // Gray

export function getColorFromRules(value: number | null, rules: ColorRule[]): string {
  if (value === null) {
    return DEFAULT_COLOR;
  }

  const sortedRules = [...rules].sort((a, b) => {
    if (a.condition === 'lt') return a.value - b.value;
    if (a.condition === 'gt') return b.value - a.value;
    return 0;
  });

  for (const rule of sortedRules) {
    switch (rule.condition) {
      case 'lt':
        if (value < rule.value) return rule.color;
        break;
      case 'gt':
        if (value > rule.value) return rule.color;
        break;
      case 'eq':
        if (value === rule.value) return rule.color;
        break;
    }
  }

  // Find the 'greater than' rule with the highest value that is less than the current value
  const applicableGtRule = sortedRules
    .filter(r => r.condition === 'gt' && value > r.value)
    .pop();
    
  if (applicableGtRule) return applicableGtRule.color;


  return DEFAULT_COLOR;
}
