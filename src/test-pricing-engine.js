const { PricingEngine, formatQuote } = require('./pricing-engine');

const engine = new PricingEngine();

// 同一维修项目，不同条件下的报价对比
const baseDamages = [
  { category: '密封胶类维修', subcategory_id: 'SEAL-001', quantity: 500, unit: 'm' },
  { category: '玻璃类维修', subcategory_id: 'GLASS-001', quantity: 5, unit: '块' }
];

const scenarios = [
  { name: '北京夏季-30m建筑', city: '北京', buildingHeight: 30, month: 7 },
  { name: '北京冬季-30m建筑', city: '北京', buildingHeight: 30, month: 1 },
  { name: '北京春季-120m建筑', city: '北京', buildingHeight: 120, month: 5 },
  { name: '成都夏季-120m建筑', city: '成都', buildingHeight: 120, month: 7 }
];

console.log('═'.repeat(70));
console.log('  FacadeFix Pro - AI报价引擎 多场景对比测试');
console.log('═'.repeat(70));

const results = [];
for (const s of scenarios) {
  const quote = engine.generateQuote({
    city: s.city,
    buildingHeight: s.buildingHeight,
    month: s.month,
    damages: baseDamages
  });
  
  results.push({
    name: s.name,
    total: quote.summary.grand_total,
    direct: quote.summary.total_direct_cost,
    heightTier: quote.pricing_parameters.height_tier.name,
    heightMult: quote.pricing_parameters.height_tier.labor_multiplier,
    seasonMult: quote.pricing_parameters.season.labor,
    regionCoeff: quote.pricing_parameters.region_coefficient
  });
  
  console.log(`\n📍 ${s.name}`);
  console.log(`   高空: ${quote.pricing_parameters.height_tier.name} (×${quote.pricing_parameters.height_tier.labor_multiplier})`);
  console.log(`   季节: ${quote.pricing_parameters.season.name} (×${quote.pricing_parameters.season.labor})`);
  console.log(`   地区: ${quote.pricing_parameters.region_coefficient}`);
  console.log(`   💰 总报价: ¥${quote.summary.grand_total.toLocaleString()}`);
}

console.log('\n' + '═'.repeat(70));
console.log('对比分析:');
const base = results[0];
for (let i = 1; i < results.length; i++) {
  const diff = results[i].total - base.total;
  const pct = ((diff / base.total) * 100).toFixed(1);
  console.log(`  ${results[i].name} vs ${base.name}: ${diff >= 0 ? '+' : ''}¥${diff.toLocaleString()} (${pct}%)`);
}
console.log('═'.repeat(70));

// 测试极限情况
console.log('\n🧪 边界测试:');
try {
  const invalid = engine.generateQuote({ city: '北京', buildingHeight: 5, month: 5, damages: [] });
  console.log('  ✅ 空维修项: 报价 ¥' + invalid.summary.grand_total);
} catch (e) {
  console.log('  ❌ 空维修项失败:', e.message);
}

const lowHeight = engine.generateQuote({ city: '北京', buildingHeight: 15, month: 5, damages: baseDamages });
console.log(`  ✅ 15m建筑(一级高空): 报价 ¥${lowHeight.summary.grand_total.toLocaleString()}`);

const veryHigh = engine.generateQuote({ city: '上海', buildingHeight: 200, month: 12, damages: baseDamages });
console.log(`  ✅ 200m建筑(特级高空+冬季+上海): 报价 ¥${veryHigh.summary.grand_total.toLocaleString()}`);
