/**
 * 抖音运营工作流
 * 
 * 预定义工作流：
 * 1. accountOverview - 账号概览完整采集
 * 2. videoAnalysis - 视频分析完整流程
 * 3. contentReport - 内容分析报告
 */

const { executeAction } = require('./actions');

const workflows = {

  /**
   * 账号概览工作流
   * 采集账号基础数据 + 视频列表
   */
  accountOverview: {
    name: 'accountOverview',
    description: '采集账号概览：基础信息 + 视频列表',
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

      // 3. 采集视频列表（前10条）
      const videoListResult = await executeAction('videoList', { ...context, limit: 10 });
      results.videoList = videoListResult;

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
        douyinId: account.douyinId,
        nickname: account.nickname,
        fans: account.fans,
        likes: account.likes,
        following: account.following,
        mcn: account.mcn,
        recentVideos: results.videoList?.data?.videos?.slice(0, 5) || []
      };
    }
  },

  /**
   * 视频分析工作流
   * 采集视频列表 → 数据分析
   */
  videoAnalysis: {
    name: 'videoAnalysis',
    description: '视频分析：列表 → 数据 → 排名',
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

      // 2. 采集视频列表
      const videoLimit = context.videoLimit || 10;
      const videoListResult = await executeAction('videoList', { ...context, limit: videoLimit });
      results.videoList = videoListResult;

      if (!videoListResult.data?.videos || videoListResult.data.videos.length === 0) {
        return {
          status: 'error',
          message: '无法获取视频列表',
          results
        };
      }

      // 3. 采集数据中心
      const dataOverviewResult = await executeAction('dataOverview', context);
      results.dataOverview = dataOverviewResult;

      // 4. 分析高表现视频
      const topVideos = this._findTopVideos(videoListResult.data.videos);
      results.topVideos = topVideos;

      return {
        status: 'success',
        workflow: 'videoAnalysis',
        results,
        summary: this._generateSummary(results)
      };
    },

    _findTopVideos(videos) {
      if (!videos || videos.length === 0) return [];

      return videos
        .map(video => {
          const play = parseInt(String(video.play).replace(/[万,]/g, '')) || 0;
          const like = parseInt(String(video.like).replace(/[万,]/g, '')) || 0;
          const comment = parseInt(String(video.comment).replace(/[万,]/g, '')) || 0;

          // 综合得分：播放*0.1 + 点赞*1 + 评论*3
          const score = play * 0.1 + like * 1 + comment * 3;

          return { ...video, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
    },

    _generateSummary(results) {
      const topVideos = results.topVideos || [];
      const totalVideos = results.videoList?.data?.videos?.length || 0;

      return {
        totalVideos,
        topVideo: topVideos[0] || null,
        topVideos: topVideos.slice(0, 3),
        dataOverview: results.dataOverview?.data || null
      };
    }
  },

  /**
   * 内容分析报告工作流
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

      // 3. 采集视频列表
      const videoListResult = await executeAction('videoList', { ...context, limit: 20 });
      results.videoList = videoListResult;

      // 4. 采集数据中心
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
      const videos = results.videoList?.data?.videos || [];
      const overview = results.dataOverview?.data || {};

      // 计算统计数据
      const totalPlay = videos.reduce((sum, v) => sum + (parseInt(String(v.play).replace(/[万,]/g, '')) || 0), 0);
      const totalLike = videos.reduce((sum, v) => sum + (parseInt(String(v.like).replace(/[万,]/g, '')) || 0), 0);
      const totalComment = videos.reduce((sum, v) => sum + (parseInt(String(v.comment).replace(/[万,]/g, '')) || 0), 0);

      // TOP 视频
      const topByPlay = [...videos]
        .map(v => ({ ...v, _play: parseInt(String(v.play).replace(/[万,]/g, '')) || 0 }))
        .sort((a, b) => b._play - a._play)
        .slice(0, 5);

      const topByInteraction = videos
        .map(v => ({
          ...v,
          interaction: (parseInt(String(v.like).replace(/[万,]/g, '')) || 0) +
                       (parseInt(String(v.comment).replace(/[万,]/g, '')) || 0)
        }))
        .sort((a, b) => b.interaction - a.interaction)
        .slice(0, 5);

      return {
        basicInfo: {
          douyinId: account.douyinId,
          nickname: account.nickname,
          fans: account.fans,
          likes: account.likes,
          following: account.following,
          mcn: account.mcn
        },
        stats: {
          analyzedVideos: videos.length,
          totalPlay,
          totalLike,
          totalComment,
          avgPlay: videos.length > 0 ? Math.round(totalPlay / videos.length) : 0,
          avgLike: videos.length > 0 ? Math.round(totalLike / videos.length) : 0
        },
        topVideos: {
          byPlay: topByPlay,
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
