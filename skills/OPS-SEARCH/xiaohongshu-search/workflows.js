/**
 * 小红书搜索工作流
 * 
 * 预定义工作流：
 * 1. competitorOverview - 竞品账号概览
 * 2. keywordAnalysis - 关键词分析
 * 3. contentResearch - 内容调研
 */

const { executeAction } = require('./actions');

const workflows = {

  /**
   * 竞品账号概览工作流
   */
  competitorOverview: {
    name: 'competitorOverview',
    description: '采集竞品账号概览：基础信息 + 笔记列表',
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

      // 2. 采集用户主页数据
      const profileResult = await executeAction('userProfile', context);
      results.profile = profileResult;

      // 3. 采集笔记列表（复用 search action）
      const noteLimit = context.noteLimit || 10;
      const searchResult = await executeAction('search', { ...context, limit: noteLimit });
      results.notes = searchResult;

      return {
        status: 'success',
        workflow: 'competitorOverview',
        results,
        summary: this._generateSummary(results)
      };
    },

    _generateSummary(results) {
      const profile = results.profile?.data || {};
      const notes = results.notes?.data?.results || [];

      return {
        nickname: profile.nickname,
        xhsId: profile.xhsId,
        fans: profile.fans,
        likes: profile.likes,
        notesCount: notes.length,
        recentNotes: notes.slice(0, 5)
      };
    }
  },

  /**
   * 关键词分析工作流
   */
  keywordAnalysis: {
    name: 'keywordAnalysis',
    description: '关键词分析：搜索结果 + 内容特征',
    version: '1.0.0',

    async run(context = {}) {
      const results = {};
      const keyword = context.keyword || '';
      const limit = context.limit || 20;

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

      // 2. 采集搜索结果
      const searchResult = await executeAction('search', { ...context, limit });
      results.search = searchResult;

      return {
        status: 'success',
        workflow: 'keywordAnalysis',
        results,
        summary: this._generateSummary(results, keyword)
      };
    },

    _generateSummary(results, keyword) {
      const items = results.search?.data?.results || [];

      // 计算平均数据
      const totalLikes = items.reduce((sum, item) => sum + (parseInt(item.likes) || 0), 0);
      const totalCollects = items.reduce((sum, item) => sum + (parseInt(item.collects) || 0), 0);

      return {
        keyword,
        totalResults: items.length,
        avgLikes: items.length > 0 ? Math.round(totalLikes / items.length) : 0,
        avgCollects: items.length > 0 ? Math.round(totalCollects / items.length) : 0,
        topItems: items.slice(0, 5)
      };
    }
  },

  /**
   * 内容调研工作流
   */
  contentResearch: {
    name: 'contentResearch',
    description: '内容调研：笔记详情 + 评论分析',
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

      // 2. 采集笔记详情
      const noteDetailResult = await executeAction('noteDetail', context);
      results.noteDetail = noteDetailResult;

      return {
        status: 'success',
        workflow: 'contentResearch',
        results,
        summary: this._generateSummary(results)
      };
    },

    _generateSummary(results) {
      const note = results.noteDetail?.data || {};

      return {
        noteId: note.noteId,
        title: note.title,
        author: note.author,
        likes: note.likes,
        collects: note.collects,
        comments: note.comments,
        tags: note.tags
      };
    }
  }
};

const runWorkflow = async (workflowName, context = {}) => {
  const workflow = workflows[workflowName];
  if (!workflow) {
    throw new Error(`Workflow ${workflowName} not found`);
  }

  console.log(`[Workflow] Starting: ${workflow.name}`);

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

const getWorkflow = (name) => workflows[name];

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
