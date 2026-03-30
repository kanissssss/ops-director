/**
 * 登录状态检测
 */

const BaseAction = require('./base');

class CheckLoginAction extends BaseAction {
  constructor() {
    super();
    this.name = 'checkLogin';
  }

  /**
   * 执行登录状态检测
   * @param {object} context - 上下文
   * @returns {object} 登录状态
   */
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

        const loginBtn = document.querySelector('button, a');
        const hasLoginElement = loginBtn && loginBtn.textContent.includes('登录');

        return {
          isLoggedIn: !isLoginPage && !hasLoginElement,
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
          loginUrl: 'https://creator.xiaohongshu.com'
        });
      }

      return this.success(result, { requiresLogin: false });
    } catch (error) {
      return this.error(error.message, 'LOGIN_CHECK_FAILED');
    }
  }

  /**
   * 在浏览器中执行脚本
   */
  async evaluate(scriptStr) {
    // 实际通过 OpenClaw 调用
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    // Node 环境：返回需要 OpenClaw 的提示，而不是误导的登录成功
    return { isLoggedIn: false, requiresOpenClaw: true, isLoginPage: false, currentUrl: '' };
  }
}

module.exports = CheckLoginAction;
