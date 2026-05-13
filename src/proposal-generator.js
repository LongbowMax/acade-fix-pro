/**
 * FacadeFix Pro - 方案生成引擎
 * 基于工艺工法库 + 勘查记录，自动生成完整维修方案报告
 */

const fs = require('fs');
const path = require('path');
const { PricingEngine } = require('./pricing-engine');

// ============ 配置 ============
const CRAFT_LIBRARY_DIR = path.join(__dirname, '..', '工艺工法库');
const ENV_ASSESSMENT_FILE = path.join(CRAFT_LIBRARY_DIR, '10-维修环境条件评估.json');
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

// ============ 方案生成器 ============
class ProposalGenerator {
  constructor() {
    this.craftLibraries = loadAllCraftLibraries();
    this.pricingEngine = new PricingEngine();
    this.envAssessment = fs.existsSync(ENV_ASSESSMENT_FILE) ? loadJson(ENV_ASSESSMENT_FILE) : null;
    this.glassProcurement = fs.existsSync(GLASS_PROCUREMENT_FILE) ? loadJson(GLASS_PROCUREMENT_FILE) : null;
  }

  /**
   * 生成完整维修方案
   */
  generate(projectInfo, inspectionRecords) {
    // 1. 环境条件评估（前置检查）
    const envAssessment = this.assessEnvironment(projectInfo);
    
    // 2. 匹配工艺工法
    const matchedMethods = this.matchMethods(inspectionRecords);
    
    // 3. 生成施工方案
    const constructionPlan = this.buildConstructionPlan(matchedMethods, inspectionRecords);
    
    // 4. 计算预算（含玻璃采购周期，传入勘查记录解析工程量）
    const quote = this.calculateQuote(projectInfo, matchedMethods, inspectionRecords);
    
    // 5. 生成材料清单
    const materialList = this.buildMaterialList(matchedMethods);
    
    // 6. 生成进度计划（含采购周期）
    const schedule = this.buildSchedule(constructionPlan, quote);
    
    // 7. 生成报告
    return this.buildReport(projectInfo, inspectionRecords, matchedMethods, 
      constructionPlan, materialList, schedule, quote, envAssessment);
  }

  /**
   * 环境条件评估
   */
  assessEnvironment(projectInfo) {
    if (!this.envAssessment) return null;
    
    const result = {
      assessed: true,
      buildingHeight: projectInfo.buildingHeight,
      modules: []
    };
    
    // 根据建筑高度推荐设备
    const height = projectInfo.buildingHeight || 0;
    let equipmentRec = '';
    if (height <= 30) equipmentRec = '吊篮为主，脚手架辅助';
    else if (height <= 60) equipmentRec = '吊篮为主，绳降补充盲区';
    else if (height <= 100) equipmentRec = '优先利用自带擦窗机，不足部分用吊篮';
    else equipmentRec = '自带擦窗机为主，特种吊篮/专业高空作业团队';
    
    result.modules.push({
      module: '高空作业设备可达性',
      recommendation: equipmentRec,
      risk_level: height > 100 ? '高' : height > 60 ? '中' : '低'
    });
    
    // 城市气象参考
    const city = projectInfo.city || '北京';
    const cityData = this.envAssessment.assessment_modules
      .find(m => m.module_id === 'ENV-04')?.checklist
      .find(c => c.item_id === 'ENV-04-05')?.reference_data;
    
    if (cityData && cityData[city.toLowerCase()]) {
      const data = cityData[city.toLowerCase()];
      result.modules.push({
        module: '气象与施工窗口期',
        optimal_months: data.optimal_months,
        effective_work_days: data.effective_work_days_per_month,
        notes: data.notes
      });
    }
    
    return result;
  }

