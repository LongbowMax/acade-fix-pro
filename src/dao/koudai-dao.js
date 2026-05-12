/**
 * 口袋幕墙数据库访问层 (Koudai DAO)
 * 封装与上海市幕墙数据库的所有交互
 */

const { dbConfig } = require('../config/database');

class KoudaiDAO {
  constructor() {
    this.config = dbConfig.koudai;
    this.fieldMap = this.config.fieldMapping;
    // 反向映射: FacadeFix字段 → 口袋幕墙字段
    this.reverseMap = Object.fromEntries(
      Object.entries(this.fieldMap).map(([k, v]) => [v, k])
    );
  }

  /**
   * 建立数据库连接
   * 返回连接对象（支持MySQL/PostgreSQL/MSSQL）
   */
  async connect() {
    // 根据配置动态加载驱动
    const dbType = this.config.type;
    
    if (dbType === 'mysql') {
      const mysql = require('mysql2/promise');
      return mysql.createConnection({
        host: this.config.host,
        port: this.config.port,
        user: this.config.username,
        password: this.config.password,
        database: this.config.database,
        charset: this.config.charset
      });
    } else if (dbType === 'postgresql') {
      const { Client } = require('pg');
      const client = new Client({
        host: this.config.host,
        port: this.config.port,
        user: this.config.username,
        password: this.config.password,
        database: this.config.database
      });
      await client.connect();
      return client;
    } else if (dbType === 'mssql') {
      const mssql = require('mssql');
      const pool = await mssql.connect({
        server: this.config.host,
        port: this.config.port,
        database: this.config.database,
        user: this.config.username,
        password: this.config.password,
        options: { encrypt: true, trustServerCertificate: false }
      });
      return pool;
    }
    
    throw new Error(`不支持的数据库类型: ${dbType}`);
  }

  /**
   * 搜索建筑（按名称/地址模糊搜索）
   */
  async searchBuildings(keyword, options = {}) {
    const { limit = 20, district = null } = options;
    const conn = await this.connect();
    
    try {
      const t = this.config.tables;
      let sql = `
        SELECT 
          b.building_id,
          b.building_name,
          b.building_address,
          b.district,
          b.building_height,
          b.curtain_wall_area,
          b.completion_year,
          cw.curtain_wall_type,
          b.property_owner,
          b.longitude,
          b.latitude
        FROM ${t.buildings} b
        LEFT JOIN ${t.curtain_walls} cw ON b.building_id = cw.building_id
        WHERE b.building_name LIKE ? OR b.building_address LIKE ?
      `;
      const params = [`%${keyword}%`, `%${keyword}%`];
      
      if (district) {
        sql += ` AND b.district = ?`;
        params.push(district);
      }
      
      sql += ` ORDER BY b.building_name LIMIT ?`;
      params.push(limit);
      
      const [rows] = await conn.execute(sql, params);
      return rows.map(row => this.mapToFacadeFix(row));
      
    } finally {
      await conn.end();
    }
  }

  /**
   * 获取建筑详细信息
   */
  async getBuildingDetail(buildingId) {
    const conn = await this.connect();
    
    try {
      const t = this.config.tables;
      
      // 建筑基本信息
      const [buildings] = await conn.execute(
        `SELECT * FROM ${t.buildings} WHERE building_id = ?`,
        [buildingId]
      );
      if (buildings.length === 0) return null;
      
      const building = buildings[0];
      
      // 幕墙信息
      const [curtainWalls] = await conn.execute(
        `SELECT * FROM ${t.curtain_walls} WHERE building_id = ?`,
        [buildingId]
      );
      
      // 最近的检测记录
      const [inspections] = await conn.execute(
        `SELECT * FROM ${t.inspections} 
         WHERE building_id = ? 
         ORDER BY inspection_date DESC 
         LIMIT 5`,
        [buildingId]
      );
      
      // 未修复的病害
      const [damages] = await conn.execute(
        `SELECT * FROM ${t.damages} 
         WHERE building_id = ? AND repair_status != '已修复'
         ORDER BY severity DESC`,
        [buildingId]
      );
      
      return {
        ...this.mapToFacadeFix(building),
        curtain_wall_detail: curtainWalls[0] || null,
        recent_inspections: inspections.map(i => this.mapInspection(i)),
        active_damages: damages.map(d => this.mapDamage(d)),
        damage_count: damages.length,
        needs_repair: damages.length > 0
      };
      
    } finally {
      await conn.end();
    }
  }

