/**
 * FacadeFix Pro - 复杂项目演示
 * 上海中心大厦级别的大型幕墙维修项目
 */

const { ProposalGenerator, formatReportToMarkdown } = require('./proposal-generator');
const fs = require('fs');
const path = require('path');

const generator = new ProposalGenerator();

// ============ 复杂项目：上海环球金融中心 ============
const complexProject = {
  projectName: '上海环球金融中心幕墙综合维修工程',
  city: '上海',
  buildingHeight: 492,
  curtainArea: 120000,
  curtainType: '隐框玻璃幕墙',
  buildingAge: 2008,
  month: 5,
  urgencyLevel: 'standard',
  client: '上海环球金融中心有限公司',
  address: '浦东新区世纪大道100号'
};

// 创建大量复杂的勘查记录
const complexRecords = [
  // 屋顶层 - 设备层问题
  {
    id: 1,
    floor: '屋顶/设备层',
    elevation: '东立面',
    location: '屋面擦窗机轨道周边',
    damages: [
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'FRAME-001', name: '铝型材腐蚀' }
    ],
    severity: 'moderate',
    quantity: '约120米',
    note: '擦窗机轨道周边密封胶长期受机械振动影响，老化速度比普通区域快30%'
  },
  // 90-100F 高空层
  {
    id: 2,
    floor: '90-100F',
    elevation: '南立面',
    location: '第88-95层间，观景层区域',
    damages: [
      { id: 'GLASS-001', name: '中空玻璃起雾/破裂' },
      { id: 'GLASS-002', name: '玻璃镀膜脱落' }
    ],
    severity: 'severe',
    quantity: '8块玻璃/约150㎡镀膜区',
    note: '高空风压大，Low-E镀膜出现大面积脱落，影响建筑外观和节能效果'
  },
  {
    id: 3,
    floor: '90-100F',
    elevation: '西立面',
    location: '风洞试验区域',
    damages: [
      { id: 'STRUCT-SEAL-001', name: '结构胶脱胶' }
    ],
    severity: 'critical',
    quantity: '12处检测点',
    note: '⭕ 危急：西立面受季风影响最大，结构胶出现局部脱胶，存在玻璃坠落风险。需立即进行拉拔检测。'
  },
  // 70-90F 中高层
  {
    id: 4,
    floor: '70-90F',
    elevation: '东立面',
    location: '第75-82层',
    damages: [
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'FIRE-001', name: '防火封堵缺失' }
    ],
    severity: 'severe',
    quantity: '密封胶约350米/防火封堵8处',
    note: '层间防火封堵材料老化脱落，存在消防隐患。密封胶多处龟裂，已有渗水记录。'
  },
  {
    id: 5,
    floor: '70-90F',
    elevation: '北立面',
    location: '第72-85层，办公区外立面',
    damages: [
      { id: 'GLASS-002', name: '玻璃镀膜脱落' },
      { id: 'FRAME-002', name: '连接件松动/锈蚀' }
    ],
    severity: 'moderate',
    quantity: '约200㎡/连接件15处',
    note: '北立面日照较少，镀膜老化速度相对较慢，但连接件出现锈蚀需处理'
  },
  // 50-70F 中层
  {
    id: 6,
    floor: '50-70F',
    elevation: '南立面',
    location: '第55-68层',
    damages: [
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'PANEL-001', name: '石材泛碱/污染' }
    ],
    severity: 'moderate',
    quantity: '密封胶约280米/石材区约80㎡',
    note: '裙楼以上区域石材与玻璃交接处出现泛碱，密封胶多处开裂'
  },
  {
    id: 7,
    floor: '50-70F',
    elevation: '东南转角',
    location: '第58-65层转角区域',
    damages: [
      { id: 'STRUCT-SEAL-001', name: '结构胶脱胶' },
      { id: 'GLASS-001', name: '中空玻璃起雾/破裂' }
    ],
    severity: 'critical',
    quantity: '结构胶检测20点/玻璃3块',
    note: '⭕ 危急：转角区域应力集中，结构胶出现多处脱胶迹象，玻璃板块存在破裂风险'
  },
  // 30-50F 中低层
  {
    id: 8,
    floor: '30-50F',
    elevation: '西立面',
    location: '第35-48层',
    damages: [
      { id: 'STRUCT-001', name: '开启扇故障' },
      { id: 'SEAL-001', name: '密封胶老化/开裂' }
    ],
    severity: 'moderate',
    quantity: '开启扇23扇/密封胶约400米',
    note: '开启扇五金件老化，开启不灵活，部分密封胶失效导致漏水'
  },
  {
    id: 9,
    floor: '30-50F',
    elevation: '北立面',
    location: '第32-45层',
    damages: [
      { id: 'FRAME-001', name: '铝型材腐蚀' },
      { id: 'SEAL-001', name: '密封胶老化/开裂' }
    ],
    severity: 'moderate',
    quantity: '铝型材约60米/密封胶约320米',
    note: '铝型材涂层剥落严重，需重新防腐处理'
  },
  // 10-30F 低层
  {
    id: 10,
    floor: '10-30F',
    elevation: '东立面',
    location: '第15-28层',
    damages: [
      { id: 'PANEL-001', name: '石材泛碱/污染' },
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'FRAME-001', name: '铝型材腐蚀' }
    ],
    severity: 'moderate',
    quantity: '石材约200㎡/密封胶约500米/铝型材约80米',
    note: '低层区域受地面污染影响，石材表面污染严重，需专业清洗和防护处理'
  },
  // 1-10F 裙楼
  {
    id: 11,
    floor: '1-10F',
    elevation: '南立面',
    location: '裙楼主入口区域',
    damages: [
      { id: 'GLASS-001', name: '中空玻璃起雾/破裂' },
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'STRUCT-001', name: '开启扇故障' }
    ],
    severity: 'severe',
    quantity: '玻璃5块/密封胶约200米/开启扇12扇',
    note: '主入口人流量大，玻璃破损影响形象，需尽快更换。开启扇故障影响通风'
  },
  {
    id: 12,
    floor: '1-10F',
    elevation: '裙楼',
    location: '底层商业区周圈',
    damages: [
      { id: 'PANEL-001', name: '石材泛碱/污染' },
      { id: 'SEAL-001', name: '密封胶老化/开裂' },
      { id: 'SPECIAL-003', name: '幕墙清洗' }
    ],
    severity: 'moderate',
    quantity: '石材约500㎡/密封胶约300米/清洗约8000㎡',
    note: '商业区外立面污染严重，需整体清洗。石材泛碱需专业处理。'
  },
  // 全楼防雷
  {
    id: 13,
    floor: '屋顶/设备层',
    elevation: '全楼',
    location: '屋面防雷带及接地系统',
    damages: [
      { id: 'STRUCT-002', name: '防雷系统失效' }
    ],
    severity: 'severe',
    quantity: '检测点50处',
    note: '防雷系统接地电阻超标，需全面检测和修复，涉及全楼安全'
  },
  // 防火封堵全楼
  {
    id: 14,
    floor: '全楼',
    elevation: '全楼',
    location: '层间防火封堵系统',
    damages: [
      { id: 'FIRE-001', name: '防火封堵缺失' }
    ],
    severity: 'critical',
    quantity: '约35处缺失/破损',
    note: '⭕ 危急：消防检查发现多处层间防火封堵缺失，存在严重消防隐患，需立即整改'
  }
];