  /**
   * 匹配工艺工法
   */
  matchMethods(records) {
    const matched = [];
    
    for (const record of records) {
      for (const damage of record.damages) {
        // 在工艺库中查找匹配的子类
        let found = false;
        for (const [category, lib] of Object.entries(this.craftLibraries)) {
          const sub = lib.subcategories.find(s => s.id === damage.id);
          if (sub) {
            matched.push({
              recordId: record.id,
              location: `${record.floor} ${record.elevation} ${record.location || ''}`,
              severity: record.severity,
              category: category,
              ...sub
            });
            found = true;
            break;
          }
        }
        
        if (!found) {
          console.warn(`⚠️ 未找到匹配工法: ${damage.id} ${damage.name}`);
        }
      }
    }
    
    return matched;
  }

  /**
   * 生成施工方案
   */
  buildConstructionPlan(methods, records) {
    // 按工艺类别分组
    const grouped = {};
    for (const m of methods) {
      if (!grouped[m.category]) grouped[m.category] = [];
      grouped[m.category].push(m);
    }

    // 按施工逻辑排序（安全优先）
    const priorityOrder = [
      '结构胶安全类维修',   // 最高优先级
      '结构与设备类维修',
      '玻璃类维修',
      '密封胶类维修',
      '防火封堵类维修',
      '金属框架类维修',
      '石材/金属板类维修',
      '特殊维修'
    ];

    const sortedCategories = Object.keys(grouped).sort((a, b) => {
      const idxA = priorityOrder.indexOf(a);
      const idxB = priorityOrder.indexOf(b);
      return (idxA === -1 ? 999 : idxA) - (idxB === -1 ? 999 : idxB);
    });

    return sortedCategories.map(category => ({
      category,
      methods: grouped[category],
      // 合并相同工法的记录
      consolidated: this.consolidateMethods(grouped[category])
    }));
  }

  consolidateMethods(methods) {
    const map = new Map();
    for (const m of methods) {
      if (!map.has(m.id)) {
        map.set(m.id, { ...m, locations: [], count: 0 });
      }
      const item = map.get(m.id);
      item.locations.push(m.location);
      item.count++;
    }
    return Array.from(map.values());
  }

  /**
   * 解析工程量字符串（如"约350米" → {value: 350, unit: 'm'}
   */
  parseQuantity(qtyStr) {
    if (!qtyStr || typeof qtyStr !== 'string') return { value: 1, unit: '处' };
    
    // 提取数字（支持整数和小数）
    const numMatch = qtyStr.match(/(\d+(?:\.\d+)?)/);
    const value = numMatch ? parseFloat(numMatch[1]) : 1;
    
    // 推断单位
    let unit = '处';
    const str = qtyStr.toLowerCase();
    if (str.includes('米') || str.includes('m')) unit = 'm';
    else if (str.includes('㎡') || str.includes('平方') || str.includes('m2')) unit = '㎡';
    else if (str.includes('块') || str.includes('扇') || str.includes('panel')) unit = '块/扇';
    else if (str.includes('点') || str.includes('处') || str.includes('个')) unit = '处';
    else if (str.includes('吨') || str.includes('t')) unit = '吨';
    else if (str.includes('升') || str.includes('l')) unit = '升';
    
    return { value, unit };
  }

  /**
   * 获取工法默认单位
   */
  getMethodDefaultUnit(method) {
    if (method.total_cost_per_meter_cny !== undefined) return 'm';
    if (method.total_cost_per_sqm_cny !== undefined) return '㎡';
    if (method.total_cost_per_m2_cny !== undefined) return '㎡';
    if (method.total_cost_per_panel_cny !== undefined) return '块/扇';
    if (method.total_cost_per_repair_cny !== undefined) return '处';
    if (method.total_cost_per_unit_cny !== undefined) return '处';
    if (method.total_cost_per_detection_point_cny !== undefined) return '处';
    return '处';
  }

