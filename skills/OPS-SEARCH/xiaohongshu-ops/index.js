/**
 * 小红书运营 Skill v1.0
 * 
 * 统一导出，提供：
 * - actions: 所有动作
 * - workflows: 预定义工作流
 * - templates: 输出模板
 * - extractor: 提取器（用于注入页面）
 * 
 * 使用方式：
 * 
 * // Node.js 环境
 * const xhsOps = require('./xiaohongshu-ops');
 * const result = await xhsOps.run('accountOverview');
 * 
 * // 浏览器环境（OpenClaw evaluate）
 * xhsExtractor.noteList()
 */

const { actions, executeAction, listActions } = require('./actions');
const { workflows, runWorkflow: runWorkflowFromModule, getWorkflow, listWorkflows } = require('./workflows');
const Templates = require('./templates');
const XHSExtractor = require('./extractor');

// Skill 信息
const SKILL_INFO = {
  name: 'xiaohongshu-ops',
  version: '1.0.0',
  description: '小红书运营数据采集与分析',
  platform: 'xiaohongshu',
  author: 'ops-director'
};

/**
 * 运行指定动作
 */
async function run(actionName, context = {}) {
  console.log(`[xiaohongshu-ops] Running action: ${actionName}`);
  return await executeAction(actionName, context);
}

/**
 * 运行指定工作流
 */
async function runWorkflow(workflowName, context = {}) {
  console.log(`[xiaohongshu-ops] Running workflow: ${workflowName}`);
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

  // 根据工作流类型格式化输出
  if (workflowName === 'accountOverview') {
    return formatAccountOverview(result);
  }
  
  if (workflowName === 'noteAnalysis') {
    return formatNoteAnalysis(result);
  }
  
  if (workflowName === 'contentReport') {
    return formatContentReport(result);
  }

  return JSON.stringify(result, null, 2);
}

/**
 * 格式化账号概览输出
 */
function formatAccountOverview(result) {
  const lines = [];
  
  lines.push('\n📊 小红书账号概览\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
  
  const account = result.results?.account?.data;
  if (account) {
    lines.push(`  昵称：${account.nickname || '未知'}`);
    lines.push(`  小红书号：${account.xhsId || '未知'}`);
    lines.push(`  粉丝：${account.fans || '未知'}`);
    lines.push(`  获赞与收藏：${account.likes || '未知'}`);
    lines.push(`  笔记数：${account.notes || '未知'}`);
  }
  
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
  
  const notes = result.results?.noteList?.data || [];
  if (notes.length > 0) {
    lines.push('\n📝 最新笔记 TOP5：\n');
    notes.slice(0, 5).forEach((note, idx) => {
      const title = note.title?.length > 25 ? note.title.slice(0, 22) + '...' : note.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     浏览 ${note.views || '-'} | 赞 ${note.likes || '-'} | 藏 ${note.collects || '-'}`);
    });
  }
  
  lines.push('');
  return lines.join('\n');
}

/**
 * 格式化笔记分析输出
 */
function formatNoteAnalysis(result) {
  const lines = [];
  
  lines.push('\n📈 笔记分析报告\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');
  
  const summary = result.summary || {};
  lines.push(`  分析笔记数：${summary.totalNotes || 0}`);
  
  if (summary.topNotes && summary.topNotes.length > 0) {
    lines.push('\n🔥 TOP 3 笔记：\n');
    summary.topNotes.forEach((note, idx) => {
      const title = note.title?.length > 25 ? note.title.slice(0, 22) + '...' : note.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     浏览 ${note.views || '-'} | 互动 ${note.score?.toFixed(0) || '-'}`);
    });
  }
  
  lines.push('\n━━━━━━━━━━━━━━━━━━━━━━━');
  lines.push('');
  
  return lines.join('\n');
}

/**
 * 格式化内容报告输出
 */
function formatContentReport(result) {
  const report = result.report;
  if (!report) return '无法生成报告';
  
  const lines = [];
  const info = report.basicInfo || {};
  const stats = report.stats || {};
  
  lines.push('\n╔══════════════════════════════════════════════════════════╗');
  lines.push('║           小红书内容分析报告                            ║');
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push(`║  账号：${(info.nickname || '未知').padEnd(15)}  粉丝：${(info.fans || '未知').padEnd(10)}      ║`);
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push('║  📊 数据概览                                            ║');
  lines.push(`║  分析笔记：${String(stats.analyzedNotes || 0).padEnd(15)}                            ║`);
  lines.push(`║  总浏览量：${Templates._formatNumber(stats.totalViews || 0).padEnd(15)}                            ║`);
  lines.push(`║  总点赞：${Templates._formatNumber(stats.totalLikes || 0).padEnd(15)}                            ║`);
  lines.push(`║  总收藏：${Templates._formatNumber(stats.totalCollects || 0).padEnd(15)}                            ║`);
  lines.push(`║  总评论：${Templates._formatNumber(stats.totalComments || 0).padEnd(15)}                            ║`);
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push('║  📈 平均数据                                            ║');
  lines.push(`║  平均浏览：${Templates._formatNumber(stats.avgViews || 0).padEnd(15)}                            ║`);
  lines.push(`║  平均点赞：${Templates._formatNumber(stats.avgLikes || 0).padEnd(15)}                            ║`);
  lines.push('╚══════════════════════════════════════════════════════════╝');
  lines.push('');
  
  return lines.join('\n');
}

// 导出
module.exports = {
  // Skill 信息
  SKILL_INFO,
  
  // 动作
  actions,
  run,
  listActions,
  
  // 工作流
  workflows,
  runWorkflow,
  runAndFormat,
  getWorkflow,
  listWorkflows,
  
  // 模板
  Templates,
  
  // 提取器
  extractor: XHSExtractor,
  
  // 快捷方法
  checkLogin: (ctx) => run('checkLogin', ctx),
  accountOverview: (ctx) => run('accountOverview', ctx),
  noteList: (ctx) => run('noteList', ctx),
  noteDetail: (ctx) => run('noteDetail', ctx),
  fanAnalysis: (ctx) => run('fanAnalysis', ctx),
  dataOverview: (ctx) => run('dataOverview', ctx),
  commentAnalysis: (ctx) => run('commentAnalysis', ctx)
};
