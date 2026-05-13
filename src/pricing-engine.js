/**
 * FacadeFix Pro - AI报价引擎
 * 基于工艺工法库 + 计价规则，自动生成精细化维修报价
 */

const fs = require('fs');
const path = require('path');

// ============ 配置 ============
const CRAFT_LIBRARY_DIR = path.join(__dirname, '..', '工艺工法库');
const PRICING_CONFIG_FILE = path.join(CRAFT_LIBRARY_DIR, '09-高空作业分级计价.json');
const GLASS_PROCUREMENT_FILE = path.join(CRAFT_LIBRARY_DIR, '11-玻璃采购周期与替代方案.json');

// ============ 工具函数 ============
function loadJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function loadAllCraftLibraries() {
  const files = fs.readdirSync(CRAFT_LIBRARY_DIR)
    .filter(f => f.endsWith('.json') && f !== '09-高空作业分级计价.json')
    .sort();
  
  const libraries = {};
  for (const file of files) {
    const data = loadJson(path.join(CRAFT_LIBRARY_DIR, file));
    libraries[data.category] = data;
  }
  return libraries;
}

function loadPricingConfig() {
  return loadJson(PRICING_CONFIG_FILE);
}

// ============ 核心计算逻辑 ============
class PricingEngine {
  constructor() {
    this.craftLibraries = loadAllCraftLibraries();
    this.pricingConfig = loadPricingConfig();
    this.glassProcurement = fs.existsSync(GLASS_PROCUREMENT_FILE) ? loadJson(GLASS_PROCUREMENT_FILE) : null;
  }

  /**
   * 确定高空作业等级
   */
  getHeightTier(buildingHeightM) {
    const tiers = this.pricingConfig.height_tiers;
    for (const tier of tiers) {
      const range = tier.height_range_m;
      if (range.includes('+')) {
        // 100+ 格式
        const min = parseInt(range);
        if (buildingHeightM >= min) return tier;
      } else {
        const [min, max] = range.split('-').map(Number);
        if (buildingHeightM >= min && buildingHeightM <= max) return tier;
      }
    }
    return tiers[0];
  }

  /**
   * 获取季节系数
   */
  getSeasonMultiplier(month) {
    const seasons = this.pricingConfig.seasonal_adjustment;
    for (const [name, config] of Object.entries(seasons)) {
      if (name === 'description') continue;
      if (config.months.includes(month)) {
        return { name, labor: config.labor_multiplier, duration: config.duration_multiplier };
      }
    }
    return { name: 'spring', labor: 1.0, duration: 1.0 };
  }

  /**
   * 获取地区系数
   */
  getRegionCoefficient(city) {
    const regions = this.pricingConfig.regional_coefficients.regions;
    const match = regions.find(r => city.includes(r.name) || r.name.includes(city));
    return match ? match.coefficient : 0.75; // 默认其他城市
  }

