/**
 * FacadeFix Pro - 数据库配置
 * 支持口袋幕墙数据库对接 + 本地业务数据库
 */

const path = require('path');

// 数据库连接配置（通过环境变量注入，不硬编码密码）
const dbConfig = {
  // 口袋幕墙 - 外部数据源（上海市幕墙数据库）
  koudai: {
    name: '口袋幕墙',
    description: '上海市幕墙建筑信息数据库',
    type: process.env.KOUDAI_DB_TYPE || 'mysql',  // mysql / postgresql / mssql
    host: process.env.KOUDAI_DB_HOST || 'localhost',
    port: parseInt(process.env.KOUDAI_DB_PORT || '3306'),
    database: process.env.KOUDAI_DB_NAME || 'koudai_curtain_wall',
    username: process.env.KOUDAI_DB_USER || '',
    password: process.env.KOUDAI_DB_PASS || '',
    charset: 'utf8mb4',
    connectionLimit: 10,
    // 连接池配置
    pool: {
      min: 2,
      max: 10,
      acquireTimeout: 60000,
      idleTimeout: 30000
    },
    // 数据映射：口袋幕墙字段 → FacadeFix Pro字段
    fieldMapping: {
      building_id: 'external_id',
      building_name: 'project_name',
      building_address: 'address',
      district: 'district',
      completion_year: 'building_age',
      building_height: 'building_height',
      curtain_wall_type: 'curtain_type',
      curtain_wall_area: 'curtain_area',
      structure_type: 'structure_type',
      glass_type: 'glass_type',
      last_inspection_date: 'last_inspection',
      property_owner: 'client_name',
      property_management: 'property_mgmt',
      design_unit: 'design_unit',
      construction_unit: 'construction_unit',
      // 地理位置
      longitude: 'lng',
      latitude: 'lat',
      // 扩展字段（JSON存储）
      extra_data: 'extra_json'
    },
    // 口袋幕墙中的表名
    tables: {
      buildings: 'buildings',           // 建筑主表
      curtain_walls: 'curtain_walls',   // 幕墙信息表
      inspections: 'inspections',       // 检测记录表
      damages: 'damages'                // 病害记录表
    }
  },

  // 本地业务数据库（FacadeFix Pro自身数据）
  local: {
    name: '本地业务库',
    type: process.env.LOCAL_DB_TYPE || 'sqlite',
    // SQLite模式（开发/小型部署）
    sqlite: {
      path: process.env.LOCAL_SQLITE_PATH || path.join(__dirname, '..', '..', 'data', 'facadefix.db')
    },
    // PostgreSQL模式（生产环境）
    postgresql: {
      host: process.env.LOCAL_PG_HOST || 'localhost',
      port: parseInt(process.env.LOCAL_PG_PORT || '5432'),
      database: process.env.LOCAL_PG_NAME || 'facadefix',
      username: process.env.LOCAL_PG_USER || '',
      password: process.env.LOCAL_PG_PASS || ''
    }
  }
};

// 环境变量模板（用于 .env 文件）
const envTemplate = `
# ============================================
# FacadeFix Pro - 数据库环境变量配置
# ============================================

# --- 口袋幕墙数据库（外部数据源）---
KOUDAI_DB_TYPE=mysql
KOUDAI_DB_HOST=your-koudai-db-host
KOUDAI_DB_PORT=3306
KOUDAI_DB_NAME=koudai_curtain_wall
KOUDAI_DB_USER=your_username
KOUDAI_DB_PASS=your_password

# --- 本地业务数据库 ---
# 模式选择: sqlite | postgresql
LOCAL_DB_TYPE=sqlite
LOCAL_SQLITE_PATH=./data/facadefix.db

# 如使用 PostgreSQL，取消下面注释：
# LOCAL_PG_HOST=localhost
# LOCAL_PG_PORT=5432
# LOCAL_PG_NAME=facadefix
# LOCAL_PG_USER=your_username
# LOCAL_PG_PASS=your_password
`;

module.exports = { dbConfig, envTemplate };
