/**
 * 抖音运营 Skill v1.0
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
 * const dyOps = require('./douyin-ops');
 * const result = await dyOps.run('accountOverview');
 * 
 * // 浏览器环境（OpenClaw evaluate）
 * dyExtractor.creatorAccount()
 */

const { actions, executeAction, listActions } = require('./actions');
const { workflows, runWorkflow: runWorkflowFromModule, getWorkflow, listWorkflows } = require('./workflows');
const Templates = require('./templates');
const DouyinExtractor = require('./extractor');

// Skill 信息
const SKILL_INFO = {
  name: 'douyin-ops',
  version: '1.0.0',
  description: '抖音运营数据采集与分析',
  platform: 'douyin',
  author: 'ops-director'
};

/**
 * 运行指定动作
 */
async function run(actionName, context = {}) {
  console.log(`[douyin-ops] Running action: ${actionName}`);
  return await executeAction(actionName, context);
}

/**
 * 运行指定工作流
 */
async function runWorkflow(workflowName, context = {}) {
  console.log(`[douyin-ops] Running workflow: ${workflowName}`);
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

  if (workflowName === 'videoAnalysis') {
    return formatVideoAnalysis(result);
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

  lines.push('\n📊 抖音账号概览\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');

  const account = result.results?.account?.data;
  if (account) {
    lines.push(`  抖音号：${account.douyinId || '未知'}`);
    lines.push(`  昵称：${account.nickname || '未知'}`);
    lines.push(`  MCN：${account.mcn || '无'}`);
    lines.push(`  粉丝：${Templates._formatNumber(account.fans)}`);
    lines.push(`  关注：${Templates._formatNumber(account.following)}`);
    lines.push(`  获赞：${Templates._formatNumber(account.likes)}`);
  }

  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');

  const videos = result.results?.videoList?.data?.videos || [];
  if (videos.length > 0) {
    lines.push('\n📹 最新视频 TOP5：\n');
    videos.slice(0, 5).forEach((video, idx) => {
      const title = video.title?.length > 25 ? video.title.slice(0, 22) + '...' : video.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     播放 ${video.play || '-'} | 赞 ${video.like || '-'}`);
    });
  }

  lines.push('');
  return lines.join('\n');
}

/**
 * 格式化视频分析输出
 */
function formatVideoAnalysis(result) {
  const lines = [];

  lines.push('\n📈 视频分析报告\n');
  lines.push('━━━━━━━━━━━━━━━━━━━━━━━');

  const summary = result.summary || {};
  lines.push(`  分析视频数：${summary.totalVideos || 0}`);

  if (summary.topVideos && summary.topVideos.length > 0) {
    lines.push('\n🔥 TOP 3 视频：\n');
    summary.topVideos.forEach((video, idx) => {
      const title = video.title?.length > 25 ? video.title.slice(0, 22) + '...' : video.title;
      lines.push(`  ${idx + 1}. ${title}`);
      lines.push(`     播放 ${video.play || '-'} | 互动得分 ${video.score?.toFixed(0) || '-'}`);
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
  lines.push('║           抖音内容分析报告                            ║');
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push(`║  账号：${(info.nickname || '未知').padEnd(15)}  粉丝：${(Templates._formatNumber(info.fans) || '未知').padEnd(10)}      ║`);
  lines.push(`║  抖音号：${(info.douyinId || '未知').padEnd(12)}  MCN：${(info.mcn || '无').padEnd(10)}      ║`);
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push('║  📊 数据概览                                            ║');
  lines.push(`║  分析视频：${String(stats.analyzedVideos || 0).padEnd(15)}                            ║`);
  lines.push(`║  总播放量：${(Templates._formatNumber(stats.totalPlay) || '-').padEnd(15)}                            ║`);
  lines.push(`║  总点赞：${(Templates._formatNumber(stats.totalLike) || '-').padEnd(15)}                            ║`);
  lines.push(`║  总评论：${(Templates._formatNumber(stats.totalComment) || '-').padEnd(15)}                            ║`);
  lines.push('╠══════════════════════════════════════════════════════════╣');
  lines.push('║  📈 平均数据                                            ║');
  lines.push(`║  平均播放：${(Templates._formatNumber(stats.avgPlay) || '-').padEnd(15)}                            ║`);
  lines.push(`║  平均点赞：${(Templates._formatNumber(stats.avgLike) || '-').padEnd(15)}                            ║`);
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
  extractor: DouyinExtractor,

  // 快捷方法
  checkLogin: (ctx) => run('checkLogin', ctx),
  accountOverview: (ctx) => run('accountOverview', ctx),
  videoList: (ctx) => run('videoList', ctx),
  dataOverview: (ctx) => run('dataOverview', ctx)
};