  /**
   * 计算单个子类别的直接成本
   */
  calculateSubcategoryCost(subcategory, quantity, unit, heightTier, season) {
    // 确定成本字段（不同子类可能有不同字段名）
    let totalCost = 0, laborCost = 0, materialCost = 0, equipmentCost = 0;
    
    const costPatterns = [
      { total: 'total_cost_per_meter_cny', labor: 'labor_cost_per_meter_cny', material: 'material_cost_per_meter_cny', equipment: 'equipment_cost_per_meter_cny' },
      { total: 'total_cost_per_sqm_cny', labor: 'labor_cost_per_sqm_cny', material: 'material_cost_per_sqm_cny', equipment: 'equipment_cost_per_sqm_cny' },
      { total: 'total_cost_per_m2_cny', labor: 'labor_cost_per_m2_cny', material: 'material_cost_per_m2_cny', equipment: 'equipment_cost_per_m2_cny' },
      { total: 'total_cost_per_panel_cny', labor: 'labor_cost_per_panel_cny', material: 'material_cost_per_panel_cny', equipment: 'equipment_cost_per_panel_cny' },
      { total: 'total_cost_per_repair_cny', labor: 'labor_cost_per_repair_cny', material: 'material_cost_per_repair_cny', equipment: 'equipment_cost_per_repair_cny' },
      { total: 'total_cost_per_detection_point_cny', labor: 'labor_cost_per_point_cny', material: 'material_cost_per_point_cny', equipment: 'equipment_cost_per_point_cny' },
      { total: 'total_cost_per_unit_cny', labor: 'labor_cost_per_unit_cny', material: 'material_cost_per_unit_cny', equipment: 'equipment_cost_per_unit_cny' }
    ];
    
    for (const pattern of costPatterns) {
      if (subcategory[pattern.total] !== undefined) {
        totalCost = subcategory[pattern.total];
        laborCost = subcategory[pattern.labor] || 0;
        materialCost = subcategory[pattern.material] || 0;
        equipmentCost = subcategory[pattern.equipment] || 0;
        break;
      }
    }

    // 应用高空系数到人工
    const heightMultiplier = heightTier.labor_multiplier;
    const adjustedLabor = laborCost * heightMultiplier;
    
    // 应用季节系数到人工
    const adjustedLaborSeason = adjustedLabor * season.labor;

    // 材料和设备暂不加季节系数（主要影响工效）
    let directCost = adjustedLaborSeason + materialCost + equipmentCost;
    
    // 如果拆分字段全为0但总成本有值，回退使用总成本
    if (directCost === 0 && totalCost > 0) {
      directCost = totalCost;
    }

    return {
      subcategory_id: subcategory.id,
      subcategory_name: subcategory.name,
      quantity,
      unit,
      base_cost: totalCost,
      labor_cost: laborCost,
      material_cost: materialCost,
      equipment_cost: equipmentCost,
      height_multiplier: heightMultiplier,
      season_multiplier: season.labor,
      adjusted_labor: adjustedLaborSeason,
      direct_cost: directCost,
      subtotal: directCost * quantity
    };
  }

  /**
   * 评估玻璃采购周期风险及附加成本
   */
  assessGlassProcurement(damages, urgencyLevel = 'standard') {
    if (!this.glassProcurement) return null;
    
    const glassItems = damages.filter(d => d.category === '玻璃类维修');
    if (glassItems.length === 0) return null;

    const procurementMatrix = this.glassProcurement.procurement_matrix;
    const strategies = this.glassProcurement.emergency_procurement_strategy;
    
    const assessments = [];
    let maxProcurementDays = 0;
    let totalUrgencyPremium = 0;

    for (const item of glassItems) {
      // 根据子类别ID匹配玻璃类型
      let glassType = '普通中空玻璃（白玻）';
      if (item.subcategory_id === 'GLASS-001') glassType = '普通中空玻璃（白玻）';
      else if (item.subcategory_id === 'GLASS-003') glassType = 'Low-E中空玻璃';
      else if (item.subcategory_id === 'GLASS-002') glassType = '普通中空玻璃（白玻）'; // 起雾修复通常用中空玻璃
      else if (item.subcategory_id === 'GLASS-004') glassType = '普通单片浮法玻璃'; // 贴膜用单片

      const matrixItem = procurementMatrix.find(p => p.glass_type.includes(glassType.split('（')[0])) || 
                         procurementMatrix.find(p => p.category === '半定制');
      
      if (matrixItem) {
        const cycleText = urgencyLevel === 'urgent_3_days' ? '1-3天' : 
                         urgencyLevel === 'urgent_7_days' ? '7-14天' : 
                         matrixItem.procurement_cycle_days.standard_size || matrixItem.procurement_cycle_days.tempered_only || '14-21天';
        
        const daysMatch = cycleText.match(/(\d+)-(\d+)/);
        const maxDays = daysMatch ? parseInt(daysMatch[2]) : 21;
        maxProcurementDays = Math.max(maxProcurementDays, maxDays);

        // 计算加急费
        let premiumRate = 0;
        if (urgencyLevel === 'urgent_3_days') premiumRate = 0.35; // 平均35%
        else if (urgencyLevel === 'urgent_7_days') premiumRate = 0.15; // 平均15%
        
        const itemMaterialCost = item.quantity * (matrixItem.price_range_cny_per_sqm ? 
          parseInt(Object.values(matrixItem.price_range_cny_per_sqm)[0].split('-')[0]) : 200);
        const urgencyCost = itemMaterialCost * premiumRate;
        totalUrgencyPremium += urgencyCost;

        assessments.push({
          subcategory_id: item.subcategory_id,
          glass_type: matrixItem.glass_type,
          procurement_cycle: cycleText,
          max_days: maxDays,
          reliability: matrixItem.reliability,
          urgency_premium: Math.round(urgencyCost),
          alternative_measures: matrixItem.alternative_measures || []
        });
      }
    }

    // 如果采购周期超过标准工期，计算延期导致的人工+设备租赁费增加
    const standardLeadTime = 7; // 标准7天
    let delayCost = 0;
    if (maxProcurementDays > standardLeadTime) {
      const delayDays = maxProcurementDays - standardLeadTime;
      // 估算：每天设备租赁费+人工待命费约 ¥800-1500
      const dailyDelayCost = 1200;
      delayCost = delayDays * dailyDelayCost;
    }

    return {
      has_glass_items: true,
      max_procurement_days: maxProcurementDays,
      standard_lead_time: standardLeadTime,
      delay_days: Math.max(0, maxProcurementDays - standardLeadTime),
      delay_cost: Math.round(delayCost),
      urgency_premium: Math.round(totalUrgencyPremium),
      total_procurement_impact: Math.round(totalUrgencyPremium + delayCost),
      urgency_level: urgencyLevel,
      assessments,
      risk_factors: this.glassProcurement.procurement_risk_factors || []
    };
  }

