/**
 * FacadeFix Pro - HTML 报告生成器
 * 将 report.json 转为精美 HTML（支持打印为 PDF）
 */

const fs = require('fs');
const path = require('path');

// 读取报告数据
const reportPath = path.join(__dirname, '..', 'demo-项目', 'DEMO-环球金融中心-report.json');
const report = JSON.parse(fs.readFileSync(reportPath, 'utf-8'));

const p = report.project;
const b = report.budget;

// 严重程度颜色
const severityColors = {
  minor: { bg: '#d1fae5', text: '#065f46', label: '轻微' },
  moderate: { bg: '#fef3c7', text: '#92400e', label: '一般' },
  severe: { bg: '#fee2e2', text: '#991b1b', label: '严重' },
  critical: { bg: '#fecaca', text: '#7f1d1d', label: '危急' }
};

// 生成 HTML
const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${p.projectName} - 维修方案报告</title>
<style>
@page { size: A4; margin: 15mm; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body {
  font-family: "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
  font-size: 10pt; line-height: 1.6; color: #1e293b;
  background: #f8fafc;
}
.page {
  max-width: 210mm; margin: 0 auto; background: #fff;
  box-shadow: 0 4px 20px rgba(0,0,0,0.1);
}
.header {
  background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%);
  color: #fff; padding: 40px;
  position: relative; overflow: hidden;
}
.header::before {
  content: ''; position: absolute; top: -50%; right: -20%;
  width: 400px; height: 400px; border-radius: 50%;
  background: rgba(245,158,11,0.1);
}
.header-title {
  font-size: 24pt; font-weight: 700; margin-bottom: 8px;
  position: relative; z-index: 1;
}
.header-subtitle {
  font-size: 11pt; opacity: 0.8; position: relative; z-index: 1;
}
.header-meta {
  margin-top: 20px; display: flex; gap: 30px;
  position: relative; z-index: 1;
}
.header-meta-item {
  display: flex; align-items: center; gap: 6px;
  font-size: 9pt; opacity: 0.9;
}
.content { padding: 30px; }
.section { margin-bottom: 28px; }
.section-title {
  font-size: 14pt; font-weight: 700; color: #0f172a;
  padding-bottom: 8px; border-bottom: 2px solid #f59e0b;
  margin-bottom: 16px; display: flex; align-items: center; gap: 8px;
}
.info-grid {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px;
}
.info-card {
  background: #f1f5f9; border-radius: 8px; padding: 12px 16px;
  border-left: 3px solid #3b82f6;
}
.info-card.highlight {
  border-left-color: #f59e0b; background: #fef3c7;
}
.info-card.danger {
  border-left-color: #ef4444; background: #fee2e2;
}
.info-label {
  font-size: 8pt; color: #64748b; text-transform: uppercase;
  letter-spacing: 0.5px; margin-bottom: 4px;
}
.info-value {
  font-size: 13pt; font-weight: 700; color: #0f172a;
}
.info-value.small { font-size: 10pt; }

