/**
 * 小红书运营工作流
 * 
 * 预定义工作流：
 * 1. accountOverview - 账号概览完整采集
 * 2. noteAnalysis - 笔记分析完整流程
 * 3. fanAnalysis - 粉丝分析流程
 * 4. contentReport - 内容分析报告
 */

const { executeAction } = require('./actions');

const workflows = {

  /**
   * 账号概览工作流
   * 采集账号基础数据 + 今日数据
   */
  accountOverview: {
    name: 'accountOverview',
    description: '采集账号概览：基础信息 + 今日数据',
    version: '1.0.0',

    async run(context = {}) {
      const results = {};

      // 1. 检查登录状态
      const loginResult = await executeAction('checkLogin', context);
      results.login = loginResult;

      if (loginResult.status === 'partial' && loginResult.requiresLogin) {
        return {
          status: 'requires_login',
          message: '需要登录才能继续',
          results
        };
      }

      // 2. 采集账号概览数据
      const accountResult = await executeAction('accountOverview', context);
      results.account = accountResult;

      // 3. 采集笔记列表（前10条）
      const noteListResult = await executeAction('noteList', { ...context, limit: 10 });
      results.noteList = noteListResult;

      // 汇总
      return {
        status: 'success',
        workflow: 'accountOverview',
        results,
        summary: this._generateSummary(results)
      };
    },

    _generateSummary(results) {
      if (!results.account?.data) return null;

      const account = results.account.data;
      return {
        nickname: account.nickname,
        fans: account.fans,
        notes: account.notes,
        likes: account.likes,
        recentNotes: results.noteList?.data?.slice(0, 5) || []
      };
    }
  },

  /**
   * 笔记分析工作流
   * 采集笔记列表 → 采集详情 → 评论分析
   */
  noteAnalysis: {
    name: 'noteAnalysis',
    description: '笔记分析完整流程：列表 → 详情 → 评论',
    version: '1.0.0',

    async run(context = {}) {
      const results = {};
      const noteLimit = context.noteLimit || 10;

      // 1. 检查登录
      const loginResult = await executeAction('checkLogin', context);
      results.login = loginResult;

      if (loginResult.status === 'partial' && loginResult.requiresLogin) {
        return {
          status: 'requires_login',
          message: '需要登录才能继续',
          results
        };
      }

      // 2. 采集笔记列表
      const noteListResult = await executeAction('noteList', { ...context, limit: noteLimit });
      results.noteList = noteListResult;

      if (!noteListResult.data || noteListResult.data.length === 0) {
        return {
          status: 'error',
          message: '无法获取笔记列表',
          results
        };
      }

      // 3. 采集数据看板
      const dataOverviewResult = await executeAction('dataOverview', context);
      results.dataOverview = dataOverviewResult;

      // 4. 分析高表现笔记
      const topNotes = this._findTopNotes(noteListResult.data);
      results.topNotes = topNotes;

      return {
        status: 'success',
        workflow: 'noteAnalysis',
        results,
        summary: this._generateSummary(results)
      };
    },

    _findTopNotes(notes) {
      if (!notes || notes.length === 0) return [];

      return notes
        .map(note => {
          const views = parseInt(note.views) || 0;
          const likes = parseInt(note.likes) || 0;
          const collects = parseInt(note.collects) || 0;
          const comments = parseInt(note.comments) || 0;
          
          // 综合得分
          const score = views * 0.1 + likes * 1 + collects * 2 + comments * 3;
          
          return { ...note, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    },

    _generateSummary(results) {
      const topNotes = results.topNotes || [];
      const totalNotes = results.noteList?.data?.length || 0;

      return {
        totalNotes,
        topNote: topNotes[0] || null,
        topNotes: topNotes.slice(0, 3),
        dataOverview: results.dataOverview?.data || null
      };
    }
  },

  /**
   * 粉丝分析工作流
   */
  fanAnalysis: {
    name: 'fanAnalysis',
    description: '粉丝分析：画像 + 增长 + 活跃时间',
    version: '1.0.0',

    async run(context = {}) {
      const results = {};

      // 1. 检查登录
      const loginResult = await executeAction('checkLogin', context);
      results.login = loginResult;

      if (loginResult.status === 'partial' && loginResult.requiresLogin) {
        return {
          status: 'requires_login',
          message: '需要登录才能继续',
          results
        };
      }

      // 2. 采集粉丝数据
      const fanResult = await executeAction('fanAnalysis', context);
      results.fanData = fanResult;

      // 3. 采集账号基础数据
      const accountResult = await executeAction('accountOverview', context);
      results.account = accountResult;

      return {
        status: 'success',
        workflow: 'fanAnalysis',
        results,
        summary: this._generateSummary(results)
      };
    },

    _generateSummary(results) {
      const fanData = results.fanData?.data || {};
      const account = results.account?.data || {};

      return {
        fans: account.fans,
        genderDistribution: fanData.gender,
        ageDistribution: fanData.age,
        topRegions: fanData.regions?.slice(0, 5),
        activeTime: fanData.activeTime,
        growth: fanData.growth
      };
    }
  },

  /**
   * 内容分析报告工作流
   * 生成完整的内容分析报告
   */
  contentReport: {
    name: 'contentReport',
    description: '生成完整的内容分析报告',
    version: '1.0.0',

    async run(context = {}) {
      const results = {};

      // 1. 检查登录
      const loginResult = await executeAction('checkLogin', context);
      results.login = loginResult;

      if (loginResult.status === 'partial' && loginResult.requiresLogin) {
        return {
          status: 'requires_login',
          message: '需要登录才能继续',
          results
        };
      }

      // 2. 采集账号数据
      const accountResult = await executeAction('accountOverview', context);
      results.account = accountResult;

      // 3. 采集笔记列表
      const noteListResult = await executeAction('noteList', { ...context, limit: 20 });
      results.noteList = noteListResult;

      // 4. 采集数据看板
      const dataOverviewResult = await executeAction('dataOverview', context);
      results.dataOverview = dataOverviewResult;

      // 5. 生成报告
      const report = this._generateReport(results);

      return {
        status: 'success',
        workflow: 'contentReport',
        results,
        report
      };
    },

    _generateReport(results) {
      const account = results.account?.data || {};
      const notes = results.noteList?.data || [];
      const overview = results.dataOverview?.data || {};

      // 计算统计数据
      const totalViews = notes.reduce((sum, n) => sum + (parseInt(n.views) || 0), 0);
      const totalLikes = notes.reduce((sum, n) => sum + (parseInt(n.likes) || 0), 0);
      const totalCollects = notes.reduce((sum, n) => sum + (parseInt(n.collects) || 0), 0);
      const totalComments = notes.reduce((sum, n) => sum + (parseInt(n.comments) || 0), 0);

      // TOP 笔记
      const topByViews = [...notes].sort((a, b) => (parseInt(b.views) || 0) - (parseInt(a.views) || 0)).slice(0, 5);
      const topByInteraction = notes
        .map(n => ({
          ...n,
          interaction: (parseInt(n.likes) || 0) + (parseInt(n.collects) || 0) + (parseInt(n.comments) || 0)
        }))
        .sort((a, b) => b.interaction - a.interaction)
        .slice(0, 5);

      return {
        basicInfo: {
          nickname: account.nickname,
          fans: account.fans,
          notes: account.notes,
          likes: account.likes,
          xhsId: account.xhsId
        },
        stats: {
          analyzedNotes: notes.length,
          totalViews,
          totalLikes,
          totalCollects,
          totalComments,
          avgViews: notes.length > 0 ? Math.round(totalViews / notes.length) : 0,
          avgLikes: notes.length > 0 ? Math.round(totalLikes / notes.length) : 0
        },
        topNotes: {
          byViews: topByViews,
          byInteraction: topByInteraction
        },
        periodData: overview,
        generatedAt: new Date().toISOString()
      };
    }
  }
};

/**
 * 运行工作流
 */
const runWorkflow = async (workflowName, context = {}) => {
  const workflow = workflows[workflowName];
  if (!workflow) {
    throw new Error(`Workflow ${workflowName} not found`);
  }

  console.log(`[Workflow] Starting: ${workflow.name}`);
  console.log(`[Workflow] Description: ${workflow.description}`);

  try {
    const result = await workflow.run(context);
    console.log(`[Workflow] Completed: ${workflow.name}, status: ${result.status}`);
    return result;
  } catch (error) {
    console.error(`[Workflow] Failed: ${workflow.name}`, error);
    return {
      status: 'error',
      workflow: workflow.name,
      error: error.message
    };
  }
};

/**
 * 获取工作流定义
 */
const getWorkflow = (name) => workflows[name];

/**
 * 列出所有工作流
 */
const listWorkflows = () => {
  return Object.entries(workflows).map(([name, wf]) => ({
    name,
    description: wf.description,
    version: wf.version
  }));
};

module.exports = {
  workflows,
  runWorkflow,
  getWorkflow,
  listWorkflows
};