  /**
   * 主报价函数
   */
  generateQuote(projectInfo) {
    const {
      city = '北京',
      buildingHeight = 50,
      month = 5,
      damages = [],  // [{category, subcategory_id, quantity, unit}]
      urgencyLevel = 'standard'  // standard / urgent_7_days / urgent_3_days
    } = projectInfo;

    // 1. 获取计价参数
    const heightTier = this.getHeightTier(buildingHeight);
    const season = this.getSeasonMultiplier(month);
    const regionCoeff = this.getRegionCoefficient(city);

    console.log(`\n📊 计价参数:`);
    console.log(`  城市: ${city} (系数: ${regionCoeff})`);
    console.log(`  建筑高度: ${buildingHeight}m → ${heightTier.name} (系数: ${heightTier.labor_multiplier})`);
    console.log(`  月份: ${month}月 → ${season.name} (系数: ${season.labor})`);

    // 2. 匹配工艺并计算分项成本
    const items = [];
    let totalDirectCost = 0;

    for (const damage of damages) {
      const lib = this.craftLibraries[damage.category];
      if (!lib) {
        console.warn(`⚠️ 未找到工艺库: ${damage.category}`);
        continue;
      }

      const sub = lib.subcategories.find(s => s.id === damage.subcategory_id);
      if (!sub) {
        console.warn(`⚠️ 未找到子类: ${damage.subcategory_id}`);
        continue;
      }

      const cost = this.calculateSubcategoryCost(
        sub, damage.quantity, damage.unit, heightTier, season
      );
      
      // 应用地区系数
      cost.region_coefficient = regionCoeff;
      cost.subtotal_with_region = cost.subtotal * regionCoeff;
      
      items.push(cost);
      totalDirectCost += cost.subtotal_with_region;
    }

    // 3. 计算其他费用
    const otherCosts = this.pricingConfig.other_costs;
    const numWorkers = Math.ceil(totalDirectCost / 5000) + 1; // 估算工人数
    
    const insurance = {
      high_altitude: this.pricingConfig.insurance.high_altitude_accident_insurance_per_person_cny * numWorkers,
      third_party: totalDirectCost * this.pricingConfig.insurance.third_party_liability_insurance_rate
    };
    const totalInsurance = insurance.high_altitude + insurance.third_party;

    const tempFacilities = totalDirectCost * otherCosts.temporary_facilities_rate;
    const managementFee = totalDirectCost * otherCosts.management_fee_rate;
    const profit = totalDirectCost * otherCosts.profit_margin_rate;
    
    // 4. 计算玻璃采购周期影响
    const procurementImpact = this.assessGlassProcurement(damages, urgencyLevel);
    const procurementCost = procurementImpact ? procurementImpact.total_procurement_impact : 0;

    const subtotalBeforeTax = totalDirectCost + totalInsurance + tempFacilities + managementFee + profit + procurementCost;
    const tax = subtotalBeforeTax * otherCosts.tax_rate;
    const grandTotal = subtotalBeforeTax + tax;

    return {
      project_info: { city, buildingHeight, month, urgencyLevel },
      pricing_parameters: {
        height_tier: heightTier,
        season: season,
        region_coefficient: regionCoeff
      },
      procurement: procurementImpact,
      items,
      summary: {
        total_direct_cost: Math.round(totalDirectCost),
        insurance: {
          high_altitude: Math.round(insurance.high_altitude),
          third_party: Math.round(insurance.third_party),
          total: Math.round(totalInsurance)
        },
        temporary_facilities: Math.round(tempFacilities),
        management_fee: Math.round(managementFee),
        profit: Math.round(profit),
        procurement_impact: procurementCost,
        subtotal_before_tax: Math.round(subtotalBeforeTax),
        tax: Math.round(tax),
        grand_total: Math.round(grandTotal)
      }
    };
  }
}

