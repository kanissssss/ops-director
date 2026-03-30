/**
 * 数据中心概览采集
 * 
 * 关键：必须使用 [role="tabpanel"] 隔离"播放量"标签
 */

const BaseAction = require('./base');

class DataOverviewAction extends BaseAction {
  constructor() {
    super();
    this.name = 'dataOverview';
  }

  async execute(context = {}) {
    this.log('info', '采集数据中心概览');

    const script = `
      () => {
        // 关键：必须隔离 [role="tabpanel"]
        const panel = document.querySelector('[role="tabpanel"]');
        if (!panel) {
          return { error: '数据中心面板未找到，请确保在数据中心页面' };
        }

        const text = panel.innerText;

        const data = {
          play: null,
          like: null,
          comment: null,
          share: null
        };

        // 播放量（隔离区域内）
        const playMatch = text.match(/播放[^\\d]*([\\d,]+)/);
        if (playMatch) {
          data.play = playMatch[1];
        }

        // 点赞/评论/分享
        const interactMatch = text.match(/(?:点赞|评论|分享)[^\\d]*([\\d,]+)/g);
        if (interactMatch) {
          interactMatch.forEach(m => {
            if (/点赞/.test(m)) {
              data.like = m.match(/([\\d,]+)/)?.[1];
            }
            if (/评论/.test(m)) {
              data.comment = m.match(/([\\d,]+)/)?.[1];
            }
            if (/分享/.test(m)) {
              data.share = m.match(/([\\d,]+)/)?.[1];
            }
          });
        }

        return data;
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取数据中心数据');
      }

      if (result.error) {
        return this.error(result.error, 'DATA_PANEL_NOT_FOUND');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'DATA_OVERVIEW_FAILED');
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
