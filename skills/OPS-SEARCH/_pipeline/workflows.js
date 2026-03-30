/**
 * Pipeline 工作流定义（仅依赖 skills/OPS-SEARCH 内已实现 Node 入口的 Skill）
 *
 * 说明：文案/客户/售后由 skills/ 下对应 Markdown Skill 承担，不在此编排。
 */

const { SkillPipeline } = require('./pipeline-engine');

const workflows = {

  /** 抖音创作者：登录检测 → 账号概览 */
  douyinAccountOverview: {
    name: 'douyinAccountOverview',
    description: '抖音创作者后台：登录检测 → 账号概览',
    version: '2.0.0',
    input: {},
    steps: [
      { name: 'check-login', action: 'douyin-ops.checkLogin' },
      { name: 'account-overview', action: 'douyin-ops.accountOverview' }
    ]
  },

  /** 抖音创作者：登录检测 → 视频列表（可在 input 中传 limit 等，由 action 消费） */
  douyinVideoList: {
    name: 'douyinVideoList',
    description: '抖音创作者后台：登录检测 → 作品列表',
    version: '2.0.0',
    input: {},
    steps: [
      { name: 'check-login', action: 'douyin-ops.checkLogin' },
      { name: 'video-list', action: 'douyin-ops.videoList' }
    ]
  },

  /** 小红书公开侧：关键词搜索（run 时请在 initialContext 提供 query） */
  xhsSearchByKeyword: {
    name: 'xhsSearchByKeyword',
    description: '小红书搜索：关键词检索（竞品/话题入口）',
    version: '2.0.0',
    input: { query: 'string' },
    steps: [
      { name: 'search', action: 'xiaohongshu-search.search' }
    ]
  },

  /** 小红书创作者：登录检测 → 账号概览 */
  xhsAccountOverview: {
    name: 'xhsAccountOverview',
    description: '小红书创作者后台：登录检测 → 账号概览',
    version: '2.0.0',
    input: {},
    steps: [
      { name: 'check-login', action: 'xiaohongshu-ops.checkLogin' },
      { name: 'account-overview', action: 'xiaohongshu-ops.accountOverview' }
    ]
  }
};

const runWorkflow = async (workflowName, input, context) => {
  const workflow = workflows[workflowName];
  if (!workflow) {
    throw new Error(`Workflow ${workflowName} not found`);
  }

  console.log(`[Workflow] Starting: ${workflow.name}`);
  console.log(`[Workflow] Input:`, input);

  const pipeline = new SkillPipeline({
    name: workflow.name,
    description: workflow.description,
    steps: workflow.steps,
    actions: {} // 支持 $ref 引用
  });

  const initialContext = {
    ...input,
    ...context
  };

  const result = await pipeline.run(initialContext);

  console.log(`[Workflow] Completed: ${workflow.name}`);
  console.log(`[Workflow] Status: ${result.status}`);
  console.log(`[Workflow] Duration: ${result.duration}ms`);

  return result;
};

const getWorkflow = (name) => workflows[name];

const listWorkflows = () => {
  return Object.entries(workflows).map(([name, wf]) => ({
    name,
    description: wf.description,
    version: wf.version,
    steps: wf.steps.length
  }));
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { workflows, runWorkflow, getWorkflow, listWorkflows };
}