// ============ 格式化输出 ============
function formatQuote(quote) {
  const lines = [];
  lines.push('='.repeat(60));
  lines.push('  FacadeFix Pro - AI智能报价单');
  lines.push('='.repeat(60));
  lines.push(`项目地点: ${quote.project_info.city}`);
  lines.push(`建筑高度: ${quote.project_info.buildingHeight}m`);
  lines.push(`施工月份: ${quote.project_info.month}月`);
  lines.push('-'.repeat(60));
  lines.push('计价参数:');
  lines.push(`  高空等级: ${quote.pricing_parameters.height_tier.name}`);
  lines.push(`  高空系数: ${quote.pricing_parameters.height_tier.labor_multiplier}`);
  lines.push(`  季节: ${quote.pricing_parameters.season.name} (系数: ${quote.pricing_parameters.season.labor})`);
  lines.push(`  地区系数: ${quote.pricing_parameters.region_coefficient}`);
  lines.push('-'.repeat(60));
  lines.push('分项报价:');
  
  for (const item of quote.items) {
    lines.push(`\n[${item.subcategory_id}] ${item.subcategory_name}`);
    lines.push(`  数量: ${item.quantity} ${item.unit}`);
    lines.push(`  基础单价: ¥${item.base_cost.toFixed(2)}/${item.unit}`);
    lines.push(`  ├─ 人工: ¥${item.labor_cost} × 高空${item.height_multiplier} × 季节${item.season_multiplier} = ¥${item.adjusted_labor.toFixed(2)}`);
    lines.push(`  ├─ 材料: ¥${item.material_cost}`);
    lines.push(`  ├─ 设备: ¥${item.equipment_cost}`);
    lines.push(`  ├─ 直接成本: ¥${item.direct_cost.toFixed(2)}`);
    lines.push(`  └─ 小计(×地区${item.region_coefficient}): ¥${item.subtotal_with_region.toFixed(2)}`);
  }
  
  lines.push('\n' + '='.repeat(60));
  lines.push('费用汇总:');
  lines.push(`  直接成本合计:           ¥${quote.summary.total_direct_cost.toLocaleString()}`);
  lines.push(`  ├─ 其中保险(高空意外):  ¥${quote.summary.insurance.high_altitude.toLocaleString()}`);
  lines.push(`  ├─ 其中保险(第三者责任): ¥${quote.summary.insurance.third_party.toLocaleString()}`);
  lines.push(`  临时设施费:             ¥${quote.summary.temporary_facilities.toLocaleString()}`);
  lines.push(`  管理费:                 ¥${quote.summary.management_fee.toLocaleString()}`);
  lines.push(`  利润:                   ¥${quote.summary.profit.toLocaleString()}`);
  
  // 玻璃采购周期影响
  if (quote.procurement && quote.procurement.has_glass_items) {
    lines.push('-'.repeat(60));
    lines.push('玻璃采购周期影响:');
    lines.push(`  最长采购周期:           ${quote.procurement.max_procurement_days}天`);
    lines.push(`  标准工期:               ${quote.procurement.standard_lead_time}天`);
    if (quote.procurement.delay_days > 0) {
      lines.push(`  延期天数:               ${quote.procurement.delay_days}天`);
      lines.push(`  延期成本(人工+设备):    ¥${quote.procurement.delay_cost.toLocaleString()}`);
    }
    if (quote.procurement.urgency_premium > 0) {
      lines.push(`  加急采购溢价:           ¥${quote.procurement.urgency_premium.toLocaleString()}`);
    }
    lines.push(`  采购影响合计:           ¥${quote.summary.procurement_impact.toLocaleString()}`);
    
    // 风险提示
    const highRiskItems = quote.procurement.assessments.filter(a => a.reliability === '低' || a.reliability === '极低');
    if (highRiskItems.length > 0) {
      lines.push(`  ⚠️ 高风险玻璃类型:`);
      for (const item of highRiskItems) {
        lines.push(`     - ${item.glass_type}: ${item.procurement_cycle}`);
      }
    }
  }
  
  lines.push(`  税前小计:               ¥${quote.summary.subtotal_before_tax.toLocaleString()}`);
  lines.push(`  税金(9%):               ¥${quote.summary.tax.toLocaleString()}`);
  lines.push('='.repeat(60));
  lines.push(`  💰 总报价: ¥${quote.summary.grand_total.toLocaleString()}`);
  lines.push('='.repeat(60));
  
  return lines.join('\n');
}