/* 勘查记录表格 */
table {
  width: 100%; border-collapse: collapse; font-size: 9pt;
}
th {
  background: #0f172a; color: #fff; padding: 10px 8px;
  text-align: left; font-weight: 600;
}
td {
  padding: 10px 8px; border-bottom: 1px solid #e2e8f0;
  vertical-align: top;
}
tr:nth-child(even) { background: #f8fafc; }
tr:hover { background: #fef3c7; }
.severity-badge {
  display: inline-block; padding: 2px 8px; border-radius: 4px;
  font-size: 8pt; font-weight: 600;
}
.damages-list {
  display: flex; flex-wrap: wrap; gap: 4px;
}
.damage-tag {
  background: #e0e7ff; color: #3730a3; padding: 1px 6px;
  border-radius: 3px; font-size: 8pt;
}

/* 报价区域 */
.quote-grid {
  display: grid; grid-template-columns: 2fr 1fr; gap: 20px;
}
.quote-breakdown {
  background: #f8fafc; border-radius: 10px; padding: 20px;
}
.quote-item {
  display: flex; justify-content: space-between; padding: 8px 0;
  border-bottom: 1px solid #e2e8f0;
}
.quote-item:last-child { border-bottom: none; }
.quote-item.total {
  font-size: 13pt; font-weight: 700; color: #0f172a;
  padding-top: 12px; margin-top: 8px;
  border-top: 2px solid #f59e0b;
}
.quote-item.grand-total {
  font-size: 16pt; font-weight: 800; color: #b45309;
  background: #fef3c7; margin: 0 -20px -20px -20px;
  padding: 16px 20px; border-radius: 0 0 10px 10px;
}
.quote-highlight {
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  color: #fff; border-radius: 10px; padding: 20px;
  text-align: center;
}
.quote-highlight-value {
  font-size: 28pt; font-weight: 800; margin: 8px 0;
}
.quote-highlight-label { font-size: 10pt; opacity: 0.9; }

/* 进度条 */
.timeline {
  display: flex; flex-direction: column; gap: 8px;
}
.timeline-item {
  display: grid; grid-template-columns: 120px 1fr 60px;
  gap: 12px; align-items: center; padding: 8px;
  background: #f8fafc; border-radius: 6px;
}
.timeline-bar {
  height: 20px; background: #e2e8f0; border-radius: 4px;
  position: relative; overflow: hidden;
}
.timeline-bar-fill {
  height: 100%; background: linear-gradient(90deg, #3b82f6, #f59e0b);
  border-radius: 4px;
}

/* 材料清单 */
.materials-grid {
  display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px;
}
.material-item {
  background: #f1f5f9; padding: 8px; border-radius: 6px;
  font-size: 8pt;
}
.material-name { font-weight: 600; color: #0f172a; }
.material-spec { color: #64748b; margin-top: 2px; }

/* 打印优化 */
@media print {
  body { background: #fff; }
  .page { box-shadow: none; max-width: 100%; }
  .no-print { display: none; }
}
.print-btn {
  position: fixed; bottom: 30px; right: 30px;
  background: #f59e0b; color: #fff; border: none;
  padding: 14px 28px; border-radius: 50px;
  font-size: 11pt; font-weight: 600; cursor: pointer;
  box-shadow: 0 4px 20px rgba(245,158,11,0.4);
  transition: all 0.3s;
}
.print-btn:hover {
  transform: translateY(-2px); box-shadow: 0 8px 30px rgba(245,158,11,0.5);
}
</style>
</head>
<body>

<button class="print-btn no-print" onclick="window.print()">🖨️ 打印 / 另存为 PDF</button>

<div class="page">

<!-- 封面 -->
<div class="header">
  <div class="header-title">${p.projectName}</div>
  <div class="header-subtitle">幕墙维修方案及报价报告</div>
  <div class="header-meta">
    <div class="header-meta-item">📍 ${p.city} · ${p.address || ''}</div>
    <div class="header-meta-item">📅 ${report.metadata.reportDate}</div>
    <div class="header-meta-item">🔖 ${report.metadata.generator}</div>
  </div>
</div>

<div class="content">

<!-- 项目概况 -->
<div class="section">
  <div class="section-title">📋 项目概况</div>
  <div class="info-grid">
    <div class="info-card">
      <div class="info-label">建筑高度</div>
      <div class="info-value">${p.buildingHeight}m</div>
    </div>
    <div class="info-card">
      <div class="info-label">幕墙面积</div>
      <div class="info-value">${p.curtainArea.toLocaleString()}㎡</div>
    </div>
    <div class="info-card">
      <div class="info-label">幕墙类型</div>
      <div class="info-value small">${p.curtainType}</div>
    </div>
    <div class="info-card">
      <div class="info-label">建筑年龄</div>
      <div class="info-value">${new Date().getFullYear() - p.buildingAge}年</div>
    </div>
    <div class="info-card highlight">
      <div class="info-label">勘查点位</div>
      <div class="info-value">${report.inspection.totalRecords}处</div>
    </div>
    <div class="info-card danger">
      <div class="info-label">危急项</div>
      <div class="info-value">${report.inspection.severityDistribution.critical}处</div>
    </div>
  </div>
</div>

<!-- 勘查记录 -->
<div class="section">
  <div class="section-title">🔍 现场勘查记录</div>
  <table>
    <thead>
      <tr>
        <th style="width:30px">#</th>
        <th style="width:120px">位置</th>
        <th style="width:80px">严重程度</th>
        <th>病害类型</th>
        <th style="width:80px">工程量</th>
      </tr>
    </thead>
    <tbody>
      ${report.inspection.records.map((r, i) => {
        const sev = severityColors[r.severity] || severityColors.moderate;
        return `<tr>
          <td>${i + 1}</td>
          <td>${r.location}</td>
          <td><span class="severity-badge" style="background:${sev.bg};color:${sev.text}">${sev.label}</span></td>
          <td><div class="damages-list">${r.damages.map(d => `<span class="damage-tag">${d}</span>`).join('')}</div></td>
          <td>${r.quantity || '-'}</td>
        </tr>`;
      }).join('')}
    </tbody>
  </table>
</div>

<!-- 报价汇总 -->
<div class="section">
  <div class="section-title">💰 预算报价</div>
  <div class="quote-grid">
    <div class="quote-breakdown">
      <div class="quote-item"><span>直接成本</span><span>¥${(b.summary?.total_direct_cost || 0).toLocaleString()}</span></div>
      <div class="quote-item"><span>保险费用</span><span>¥${(b.summary?.insurance?.total || 0).toLocaleString()}</span></div>
      <div class="quote-item"><span>临时设施费</span><span>¥${(b.summary?.temporary_facilities || 0).toLocaleString()}</span></div>
      <div class="quote-item"><span>管理费</span><span>¥${(b.summary?.management_fee || 0).toLocaleString()}</span></div>
      <div class="quote-item"><span>利润</span><span>¥${(b.summary?.profit || 0).toLocaleString()}</span></div>
      ${b.summary?.procurement_impact > 0 ? `<div class="quote-item"><span>采购周期影响</span><span>¥${b.summary.procurement_impact.toLocaleString()}</span></div>` : ''}
      <div class="quote-item"><span>税金 (9%)</span><span>¥${(b.summary?.tax || 0).toLocaleString()}</span></div>
      <div class="quote-item grand-total"><span>总报价</span><span>¥${(b.summary?.grand_total || 0).toLocaleString()}</span></div>
    </div>
    <div class="quote-highlight">
      <div class="quote-highlight-label">总报价</div>
      <div class="quote-highlight-value">¥${(b.summary?.grand_total || 0).toLocaleString()}</div>
      <div class="quote-highlight-label">${p.city} · ${b.pricing_parameters?.height_tier?.name || ''} · 系数 ${b.pricing_parameters?.height_tier?.labor_multiplier || 1}</div>
    </div>
  </div>
</div>

<!-- 施工进度 -->
<div class="section">
  <div class="section-title">📅 施工进度计划（总工期 ${report.schedule.totalDays} 天）</div>
  <div class="timeline">
    ${report.schedule.phases.map(phase => {
      const pct = Math.round((phase.duration / report.schedule.totalDays) * 100);
      return `<div class="timeline-item">
        <div style="font-size:8pt;font-weight:600">${phase.phase}</div>
        <div class="timeline-bar"><div class="timeline-bar-fill" style="width:${pct}%"></div></div>
        <div style="font-size:8pt;text-align:right">${phase.duration}天</div>
      </div>`;
    }).join('')}
  </div>
</div>

<!-- 材料清单 -->
<div class="section">
  <div class="section-title">📦 主要材料清单 (${report.materials.totalItems} 种)</div>
  <div class="materials-grid">
    ${report.materials.items.slice(0, 12).map(m => `<div class="material-item">
      <div class="material-name">${m.name}</div>
      <div class="material-spec">${m.spec || '-'} · ¥${m.unitPrice}/${m.unit}</div>
    </div>`).join('')}
  </div>
  ${report.materials.items.length > 12 ? `<div style="text-align:center;margin-top:8px;color:#64748b;font-size:8pt">... 还有 ${report.materials.items.length - 12} 种材料</div>` : ''}
</div>

<!-- 质量标准 -->
<div class="section">
  <div class="section-title">📏 质量标准 (${report.qualityStandards.length} 项)</div>
  <div style="font-size:8pt;color:#64748b;line-height:2">
    ${report.qualityStandards.map(s => `• ${s}`).join('<br>')}
  </div>
</div>

<!-- 安全要求 -->
<div class="section">
  <div class="section-title">⚠️ 安全文明施工 (${report.safetyRequirements.length} 项)</div>
  <div style="font-size:8pt;color:#64748b;line-height:2">
    ${report.safetyRequirements.slice(0, 8).map(s => `• ${s}`).join('<br>')}
    ${report.safetyRequirements.length > 8 ? `<br>... 还有 ${report.safetyRequirements.length - 8} 项安全要求` : ''}
  </div>
</div>

<!-- 免责声明 -->
<div class="section" style="margin-top:40px;padding-top:20px;border-top:1px solid #e2e8f0">
  <div style="font-size:8pt;color:#94a3b8;line-height:1.8">
    <strong>免责声明：</strong><br>
    1. 本方案基于现场勘查数据和工艺工法库自动生成，实际施工以现场条件为准；<br>
    2. 隐蔽工程需在施工前进行专项检测；<br>
    3. 结构安全类维修需由具备资质的专业单位施工；<br>
    4. 报价为 AI 估算，最终价格以实际结算为准。<br><br>
    报告编号：FFP-${Date.now().toString(36).toUpperCase()} · 生成日期：${report.metadata.reportDate}
  </div>
</div>

</div><!-- /content -->

</div><!-- /page -->

</body>
</html>`;

// 保存 HTML
const outputPath = path.join(__dirname, '..', 'demo-项目', 'DEMO-环球金融中心-报告.html');
fs.writeFileSync(outputPath, html, 'utf-8');

console.log('✅ HTML 报告已生成:', outputPath);
console.log('');
console.log('使用方式：');
console.log('1. 用浏览器打开该 HTML 文件');
console.log('2. 点击右下角"打印 / 另存为 PDF"按钮');
console.log('3. 目标选择"另存为 PDF"，即可导出专业 PDF 报告');
console.log('');
console.log('或者直接用浏览器打开后按 Ctrl+P / Cmd+P');
