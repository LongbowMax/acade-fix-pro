const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..', '工艺工法库');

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

console.log(`提取了 ${damageDatabase.length} 个病害类型`);
console.log(`分类: ${[...new Set(damageDatabase.map(d => d.category))].join(', ')}`);

// 输出为 JS 文件供前端使用
const outputPath = path.join(__dirname, '..', 'src', 'web', 'damage-db.js');
const jsContent = `// FacadeFix Pro - 病害数据库（自动生成）
// 生成时间: ${new Date().toISOString()}
// 来源: 工艺工法库/*.json
const DAMAGE_DATABASE = ${JSON.stringify(damageDatabase, null, 2)};

// 按类别分组
const DAMAGE_BY_CATEGORY = DAMAGE_DATABASE.reduce((acc, d) => {
  if (!acc[d.category]) acc[d.category] = [];
  acc[d.category].push(d);
  return acc;
}, {});

// 基础成本映射（前端报价预览用）
const BASE_COSTS = ${JSON.stringify(damageDatabase.reduce((acc, d) => { acc[d.id] = d.base_cost; return acc; }, {}), null, 2)};
`;

fs.writeFileSync(outputPath, jsContent, 'utf-8');
console.log(`已保存: ${outputPath}`);
