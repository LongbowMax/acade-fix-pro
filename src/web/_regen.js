const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..', '..', '工艺工法库');

const damageDatabase = [];
const categoryIcons = {
  '密封胶类维修': '🔧',
  '玻璃类维修': '🪟',
  '金属框架类维修': '🔩',
  '结构与设备类维修': '🚪',
  '结构胶安全类维修': '🚨',
  '防火封堵类维修': '🧯',
  '石材/金属板类维修': '🪨',
  '特殊维修': '🧽'
};

const files = fs.readdirSync(base).filter(f => f.endsWith('.json') && !f.startsWith('09-') && !f.startsWith('10-') && !f.startsWith('11-'));

for (const file of files) {
  const data = JSON.parse(fs.readFileSync(path.join(base, file), 'utf-8'));
  if (data.subcategories) {
    for (const sub of data.subcategories) {
      let unit = '处';
      let costField = '';
      if (sub.total_cost_per_meter_cny !== undefined) { unit = 'm'; costField = 'total_cost_per_meter_cny'; }
      else if (sub.total_cost_per_sqm_cny !== undefined) { unit = '㎡'; costField = 'total_cost_per_sqm_cny'; }
      else if (sub.total_cost_per_m2_cny !== undefined) { unit = '㎡'; costField = 'total_cost_per_m2_cny'; }
      else if (sub.total_cost_per_panel_cny !== undefined) { unit = '块'; costField = 'total_cost_per_panel_cny'; }
      else if (sub.total_cost_per_repair_cny !== undefined) { unit = '处'; costField = 'total_cost_per_repair_cny'; }
      else if (sub.total_cost_per_unit_cny !== undefined) { unit = '处'; costField = 'total_cost_per_unit_cny'; }
      else if (sub.total_cost_per_detection_point_cny !== undefined) { unit = '点'; costField = 'total_cost_per_detection_point_cny'; }
      
      damageDatabase.push({
        id: sub.id,
        name: sub.name,
        category: data.category,
        category_en: data.category_en || '',
        applicable_damages: sub.applicable_damages || [],
        unit: unit,
        difficulty: sub.difficulty || '中',
        ai_notes: sub.ai_notes || '',
        base_cost: sub[costField] || 0,
        icon: categoryIcons[data.category] || '📋'
      });
    }
  }
}

const costs = {};
damageDatabase.forEach(d => costs[d.id] = d.base_cost);

const output = `// FacadeFix Pro - 隐患数据库\nconst DAMAGE_DATABASE = ${JSON.stringify(damageDatabase, null, 2)};\nconst DAMAGE_BY_CATEGORY = DAMAGE_DATABASE.reduce((acc, d) => { if (!acc[d.category]) acc[d.category] = []; acc[d.category].push(d); return acc; }, {});\nconst BASE_COSTS = ${JSON.stringify(costs, null, 2)};\n`;

fs.writeFileSync(path.join(__dirname, 'damage-db.js'), output, 'utf-8');
console.log('damage-db.js 重新生成完成，共 ' + damageDatabase.length + ' 个隐患类型');
