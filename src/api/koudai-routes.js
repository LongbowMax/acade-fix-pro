/**
 * 口袋幕墙 API 路由
 * RESTful API for 口袋幕墙数据库查询
 */

const { KoudaiDAO } = require('../dao/koudai-dao');

const dao = new KoudaiDAO();

// API路由定义
const routes = {
  // GET /api/koudai/search?q=关键词&district=区域&limit=20
  async search(req, res) {
    const { q, district, limit = 20 } = req.query;
    if (!q || q.length < 2) {
      return res.status(400).json({ error: '搜索关键词至少需要2个字符' });
    }
    try {
      const results = await dao.searchBuildings(q, { district, limit: parseInt(limit) });
      res.json({ success: true, count: results.length, data: results });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /api/koudai/building/:id
  async getBuilding(req, res) {
    const { id } = req.params;
    try {
      const building = await dao.getBuildingDetail(id);
      if (!building) {
        return res.status(404).json({ error: '建筑不存在' });
      }
      res.json({ success: true, data: building });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /api/koudai/buildings?page=1&pageSize=50&district=浦东新区
  async listBuildings(req, res) {
    const { page = 1, pageSize = 50, district, minHeight } = req.query;
    try {
      const result = await dao.listBuildings({
        page: parseInt(page),
        pageSize: parseInt(pageSize),
        district,
        minHeight: minHeight ? parseInt(minHeight) : null
      });
      res.json({ success: true, ...result });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /api/koudai/stats/districts
  async getDistrictStats(req, res) {
    try {
      const stats = await dao.getDistrictStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /api/koudai/health
  async health(req, res) {
    const result = await dao.healthCheck();
    const statusCode = result.status === 'ok' ? 200 : 503;
    res.status(statusCode).json(result);
  }
};

// Express 路由注册
function registerRoutes(app) {
  app.get('/api/koudai/search', routes.search);
  app.get('/api/koudai/building/:id', routes.getBuilding);
  app.get('/api/koudai/buildings', routes.listBuildings);
  app.get('/api/koudai/stats/districts', routes.getDistrictStats);
  app.get('/api/koudai/health', routes.health);
  
  console.log('✅ 口袋幕墙 API 路由已注册');
  console.log('   GET /api/koudai/search?q=关键词');
  console.log('   GET /api/koudai/building/:id');
  console.log('   GET /api/koudai/buildings');
  console.log('   GET /api/koudai/stats/districts');
  console.log('   GET /api/koudai/health');
}

module.exports = { registerRoutes, routes };