  /**
   * 计算预算
   * 现在从勘查记录的 quantity 字段解析实际工程量
   */
  calculateQuote(projectInfo, methods, inspectionRecords) {
    const damages = [];
    const methodMap = new Map();
    
    // 第一步：建立工法ID→勘查记录的映射，累加工程量
    for (const record of inspectionRecords) {
      const parsedQty = this.parseQuantity(record.quantity);
      
      for (const damage of record.damages) {
        const method = methods.find(m => m.id === damage.id);
        if (!method) continue;
        
        if (!methodMap.has(damage.id)) {
          methodMap.set(damage.id, {
            category: method.category,
            subcategory_id: damage.id,
            quantity: 0,
            unit: this.getMethodDefaultUnit(method)
          });
        }
        
        const item = methodMap.get(damage.id);
        
        // 如果用户提供的单位与工法默认单位匹配，直接使用
        // 否则按记录数累加（每处1个单位）
        const userUnit = parsedQty.unit;
        const defaultUnit = item.unit;
        
        // 单位匹配规则
        const unitCompatible = (
          (userUnit === 'm' && defaultUnit === 'm') ||
          (userUnit === '㎡' && defaultUnit === '㎡') ||
          (userUnit === '块/扇' && defaultUnit === '块/扇') ||
          (userUnit === '处' && defaultUnit === '处') ||
          (userUnit === '处' && defaultUnit === '块/扇') // 块/扇也可以用"处"表示
        );
        
        if (unitCompatible && parsedQty.value > 0) {
          // 使用用户提供的工程量
          item.quantity += parsedQty.value;
        } else {
          // 单位不匹配或无法解析，按记录数估算
          // 对于线性工程（米）默认每处3米，面积默认每处2㎡
          if (defaultUnit === 'm') item.quantity += 3;
          else if (defaultUnit === '㎡') item.quantity += 2;
          else item.quantity += 1;
        }
      }
    }
    
    // 如果没有解析到任何工程量，回退到旧逻辑
    if (methodMap.size === 0) {
      for (const m of methods) {
        if (!methodMap.has(m.id)) {
          methodMap.set(m.id, {
            category: m.category,
            subcategory_id: m.id,
            quantity: 1,
            unit: this.getMethodDefaultUnit(m)
          });
        } else {
          methodMap.get(m.id).quantity += 1;
        }
      }
    }

    return this.pricingEngine.generateQuote({
      ...projectInfo,
      damages: Array.from(methodMap.values())
    });
  }

  /**
   * 生成材料清单
   */
  buildMaterialList(methods) {
    const materials = new Map();
    
    for (const m of methods) {
      if (m.process_steps) {
        for (const step of m.process_steps) {
          if (step.materials) {
            const mats = Array.isArray(step.materials) 
              ? step.materials 
              : [step.materials];
            
            for (const mat of mats) {
              const key = mat.name;
              if (!materials.has(key)) {
                materials.set(key, {
                  name: mat.name,
                  spec: mat.spec || '',
                  unit: mat.unit || '个',
                  unitPrice: mat.unit_price_cny || 0,
                  quantity: 0,
                  brands: mat.brand_examples || []
                });
              }
              materials.get(key).quantity += 1;
            }
          }
        }
      }
    }
    
    return Array.from(materials.values());
  }

  /**
   * 生成进度计划
   */
  buildSchedule(constructionPlan, quote) {
    const schedule = [];
    let dayOffset = 0;
    
    // 如果存在玻璃采购周期影响，前置采购阶段
    const procurementDays = quote?.procurement?.max_procurement_days || 0;
    if (procurementDays > 0) {
      schedule.push({
        phase: '材料采购与准备',
        startDay: 1,
        endDay: procurementDays,
        duration: procurementDays,
        methods: ['玻璃及材料下单', '供应商确认', '材料进场检验'],
        description: `玻璃采购周期${procurementDays}天，需提前下单`
      });
      dayOffset = procurementDays;
    }
    
    for (const phase of constructionPlan) {
      const category = phase.category;
      const methods = phase.consolidated;
      
      // 估算工期
      let durationDays = 0;
      for (const m of methods) {
        const stepHours = m.process_steps 
          ? m.process_steps.reduce((sum, s) => sum + (s.duration_hours || 0), 0)
          : 8;
        const days = Math.ceil(stepHours * m.count / 8); // 每天8小时
        durationDays += Math.max(days, 1);
      }
      
      schedule.push({
        phase: category,
        startDay: dayOffset + 1,
        endDay: dayOffset + durationDays,
        duration: durationDays,
        methods: methods.map(m => m.name),
        description: this.getPhaseDescription(category)
      });
      
      dayOffset += durationDays;
    }
    
    return { totalDays: dayOffset, phases: schedule };
  }