  /**
   * 获取建筑列表（分页）
   */
  async listBuildings(options = {}) {
    const { page = 1, pageSize = 50, district = null, minHeight = null } = options;
    const conn = await this.connect();
    
    try {
      const t = this.config.tables;
      let where = [];
      let params = [];
      
      if (district) { where.push('district = ?'); params.push(district); }
      if (minHeight) { where.push('building_height >= ?'); params.push(minHeight); }
      
      const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
      const offset = (page - 1) * pageSize;
      
      const [rows] = await conn.execute(
        `SELECT building_id, building_name, building_address, district, 
                building_height, curtain_wall_area, completion_year
         FROM ${t.buildings}
         ${whereClause}
         ORDER BY building_name
         LIMIT ? OFFSET ?`,
        [...params, pageSize, offset]
      );
      
      // 总数
      const [countRes] = await conn.execute(
        `SELECT COUNT(*) as total FROM ${t.buildings} ${whereClause}`,
        params
      );
      
      return {
        data: rows.map(row => this.mapToFacadeFix(row)),
        pagination: {
          page, pageSize,
          total: countRes[0].total,
          totalPages: Math.ceil(countRes[0].total / pageSize)
        }
      };
      
    } finally {
      await conn.end();
    }
  }

  /**
   * 按区域统计幕墙建筑数量
   */
  async getDistrictStats() {
    const conn = await this.connect();
    
    try {
      const [rows] = await conn.execute(
        `SELECT district, COUNT(*) as count,
                AVG(building_height) as avg_height,
                SUM(curtain_wall_area) as total_area
         FROM ${this.config.tables.buildings}
         WHERE district IS NOT NULL
         GROUP BY district
         ORDER BY count DESC`
      );
      return rows;
      
    } finally {
      await conn.end();
    }
  }

  /**
   * 获取病害统计（按类型）
   */
  async getDamageStats(buildingId) {
    const conn = await this.connect();
    
    try {
      const [rows] = await conn.execute(
        `SELECT damage_type, COUNT(*) as count, MAX(severity) as max_severity
         FROM ${this.config.tables.damages}
         WHERE building_id = ? AND repair_status != '已修复'
         GROUP BY damage_type`,
        [buildingId]
      );
      return rows;
      
    } finally {
      await conn.end();
    }
  }

  // ============ 数据映射方法 ============
  
  /**
   * 将口袋幕墙数据映射为 FacadeFix Pro 格式
   */
  mapToFacadeFix(row) {
    const result = {};
    for (const [koudaiField, ffField] of Object.entries(this.fieldMap)) {
      if (row[koudaiField] !== undefined) {
        result[ffField] = row[koudaiField];
      }
    }
    // 特殊字段处理
    if (result.building_age && typeof result.building_age === 'number') {
      // 如果存的是年份，计算建筑年龄
      const currentYear = new Date().getFullYear();
      result.building_age_years = currentYear - result.building_age;
    }
    return result;
  }

  mapInspection(row) {
    return {
      id: row.inspection_id,
      date: row.inspection_date,
      type: row.inspection_type,
      result: row.inspection_result,
      reportUrl: row.report_url,
      inspector: row.inspector_name
    };
  }

  mapDamage(row) {
    return {
      id: row.damage_id,
      type: row.damage_type,
      location: row.damage_location,
      severity: row.severity,  // 轻微/一般/严重/危急
      description: row.description,
      photoUrl: row.photo_url,
      discoveredDate: row.discovered_date,
      repairStatus: row.repair_status
    };
  }

  /**
   * 检查数据库连接状态
   */
  async healthCheck() {
    try {
      const conn = await this.connect();
      await conn.execute('SELECT 1');
      await conn.end();
      return { status: 'ok', message: '口袋幕墙数据库连接正常' };
    } catch (err) {
      return { status: 'error', message: err.message };
    }
  }
}

module.exports = { KoudaiDAO };
