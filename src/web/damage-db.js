// FacadeFix Pro - 病害数据库（自动生成）
// 生成时间: 2026-05-13T15:49:52.759Z
// 来源: 工艺工法库/*.json
const DAMAGE_DATABASE = [
  {
    "id": "SEAL-001",
    "name": "外墙硅酮密封胶更换",
    "category": "密封胶类维修",
    "category_en": "Sealant Repair",
    "applicable_damages": [
      "密封胶老化",
      "密封胶开裂",
      "密封胶脱落"
    ],
    "unit": "m",
    "difficulty": "中等",
    "ai_notes": "成本数据基于2025年国内市场均价，需根据地区、季节动态调整",
    "base_cost": 30,
    "icon": "🔧"
  },
  {
    "id": "SEAL-002",
    "name": "结构性硅酮密封胶修补",
    "category": "密封胶类维修",
    "category_en": "Sealant Repair",
    "applicable_damages": [
      "结构胶老化",
      "结构胶脱胶",
      "结构胶污染"
    ],
    "unit": "块",
    "difficulty": "高",
    "ai_notes": "结构胶维修属于高风险作业，方案中需特别标注安全等级和资质要求",
    "base_cost": 585,
    "icon": "🔧"
  },
  {
    "id": "GLASS-001",
    "name": "中空玻璃更换",
    "category": "玻璃类维修",
    "category_en": "Glass Repair",
    "applicable_damages": [
      "玻璃破裂",
      "玻璃炸裂",
      "严重划伤",
      "中空层失效"
    ],
    "unit": "块",
    "difficulty": "高",
    "ai_notes": "",
    "base_cost": 690,
    "icon": "🪟"
  },
  {
    "id": "GLASS-002",
    "name": "中空玻璃起雾修复",
    "category": "玻璃类维修",
    "category_en": "Glass Repair",
    "applicable_damages": [
      "中空层起雾",
      "中空层结露",
      "密封条老化"
    ],
    "unit": "块",
    "difficulty": "中",
    "ai_notes": "起雾修复为临时措施，效果通常只能维持1-2年。建议直接更换中空玻璃。",
    "base_cost": 150,
    "icon": "🪟"
  },
  {
    "id": "GLASS-003",
    "name": "Low-E镀膜修复",
    "category": "玻璃类维修",
    "category_en": "Glass Repair",
    "applicable_damages": [
      "Low-E膜脱落",
      "镀膜划伤",
      "镀膜变色"
    ],
    "unit": "㎡",
    "difficulty": "低",
    "ai_notes": "Low-E膜脱落通常无法完全修复，建议更换玻璃。",
    "base_cost": 120,
    "icon": "🪟"
  },
  {
    "id": "GLASS-004",
    "name": "玻璃贴膜/节能膜安装",
    "category": "玻璃类维修",
    "category_en": "Glass Repair",
    "applicable_damages": [
      "隔热不足",
      "紫外线防护",
      "隐私保护",
      "防爆需求",
      "遮阳节能改造"
    ],
    "unit": "㎡",
    "difficulty": "中",
    "ai_notes": "玻璃贴膜是高附加值服务，可显著降低建筑能耗（夏季降温3-5℃）。建议推广隔热+防爆组合膜。贴膜后通常质保5-10年。",
    "base_cost": 95,
    "icon": "🪟"
  },
  {
    "id": "FRAME-001",
    "name": "铝型材表面处理与防腐修复",
    "category": "金属框架类维修",
    "category_en": "Metal Frame Repair",
    "applicable_damages": [
      "铝型材腐蚀",
      "阳极氧化层脱落",
      "喷涂层剥落",
      "氟碳漆老化"
    ],
    "unit": "㎡",
    "difficulty": "中等",
    "ai_notes": "氟碳漆涂层体系使用寿命15-25年，维修时需评估整体老化程度",
    "base_cost": 110,
    "icon": "🔩"
  },
  {
    "id": "FRAME-002",
    "name": "连接件/驳接系统维修更换",
    "category": "金属框架类维修",
    "category_en": "Metal Frame Repair",
    "applicable_damages": [
      "连接螺栓松动",
      "驳接爪变形",
      "连接件锈蚀",
      "焊缝开裂"
    ],
    "unit": "处",
    "difficulty": "高",
    "ai_notes": "连接系统涉及结构安全，维修方案中需标注安全等级和检测要求",
    "base_cost": 0,
    "icon": "🔩"
  },
  {
    "id": "FRAME-003",
    "name": "隐蔽式幕墙防水修复",
    "category": "金属框架类维修",
    "category_en": "Metal Frame Repair",
    "applicable_damages": [
      "框架接缝渗漏",
      "排水通道堵塞",
      "防水层失效"
    ],
    "unit": "㎡",
    "difficulty": "中等",
    "ai_notes": "",
    "base_cost": 85,
    "icon": "🔩"
  },
  {
    "id": "STRUCT-001",
    "name": "幕墙开启扇维修更换",
    "category": "结构与设备类维修",
    "category_en": "Structural & Equipment Repair",
    "applicable_damages": [
      "五金件损坏",
      "窗扇变形",
      "密封条老化",
      "开启不灵活"
    ],
    "unit": "处",
    "difficulty": "低",
    "ai_notes": "",
    "base_cost": 220,
    "icon": "🚪"
  },
  {
    "id": "STRUCT-002",
    "name": "防雷系统检测与修复",
    "category": "结构与设备类维修",
    "category_en": "Structural & Equipment Repair",
    "applicable_damages": [
      "防雷连接失效",
      "导体腐蚀",
      "电阻超标"
    ],
    "unit": "处",
    "difficulty": "中等",
    "ai_notes": "",
    "base_cost": 0,
    "icon": "🚪"
  },
  {
    "id": "STRUCT-003",
    "name": "幕墙龙骨/支撑结构修复",
    "category": "结构与设备类维修",
    "category_en": "Structural & Equipment Repair",
    "applicable_damages": [
      "龙骨变形",
      "连接节点松动",
      "承重不足"
    ],
    "unit": "处",
    "difficulty": "极高",
    "ai_notes": "结构级维修需注册结构工程师审核方案，并需报建审批",
    "base_cost": 0,
    "icon": "🚪"
  },
  {
    "id": "STRUCT-SEAL-001",
    "name": "结构胶粘结状态检测与评估",
    "category": "结构胶安全类维修",
    "category_en": "Structural Sealant Safety Repair",
    "applicable_damages": [
      "结构胶老化",
      "结构胶脱胶",
      "结构胶污染",
      "隐框幕墙安全隐患"
    ],
    "unit": "点",
    "difficulty": "高",
    "ai_notes": "结构胶检测是所有幕墙维修的第一步，建议每5年定期检测一次",
    "base_cost": 350,
    "icon": "🚨"
  },
  {
    "id": "STRUCT-SEAL-002",
    "name": "隐框幕墙结构胶整体更换",
    "category": "结构胶安全类维修",
    "category_en": "Structural Sealant Safety Repair",
    "applicable_damages": [
      "结构胶大面积脱胶",
      "结构胶超期服役",
      "结构胶检测不合格"
    ],
    "unit": "块",
    "difficulty": "极高",
    "ai_notes": "结构胶整体更换是幕墙维修中风险最高、成本最高的工法。通常仅在检测判定为C级（危险）或大面积失效时采用。建议优先考虑局部修复方案。",
    "base_cost": 2000,
    "icon": "🚨"
  },
  {
    "id": "STRUCT-SEAL-003",
    "name": "结构胶局部修补（免拆玻璃）",
    "category": "结构胶安全类维修",
    "category_en": "Structural Sealant Safety Repair",
    "applicable_damages": [
      "结构胶局部脱胶",
      "结构胶轻微老化",
      "结构胶污染"
    ],
    "unit": "处",
    "difficulty": "高",
    "ai_notes": "局部修补仅为过渡方案，不能保证长期可靠性。适用于预算有限或大面积失效前应急处理。",
    "base_cost": 550,
    "icon": "🚨"
  },
  {
    "id": "FIRE-001",
    "name": "层间防火封堵系统检测与修复",
    "category": "防火封堵类维修",
    "category_en": "Fireproof Blocking Repair",
    "applicable_damages": [
      "防火封堵缺失",
      "防火封堵老化",
      "层间窜烟风险",
      "消防验收不合格"
    ],
    "unit": "m",
    "difficulty": "高",
    "ai_notes": "防火封堵是消防验收的必查项，缺失或不合格将直接导致消防验收失败。维修后必须邀请有资质的消防检测机构验收。",
    "base_cost": 280,
    "icon": "🧯"
  },
  {
    "id": "FIRE-002",
    "name": "防火棉填充修复",
    "category": "防火封堵类维修",
    "category_en": "Fireproof Blocking Repair",
    "applicable_damages": [
      "防火棉脱落",
      "防火棉受潮失效",
      "防火棉填充不密实"
    ],
    "unit": "m",
    "difficulty": "中",
    "ai_notes": "防火棉修复相对简单，但材料等级必须达标。严禁用普通保温棉替代防火棉。",
    "base_cost": 120,
    "icon": "🧯"
  },
  {
    "id": "FIRE-003",
    "name": "防火密封胶老化更换",
    "category": "防火封堵类维修",
    "category_en": "Fireproof Blocking Repair",
    "applicable_damages": [
      "防火密封胶开裂",
      "防火密封胶脱落",
      "防火密封胶失效"
    ],
    "unit": "m",
    "difficulty": "低",
    "ai_notes": "防火密封胶更换工艺与普通密封胶类似，但材料必须为防火等级A级。",
    "base_cost": 45,
    "icon": "🧯"
  },
  {
    "id": "PANEL-001",
    "name": "石材泛碱与污染清洗",
    "category": "石材/金属板类维修",
    "category_en": "Stone / Metal Panel Repair",
    "applicable_damages": [
      "石材泛碱",
      "石材污染",
      "石材水斑",
      "石材锈斑"
    ],
    "unit": "㎡",
    "difficulty": "中",
    "ai_notes": "石材清洗关键在于先诊断污染类型，再选对应清洗剂。错误清洗剂可能永久损伤石材。",
    "base_cost": 85,
    "icon": "🪨"
  },
  {
    "id": "PANEL-002",
    "name": "石材/金属板空鼓修复",
    "category": "石材/金属板类维修",
    "category_en": "Stone / Metal Panel Repair",
    "applicable_damages": [
      "石材空鼓",
      "石材脱落风险",
      "金属板空鼓",
      "背板粘结失效"
    ],
    "unit": "块",
    "difficulty": "高",
    "ai_notes": "石材空鼓是重大安全隐患，一旦发现需立即处理。大面积空鼓建议整体排查。",
    "base_cost": 650,
    "icon": "🪨"
  },
  {
    "id": "PANEL-003",
    "name": "金属板涂层翻新",
    "category": "石材/金属板类维修",
    "category_en": "Stone / Metal Panel Repair",
    "applicable_damages": [
      "金属板涂层老化",
      "金属板褪色",
      "金属板腐蚀",
      "氟碳涂层粉化"
    ],
    "unit": "㎡",
    "difficulty": "中",
    "ai_notes": "金属板涂层翻新可大幅恢复外观，但需确保底漆-面漆配套。翻新后涂层寿命通常为10-15年。",
    "base_cost": 180,
    "icon": "🪨"
  },
  {
    "id": "SPECIAL-001",
    "name": "灾后应急修复",
    "category": "特殊维修",
    "category_en": "Special Repair",
    "applicable_damages": [
      "台风/暴雨损坏",
      "地震损伤",
      "撞击损坏",
      "火灾后修复"
    ],
    "unit": "㎡",
    "difficulty": "极高",
    "ai_notes": "灾后修复为紧急响应服务，需快速反应。建议与保险公司建立协作流程。",
    "base_cost": 450,
    "icon": "🧽"
  },
  {
    "id": "SPECIAL-002",
    "name": "节能改造升级",
    "category": "特殊维修",
    "category_en": "Special Repair",
    "applicable_damages": [
      "能耗过高",
      "隔热性能不足",
      "隔音效果差",
      "不符合新节能标准"
    ],
    "unit": "㎡",
    "difficulty": "高",
    "ai_notes": "节能改造是高附加值服务，可显著降低建筑运营成本。建议结合政府节能补贴政策推广。",
    "base_cost": 850,
    "icon": "🧽"
  },
  {
    "id": "SPECIAL-003",
    "name": "幕墙清洗保养",
    "category": "特殊维修",
    "category_en": "Special Repair",
    "applicable_damages": [
      "幕墙积尘",
      "幕墙污染",
      "外观老化",
      "定期保养"
    ],
    "unit": "㎡",
    "difficulty": "低",
    "ai_notes": "幕墙清洗是常规保养服务，但需注意已有损伤的识别和记录，避免纠纷。",
    "base_cost": 25,
    "icon": "🧽"
  }
];

// 按类别分组
const DAMAGE_BY_CATEGORY = DAMAGE_DATABASE.reduce((acc, d) => {
  if (!acc[d.category]) acc[d.category] = [];
  acc[d.category].push(d);
  return acc;
}, {});

// 基础成本映射（前端报价预览用）
const BASE_COSTS = {
  "SEAL-001": 30,
  "SEAL-002": 585,
  "GLASS-001": 690,
  "GLASS-002": 150,
  "GLASS-003": 120,
  "GLASS-004": 95,
  "FRAME-001": 110,
  "FRAME-002": 0,
  "FRAME-003": 85,
  "STRUCT-001": 220,
  "STRUCT-002": 0,
  "STRUCT-003": 0,
  "STRUCT-SEAL-001": 350,
  "STRUCT-SEAL-002": 2000,
  "STRUCT-SEAL-003": 550,
  "FIRE-001": 280,
  "FIRE-002": 120,
  "FIRE-003": 45,
  "PANEL-001": 85,
  "PANEL-002": 650,
  "PANEL-003": 180,
  "SPECIAL-001": 450,
  "SPECIAL-002": 850,
  "SPECIAL-003": 25
};