  getPhaseDescription(category) {
    const descriptions = {
      '结构胶安全类维修': '结构安全检测与修复，优先处理以防止玻璃坠落风险',
      '结构与设备类维修': '开启扇、防雷系统、龙骨等结构性维修',
      '玻璃类维修': '玻璃更换、起雾修复、镀膜修复',
      '密封胶类维修': '密封胶清除与重新施打，解决漏水问题',
      '防火封堵类维修': '防火封堵系统检测与修复，确保消防安全',
      '金属框架类维修': '铝型材防腐、连接件更换、防水修复',
      '石材/金属板类维修': '石材清洗、空鼓修复、金属板涂层翻新',
      '特殊维修': '清洗保养、节能改造、灾后修复'
    };
    return descriptions[category] || '维修施工';
  }

  /**
   * 生成报告
   */
  buildReport(projectInfo, records, methods, plan, materials, schedule, quote, envAssessment) {
    const now = new Date();
    const reportDate = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
    
    // 统计
    const severityCount = { minor: 0, moderate: 0, severe: 0, critical: 0 };
    for (const r of records) {
      severityCount[r.severity] = (severityCount[r.severity] || 0) + 1;
    }
    
    return {
      metadata: {
        title: `${projectInfo.projectName || '幕墙维修'}方案报告`,
        reportDate,
        version: '1.0',
        generator: 'FacadeFix Pro AI方案引擎'
      },
      project: projectInfo,
      inspection: {
        totalRecords: records.length,
        severityDistribution: severityCount,
        records: records.map(r => ({
          location: `${r.floor} ${r.elevation}`,
          damages: r.damages.map(d => d.name),
          severity: r.severity,
          quantity: r.quantity,
          note: r.note
        }))
      },
      constructionPlan: plan,
      schedule,
      materials: {
        totalItems: materials.length,
        items: materials
      },
      budget: quote,
      envAssessment,
      qualityStandards: this.extractQualityStandards(methods),
      safetyRequirements: this.extractSafetyRequirements(methods)
    };
  }

  extractQualityStandards(methods) {
    const standards = new Set();
    for (const m of methods) {
      if (m.quality_standards) {
        m.quality_standards.forEach(s => standards.add(s));
      }
    }
    return Array.from(standards);
  }

  extractSafetyRequirements(methods) {
    const requirements = new Set();
    for (const m of methods) {
      if (m.safety_requirements) {
        m.safety_requirements.forEach(r => requirements.add(r));
      }
    }
    return Array.from(requirements);
  }
}

