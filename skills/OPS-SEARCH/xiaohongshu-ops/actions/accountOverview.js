/**
 * 账号概览数据采集
 * 
 * 页面：https://creator.xiaohongshu.com/new/home
 */

const BaseAction = require('./base');

class AccountOverviewAction extends BaseAction {
  constructor() {
    super();
    this.name = 'accountOverview';
    this.url = 'https://creator.xiaohongshu.com/new/home';
  }

  async execute(context = {}) {
    this.log('info', '采集账号概览数据');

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
          fans: null,
          follows: null,
          likes: null,
          notes: null,
          xhsId: null,
          nickname: null
        };

        // 数字在标签前面，使用 findAfter 模式
        const findAfter = (keyword) => {
          for (let i = 0; i < leaves.length; i++) {
            if (keyword.test(leaves[i])) {
              const next = leaves[i + 1];
              if (next && /^\\d+(\\.\\d+)?[万]?$/.test(next.trim())) {
                return next.trim();
              }
            }
          }
          return null;
        };

        data.fans = findAfter(/粉丝/);
        data.follows = findAfter(/关注/);
        data.likes = findAfter(/获赞与收藏/);
        data.notes = findAfter(/笔记/);
        data.xhsId = findAfter(/小红书号/);

        // 昵称通常在页面头部
        const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"], h1');
        data.nickname = nicknameEl?.textContent?.trim() || '未找到';

        // 额外提取：今日数据
        const todayStats = {};
        const todayKeywords = ['今日浏览', '今日点赞', '今日收藏', '今日评论'];
        todayKeywords.forEach(kw => {
          const idx = leaves.findIndex(t => t.includes(kw.replace('今日', '')));
          if (idx >= 0) {
            const key = kw.replace('今日', 'today');
            todayStats[key] = leaves[idx - 1]?.match(/\\d+/) ? leaves[idx - 1] : null;
          }
        });

        return { ...data, todayStats };
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result || !result.nickname) {
        return this.error('无法获取账号数据，请检查是否已登录', 'ACCOUNT_DATA_FAILED');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'ACCOUNT_OVERVIEW_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = AccountOverviewAction;