console.log('🏗️  生成复杂项目方案...');
console.log(`项目: ${complexProject.projectName}`);
console.log(`建筑高度: ${complexProject.buildingHeight}m`);
console.log(`幕墙面积: ${complexProject.curtainArea.toLocaleString()}㎡`);
console.log(`勘查记录: ${complexRecords.length} 条`);

// 生成方案
const report = generator.generate(complexProject, complexRecords);

// 输出关键信息
console.log('\n=== 方案生成结果 ===');
console.log(`总工期: ${report.schedule.totalDays} 天`);
console.log(`涉及工法: ${report.constructionPlan.length} 类`);
console.log(`材料项: ${report.materials.totalItems} 种`);
console.log(`质量标准: ${report.qualityStandards.length} 条`);
console.log(`安全要求: ${report.safetyRequirements.length} 条`);

// 报价摘要
const b = report.budget;
console.log('\n=== 预算报价 ===');
console.log(`直接成本: ¥${b.summary?.total_direct_cost?.toLocaleString() || 0}`);
console.log(`保险费用: ¥${b.summary?.insurance?.total?.toLocaleString() || 0}`);
console.log(`临时设施: ¥${b.summary?.temporary_facilities?.toLocaleString() || 0}`);
console.log(`管理费: ¥${b.summary?.management_fee?.toLocaleString() || 0}`);
console.log(`利润: ¥${b.summary?.profit?.toLocaleString() || 0}`);
if (b.summary?.procurement_impact > 0) {
  console.log(`采购周期影响: ¥${b.summary.procurement_impact.toLocaleString()}`);
}
console.log(`税金: ¥${b.summary?.tax?.toLocaleString() || 0}`);
console.log(`💰 总报价: ¥${b.summary?.grand_total?.toLocaleString() || 0}`);

// 玻璃采购周期
if (b.procurement) {
  console.log('\n=== 玻璃采购周期 ===');
  console.log(`最长采购周期: ${b.procurement.max_procurement_days}天`);
  console.log(`延期天数: ${b.procurement.delay_days}天`);
  console.log(`延期成本: ¥${b.procurement.delay_cost?.toLocaleString() || 0}`);
}

// 环境评估
if (report.envAssessment) {
  console.log('\n=== 环境评估 ===');
  report.envAssessment.modules.forEach(m => {
    console.log(`${m.module}: ${m.recommendation || m.notes}`);
  });
}

// 施工进度
console.log('\n=== 施工进度计划 ===');
report.schedule.phases.forEach(p => {
  console.log(`${p.phase}: 第${p.startDay}天 - 第${p.endDay}天 (${p.duration}天)`);
});

// 生成Markdown报告
const md = formatReportToMarkdown(report);

// 保存报告
const outputPath = path.join(__dirname, '..', 'demo-项目', 'DEMO-环球金融中心-复杂项目报告.md');
fs.writeFileSync(outputPath, md, 'utf-8');
console.log(`\n✅ 报告已保存: ${outputPath}`);

// 同时保存JSON供后续使用
const jsonPath = path.join(__dirname, '..', 'demo-项目', 'DEMO-环球金融中心-report.json');
fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf-8');
console.log(`✅ JSON已保存: ${jsonPath}`);

// 输出报告前100行预览
console.log('\n=== 报告预览 (前80行) ===');
console.log(md.split('\n').slice(0, 80).join('\n'));