// ============ Markdown 格式化输出 ============
function formatReportToMarkdown(report) {
  const lines = [];
  const p = report.project;
  const b = report.budget;
  
  // 封面
  lines.push(`# ${report.metadata.title}`);
  lines.push('');
  lines.push(`**报告编号**: FFP-${Date.now().toString(36).toUpperCase()}`);
  lines.push(`**生成日期**: ${report.metadata.reportDate}`);
  lines.push(`**生成工具**: ${report.metadata.generator}`);
  lines.push('');
  lines.push('---');
  lines.push('');

  // 1. 工程概况
  lines.push('## 一、工程概况');
  lines.push('');
  lines.push('| 项目 | 内容 |');
  lines.push('|------|------|');
  lines.push(`| 项目名称 | ${p.projectName || '未命名'} |`);
  lines.push(`| 项目地点 | ${p.city || '未指定'} |`);
  lines.push(`| 建筑高度 | ${p.buildingHeight || '未指定'}m |`);
  lines.push(`| 幕墙面积 | ${(p.curtainArea || 0).toLocaleString()}㎡ |`);
  lines.push(`| 幕墙类型 | ${p.curtainType || '未指定'} |`);
  lines.push(`| 建筑年龄 | ${p.buildingAge ? new Date().getFullYear() - p.buildingAge + '年' : '未指定'} |`);
  lines.push('');

  // 2. 现场勘查情况
  lines.push('## 二、现场勘查情况');
  lines.push('');
  lines.push(`本次勘查共发现 **${report.inspection.totalRecords}** 处问题点位，严重程度分布如下：`);
  lines.push('');
  lines.push('| 严重程度 | 数量 |');
  lines.push('|----------|------|');
  const sevLabels = { minor: '⚪ 轻微', moderate: '🟡 一般', severe: '🔴 严重', critical: '⭕ 危急' };
  for (const [sev, count] of Object.entries(report.inspection.severityDistribution)) {
    if (count > 0) {
      lines.push(`| ${sevLabels[sev] || sev} | ${count} |`);
    }
  }
  lines.push('');
  
  lines.push('### 勘查记录明细');
  lines.push('');
  for (let i = 0; i < report.inspection.records.length; i++) {
    const r = report.inspection.records[i];
    lines.push(`**记录 ${i + 1}**: ${r.location}`);
    lines.push(`- 病害类型: ${r.damages.join('、')}`);
    lines.push(`- 严重程度: ${sevLabels[r.severity] || r.severity}`);
    if (r.note) lines.push(`- 备注: ${r.note}`);
    lines.push('');
  }

  // 3. 维修内容
  lines.push('## 三、维修内容');
  lines.push('');
  for (const phase of report.constructionPlan) {
    lines.push(`### ${phase.category}`);
    lines.push('');
    for (const m of phase.consolidated) {
      lines.push(`#### ${m.name} (${m.id})`);
      lines.push(`- 涉及点位: ${m.count} 处`);
      lines.push(`- 位置分布: ${m.locations.slice(0, 5).join('、')}${m.locations.length > 5 ? ' 等' : ''}`);
      lines.push(`- 难度等级: ${m.difficulty || '中'}`);
      if (m.ai_notes) lines.push(`- AI建议: ${m.ai_notes}`);
      lines.push('');
      
      if (m.process_steps) {
        lines.push('**施工工序**:');
        lines.push('');
        lines.push('| 步骤 | 工序 | 说明 | 工时 |');
        lines.push('|------|------|------|------|');
        for (const step of m.process_steps) {
          lines.push(`| ${step.step} | ${step.action} | ${step.details?.substring(0, 50) || ''}... | ${step.duration_hours}h |`);
        }
        lines.push('');
      }
    }
  }

  // 4. 施工进度计划
  lines.push('## 四、施工进度计划');
  lines.push('');
  lines.push(`**总工期**: ${report.schedule.totalDays} 日历天`);
  lines.push('');
  lines.push('| 阶段 | 开始 | 结束 | 工期 | 内容 |');
  lines.push('|------|------|------|------|------|');
  for (const phase of report.schedule.phases) {
    lines.push(`| ${phase.phase} | 第${phase.startDay}天 | 第${phase.endDay}天 | ${phase.duration}天 | ${phase.description} |`);
  }
  lines.push('');

  // 5. 材料清单
  lines.push('## 五、主要材料清单');
  lines.push('');
  lines.push('| 序号 | 材料名称 | 规格 | 单位 | 单价(元) |');
  lines.push('|------|----------|------|------|----------|');
  for (let i = 0; i < report.materials.items.length; i++) {
    const m = report.materials.items[i];
    lines.push(`| ${i + 1} | ${m.name} | ${m.spec || '-'} | ${m.unit} | ${m.unitPrice} |`);
  }
  lines.push('');

  // 环境评估
  if (report.envAssessment && report.envAssessment.assessed) {
    lines.push('## 六、施工环境评估');
    lines.push('');
    for (const mod of report.envAssessment.modules) {
      lines.push(`### ${mod.module}`);
      if (mod.recommendation) {
        lines.push(`- 设备推荐: ${mod.recommendation}`);
        lines.push(`- 风险等级: ${mod.risk_level}`);
      }
      if (mod.optimal_months) {
        lines.push(`- 最佳施工月份: ${mod.optimal_months.join('、')}月`);
        lines.push(`- 月均有效施工天数: ${mod.effective_work_days}天`);
        lines.push(`- 备注: ${mod.notes}`);
      }
      lines.push('');
    }
    lines.push('');
  }

  // 7. 预算报价
  lines.push('## 七、预算报价');
  lines.push('');
  lines.push('### 计价参数');
  lines.push('');
  lines.push(`- 建筑高度: ${p.buildingHeight || 0}m → ${b.pricing_parameters?.height_tier?.name || '未计算'}`);
  lines.push(`- 地区系数: ${b.pricing_parameters?.region_coefficient || 1}`);
  lines.push(`- 季节系数: ${b.pricing_parameters?.season?.name || '未计算'} (×${b.pricing_parameters?.season?.labor || 1})`);
  lines.push('');
  
  // 玻璃采购周期提示
  if (b.procurement && b.procurement.has_glass_items) {
    lines.push('### 玻璃采购周期');
    lines.push('');
    lines.push(`- 最长采购周期: ${b.procurement.max_procurement_days}天`);
    lines.push(`- 标准工期: ${b.procurement.standard_lead_time}天`);
    if (b.procurement.delay_days > 0) {
      lines.push(`- 延期天数: ${b.procurement.delay_days}天`);
      lines.push(`- 延期成本: ¥${b.procurement.delay_cost.toLocaleString()}`);
    }
    lines.push('');
    
    const highRiskItems = b.procurement.assessments.filter(a => a.reliability === '低' || a.reliability === '极低');
    if (highRiskItems.length > 0) {
      lines.push('**⚠️ 高风险玻璃类型:**');
      for (const item of highRiskItems) {
        lines.push(`- ${item.glass_type}: ${item.procurement_cycle}`);
      }
      lines.push('');
    }
  }
  
  lines.push('### 费用汇总');
  lines.push('');
  lines.push('| 费用项目 | 金额(元) |');
  lines.push('|----------|----------|');
  lines.push(`| 直接成本 | ${(b.summary?.total_direct_cost || 0).toLocaleString()} |`);
  lines.push(`| 保险费用 | ${(b.summary?.insurance?.total || 0).toLocaleString()} |`);
  lines.push(`| 临时设施费 | ${(b.summary?.temporary_facilities || 0).toLocaleString()} |`);
  lines.push(`| 管理费 | ${(b.summary?.management_fee || 0).toLocaleString()} |`);
  lines.push(`| 利润 | ${(b.summary?.profit || 0).toLocaleString()} |`);
  if (b.summary?.procurement_impact > 0) {
    lines.push(`| 采购周期影响 | ${b.summary.procurement_impact.toLocaleString()} |`);
  }
  lines.push(`| 税金(9%) | ${(b.summary?.tax || 0).toLocaleString()} |`);
  lines.push(`| **总报价** | **${(b.summary?.grand_total || 0).toLocaleString()}** |`);
  lines.push('');

  // 8. 质量标准
  lines.push('## 八、质量标准');
  lines.push('');
  for (const std of report.qualityStandards) {
    lines.push(`- ${std}`);
  }
  lines.push('');

  // 9. 安全要求
  lines.push('## 九、安全文明施工');
  lines.push('');
  for (const req of report.safetyRequirements) {
    lines.push(`- ${req}`);
  }
  lines.push('');
  lines.push('**通用安全措施**:');
  lines.push('- 所有高空作业人员必须持有《高处作业证》');
  lines.push('- 施工区域下方设置双层防护网及警戒区');
  lines.push('- 每日班前会进行安全技术交底');
  lines.push('- 恶劣天气（大风/暴雨）禁止室外作业');
  lines.push('');

  // 10. 附录
  lines.push('## 十、附录');
  lines.push('');
  lines.push('### 免责声明');
  lines.push('');
  lines.push('1. 本方案基于现场勘查数据和工艺工法库自动生成，实际施工以现场条件为准；');
  lines.push('2. 隐蔽工程需在施工前进行专项检测；');
  lines.push('3. 结构安全类维修（结构胶、龙骨等）需由具备资质的专业单位施工；');
  lines.push('4. 报价为AI估算，最终价格以实际结算为准。');
  lines.push('');

  return lines.join('\n');
}

