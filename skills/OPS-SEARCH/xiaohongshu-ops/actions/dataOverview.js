/**
 * 数据看板采集
 * 
 * 页面：创作者后台 - 数据看板
 */

const BaseAction = require('./base');

class DataOverviewAction extends BaseAction {
  constructor() {
    super();
    this.name = 'dataOverview';
  }

  async execute(context = {}) {
    const period = context.period || '7days'; // 7days | 30days
    this.log('info', `采集数据看板，近${period === '7days' ? '7' : '30'}天`);

    const extractScript = `
      () => {
        const leaves = [];
        document.querySelectorAll('*').forEach(el => {
          if (el.children.length === 0 && el.textContent) {
            const t = el.textContent.trim();
            if (t && t.length > 0 && t.length < 50) {
              leaves.push(t);
            }
          }
        });

        const data = {
          periodViews: null,
          periodLikes: null,
          periodCollects: null,
          periodComments: null,
          periodShares: null,
          periodFans: null,
          avgCtr: null,
          avgInteractionRate: null
        };

        // 数字在前模式
        const findAfter = (keyword) => {
          for (let i = 0; i < leaves.length; i++) {
            if (keyword.test(leaves[i])) {
              const next = leaves[i + 1];
              if (next && /^[\d.]+[万]?$/.test(next.trim())) {
                return next.trim();
              }
            }
          }
          return null;
        };

        data.periodViews = findAfter(/浏览/);
        data.periodLikes = findAfter(/点赞/);
        data.periodCollects = findAfter(/收藏/);
        data.periodComments = findAfter(/评论/);
        data.periodShares = findAfter(/分享/);
        data.periodFans = findAfter(/粉丝/);
        data.avgCtr = findAfter(/点击率/);
        data.avgInteractionRate = findAfter(/互动率/);

        // 查找图表数据（如果有的话）
        const chartData = [];
        const chartContainers = document.querySelectorAll('canvas, [class*="chart"], [class*="graph"]');
        if (chartContainers.length > 0) {
          data.hasChart = true;
        }

        return data;
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result) {
        return this.error('无法获取数据看板', 'DATA_OVERVIEW_FAILED');
      }

      return this.success(result, { period });
    } catch (error) {
      return this.error(error.message, 'DATA_OVERVIEW_EXEC_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = DataOverviewAction;
