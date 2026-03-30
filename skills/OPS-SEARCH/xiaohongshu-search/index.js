/**
 * 小红书搜索与竞品分析 Skill v1.0
 * 
 * 统一导出，提供：
 * - actions: 所有动作
 * - workflows: 预定义工作流
 * - templates: 输出模板
 * - extractor: 提取器（用于注入页面）
 */

const { actions, executeAction, listActions } = require('./actions');
const { workflows, runWorkflow: runWorkflowFromModule, getWorkflow, listWorkflows } = require('./workflows');
const Templates = require('./templates');
const XHSSearchExtractor = require('./extractor');

// Skill 信息
const SKILL_INFO = {
  name: 'xiaohongshu-search',
  version: '1.0.0',
  description: '小红书搜索与竞品分析',
  platform: 'xiaohongshu',
  type: 'search',
  author: 'ops-director'
};

/**
 * 运行指定动作
 */
async function run(actionName, context = {}) {
  console.log(`[xiaohongshu-search] Running action: ${actionName}`);
  return await executeAction(actionName, context);
}

/**
 * 运行指定工作流
 */
async function runWorkflow(workflowName, context = {}) {
  console.log(`[xiaohongshu-search] Running workflow: ${workflowName}`);
  return await runWorkflowFromModule(workflowName, context);
}

/**
 * 执行并格式化输出
 */
async function runAndFormat(workflowName, context = {}) {
  const result = await runWorkflow(workflowName, context);

  if (result.status === 'error') {
    return `❌ 执行失败: ${result.error}`;
  }

  if (result.status === 'requires_login') {
    return '⚠️ 需要登录，请扫码后重试';
  }

  if (workflowName === 'competitorOverview') {
    return formatCompetitorOverview(result);
  }

  if (workflowName === 'keywordAnalysis') {
    return formatKeywordAnalysis(result);
  }

  return JSON.stringify(result, null, 2);
}

/**
 * 格式化竞品账号概览
 */
function formatCompetitorOverview(result) {
  const lines = [];

  lines.push('\n📊 竞品账号概览\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');

  const profile = result.results?.profile?.data;
  if (profile) {
    lines.push(`  昵称：${profile.nickname || '未知'}`);
    lines.push(`  小红书号：${profile.xhsId || '未知'}`);
    lines.push(`  粉丝：${Templates._formatNumber(profile.fans)}`);
    lines.push(`  获赞与收藏：${Templates._formatNumber(profile.likes)}`);
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');

  const notes = result.results?.notes?.data?.results || [];
  if (notes.length > 0) {
    lines.push('\n📝 近期笔记：\n');
    notes.slice(0, 5).forEach((note, idx) => {
      const title = note.title?.length > 25 ? note.title.slice(0, 22) + '...' : note.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     赞 ${note.likes} | 藏 ${note.collects}`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * 格式化关键词分析
 */
function formatKeywordAnalysis(result) {
  const lines = [];
  const summary = result.summary || {};

  lines.push('\n🔍 关键词分析\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push(`  关键词：${summary.keyword}`);
  lines.push(`  结果数：${summary.totalResults}`);
  lines.push(`  平均点赞：${Templates._formatNumber(summary.avgLikes)}`);
  lines.push(`  平均收藏：${Templates._formatNumber(summary.avgCollects)}`);

  lines.push('\n━━━━━━━━━━━━━━━━━━━━━━━');

  if (summary.topItems && summary.topItems.length > 0) {
    lines.push('\n🔥 TOP 5 内容：\n');
    summary.topItems.forEach((item, idx) => {
      const title = item.title?.length > 30 ? item.title.slice(0, 27) + '...' : item.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     赞 ${item.likes} | 藏 ${item.collects}`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

// 导出
module.exports = {
  SKILL_INFO,
  actions,
  run,
  listActions,
  workflows,
  runWorkflow,
  runAndFormat,
  getWorkflow,
  listWorkflows,
  Templates,
  extractor: XHSSearchExtractor,
  checkLogin: (ctx) => run('checkLogin', ctx),
  search: (ctx) => run('search', ctx),
  userProfile: (ctx) => run('userProfile', ctx),
  noteDetail: (ctx) => run('noteDetail', ctx)
};
