/**
 * 登录状态检测
 */

const BaseAction = require('./base');

class CheckLoginAction extends BaseAction {
  constructor() {
    super();
    this.name = 'checkLogin';
  }

  async execute(context = {}) {
    this.log('info', '检查登录状态');

    const checkScript = `
      () => {
        const url = window.location.href;
        const bodyText = document.body.textContent || '';

        const isLoginPage = url.includes('login') ||
                            bodyText.includes('登录') ||
                            bodyText.includes('扫码') ||
                            bodyText.includes('请先登录');

        return {
          isLoggedIn: !isLoginPage,
          isLoginPage,
          currentUrl: url,
          timestamp: Date.now()
        };
      }
    `;

    try {
      const result = await this.evaluate(checkScript);

      if (!result.isLoggedIn) {
        this.log('warn', '未登录或登录已过期');
        return this.partial(result, '需要登录', {
          requiresLogin: true,
          loginUrl: 'https://www.xiaohongshu.com'
        });
      }

      return this.success(result, { requiresLogin: false });
    } catch (error) {
      return this.error(error.message, 'LOGIN_CHECK_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return { isLoggedIn: true, isLoginPage: false, currentUrl: '' };
  }
}

module.exports = CheckLoginAction;
