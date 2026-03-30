/**
 * 用户主页采集（竞品账号）
 */

const BaseAction = require('./base');

class UserProfileAction extends BaseAction {
  constructor() {
    super();
    this.name = 'userProfile';
  }

  async execute(context = {}) {
    this.log('info', '采集用户主页数据');

    const script = `
      () => {
        const data = {
          userId: null,
          nickname: null,
          xhsId: null,
          fans: null,
          likes: null,
          notes: null,
          bio: null
        };

        // 从 URL 提取 userId
        const urlMatch = window.location.href.match(/user\\/profile\\/([^/?]+)/);
        if (urlMatch) data.userId = urlMatch[1];

        // 昵称
        const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"], h1');
        if (nicknameEl) data.nickname = nicknameEl.textContent.trim();

        // 小红书号
        const text = document.body.innerText;
        const xhsIdMatch = text.match(/小红书号[：:]\\s*(\\w+)/);
        if (xhsIdMatch) data.xhsId = xhsIdMatch[1];

        // 数字在标签前面
        const statEls = document.querySelectorAll('[class*="stat"], [class*="number"]');
        statEls.forEach(el => {
          const label = el.textContent || '';
          const numEl = el.querySelector('[class*="num"], span');
          if (numEl) {
            const num = numEl.textContent.trim();
            if (/粉丝/.test(label)) data.fans = num;
            if (/获赞/.test(label)) data.likes = num;
            if (/笔记/.test(label)) data.notes = num;
          }
        });

        // 简介
        const bioEl = document.querySelector('[class*="bio"], [class*="desc"]');
        if (bioEl) data.bio = bioEl.textContent.trim();

        return data;
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取用户数据');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'USER_PROFILE_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = UserProfileAction;