// ============ 导出 ============
module.exports = { ProposalGenerator, formatReportToMarkdown };

// CLI运行
if (require.main === module) {
  const generator = new ProposalGenerator();
  
  // Demo: 生成华融大厦维修方案
  const demoProject = {
    projectName: '华融大厦幕墙维修工程',
    city: '北京',
    buildingHeight: 120,
    curtainArea: 18000,
    curtainType: '明框玻璃幕墙',
    buildingAge: 2008,
    month: 5
  };

  const demoRecords = [
    {
      id: 1,
      floor: '20-30F',
      elevation: '南立面',
      location: '第15-20块玻璃间',
      damages: [
        { id: 'SEAL-001', name: '密封胶老化/开裂' },
        { id: 'GLASS-001', name: '中空玻璃起雾/破裂' }
      ],
      severity: 'moderate',
      quantity: '约25米',
      note: '密封胶明显龟裂，部分玻璃有水雾'
    },
    {
      id: 2,
      floor: '10-20F',
      elevation: '东立面',
      location: '转角区域',
      damages: [
        { id: 'STRUCT-SEAL-001', name: '结构胶脱胶' }
      ],
      severity: 'critical',
      quantity: '3处',
      note: '隐框幕墙结构胶局部脱胶，有坠落风险'
    },
    {
      id: 3,
      floor: '1-5F',
      elevation: '北立面',
      location: '裙楼区域',
      damages: [
        { id: 'FRAME-001', name: '铝型材腐蚀' },
        { id: 'PANEL-001', name: '石材泛碱/污染' }
      ],
      severity: 'moderate',
      quantity: '约15米/约50㎡',
      note: '铝型材涂层剥落，石材有明显水斑'
    }
  ];

  console.log('\n🏗️  Demo: 华融大厦幕墙维修方案');
  const report = generator.generate(demoProject, demoRecords);
  const md = formatReportToMarkdown(report);
  
  // 保存文件
  const outputPath = path.join(__dirname, '..', 'demo-项目', 'DEMO-维修方案报告-v2.md');
  fs.writeFileSync(outputPath, md, 'utf-8');
  
  console.log('\n✅ 方案报告已生成:');
  console.log(`   文件: ${outputPath}`);
  console.log(`   勘查记录: ${report.inspection.totalRecords} 条`);
  console.log(`   匹配工法: ${report.constructionPlan.length} 类`);
  console.log(`   总工期: ${report.schedule.totalDays} 天`);
  console.log(`   总报价: ¥${(report.budget.summary?.grand_total || 0).toLocaleString()}`);
  console.log(`\n📄 报告预览 (前50行):\n`);
  console.log(md.split('\n').slice(0, 50).join('\n'));
}
