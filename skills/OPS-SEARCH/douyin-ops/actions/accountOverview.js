/**
 * 账号概览数据采集
 */

const BaseAction = require('./base');

class AccountOverviewAction extends BaseAction {
  constructor() {
    super();
    this.name = 'accountOverview';
  }

  async execute(context = {}) {
    this.log('info', '采集账号概览数据');

    const script = `
      () => {
        const text = document.body.innerText;

        // 提取抖音号
        const douyinIdMatch = text.match(/抖音号[：:]\s*(\w+)/);
        const douyinId = douyinIdMatch ? douyinIdMatch[1] : null;

        // 提取MCN机构
        const mcnMatch = text.match(/所属MCN[：:]\s*([^\s\n]{2,20})/);
        const mcn = mcnMatch ? mcnMatch[1] : null;

        // 提取昵称
        const nicknameEl = document.querySelector('[class*="nickname"], [class*="name"], h1');
        const nickname = nicknameEl ? nicknameEl.textContent.trim() : null;

        // 提取关注/粉丝/获赞
        const nums = text.match(/[\d,]+/g)?.map(n => parseInt(n.replace(/,/g, ''))) || [];

        let following = null, fans = null, likes = null;

        if (nums.length >= 3) {
          const smallNums = nums.filter(n => n > 0 && n < 10000);
          const midNums = nums.filter(n => n >= 100 && n < 10000000);
          const largeNums = nums.filter(n => n >= 10000);

          following = smallNums[0] || nums[0];
          fans = midNums[0] || nums[1];
          likes = largeNums.sort((a, b) => b - a)[0] || nums[2];
        }

        return {
          douyinId,
          mcn,
          nickname,
          following,
          fans,
          likes
        };
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取账号数据');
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