// ============ 导出 ============
module.exports = { PricingEngine, formatQuote };

// CLI运行
if (require.main === module) {
  const engine = new PricingEngine();
  
  // Demo: 模拟华融大厦维修项目（标准工期）
  const demoProject = {
    city: '北京',
    buildingHeight: 120,
    month: 5,
    urgencyLevel: 'standard',
    damages: [
      { category: '密封胶类维修', subcategory_id: 'SEAL-001', quantity: 850, unit: 'm' },
      { category: '玻璃类维修', subcategory_id: 'GLASS-001', quantity: 12, unit: '块' },
      { category: '金属框架类维修', subcategory_id: 'FRAME-001', quantity: 45, unit: 'm' },
      { category: '结构与设备类维修', subcategory_id: 'STRUCT-001', quantity: 8, unit: '扇' },
      { category: '结构胶安全类维修', subcategory_id: 'STRUCT-SEAL-001', quantity: 180, unit: '点' },
      { category: '防火封堵类维修', subcategory_id: 'FIRE-001', quantity: 320, unit: 'm' },
      { category: '石材/金属板类维修', subcategory_id: 'PANEL-001', quantity: 200, unit: '㎡' },
      { category: '特殊维修', subcategory_id: 'SPECIAL-003', quantity: 18000, unit: '㎡' }
    ]
  };

  console.log('\n🏗️  Demo项目: 华融大厦幕墙维修（标准工期）');
  const quote = engine.generateQuote(demoProject);
  console.log(formatQuote(quote));
  
  // 加急报价对比
  console.log('\n\n' + '='.repeat(60));
  console.log('  加急报价对比（7天到货）');
  console.log('='.repeat(60));
  const urgentProject = { ...demoProject, urgencyLevel: 'urgent_7_days' };
  const urgentQuote = engine.generateQuote(urgentProject);
  const diff = urgentQuote.summary.grand_total - quote.summary.grand_total;
  console.log(`标准报价: ¥${quote.summary.grand_total.toLocaleString()}`);
  console.log(`加急报价: ¥${urgentQuote.summary.grand_total.toLocaleString()}`);
  console.log(`差额: +¥${diff.toLocaleString()} (${(diff/quote.summary.grand_total*100).toFixed(1)}%)`);
  
  // 输出JSON便于程序调用
  console.log('\n📦 JSON输出 (前3项):');
  console.log(JSON.stringify({
    project_info: quote.project_info,
    summary: quote.summary,
    items: quote.items.slice(0, 3).map(i => ({
      id: i.subcategory_id,
      name: i.subcategory_name,
      quantity: i.quantity,
      unit: i.unit,
      unit_price: Math.round(i.direct_cost),
      subtotal: Math.round(i.subtotal_with_region)
    }))
  }, null, 2));
}
