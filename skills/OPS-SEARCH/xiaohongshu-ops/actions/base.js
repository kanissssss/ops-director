/**
 * Action 基类
 * 
 * 提供公共方法和工具函数
 */

const { Logger } = require('../../_utils/logger');

class BaseAction {
  constructor(config = {}) {
    this.config = config;
    this.logger = Logger.createLogger('xiaohongshu-ops');
  }

  /**
   * 创建成功结果
   */
  success(data, meta = {}) {
    return {
      status: 'success',
      action: this.name,
      timestamp: Date.now(),
      data,
      ...meta
    };
  }

  /**
   * 创建部分成功结果
   */
  partial(data, warning, meta = {}) {
    return {
      status: 'partial',
      action: this.name,
      timestamp: Date.now(),
      warning,
      data,
      ...meta
    };
  }

  /**
   * 创建错误结果
   */
  error(message, code = 'UNKNOWN_ERROR') {
    return {
      status: 'error',
      action: this.name,
      timestamp: Date.now(),
      error: { message, code }
    };
  }

  /**
   * 日志记录
   */
  log(level, message, data = {}) {
    this.logger[level](`[${this.name}] ${message}`, data);
  }

  /**
   * 等待指定毫秒
   */
  async wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * 重试包装器
   */
  async retry(fn, options = {}) {
    const maxRetries = options.maxRetries || 2;
    const delay = options.delay || 1000;
    let lastError;

    for (let i = 0; i < maxRetries; i++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        this.log('warn', `Retry ${i + 1}/${maxRetries} failed`, { error: error.message });
        if (i < maxRetries - 1) {
          await this.wait(delay * (i + 1));
        }
      }
    }

    throw lastError;
  }

  /**
   * 解析模板字符串
   */
  render(template, context) {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return context[key] !== undefined ? context[key] : match;
    });
  }

  /**
   * 格式化数字（万为单位）
   */
  formatNumber(value) {
    if (!value) return '0';
    const str = String(value);
    if (str.includes('万')) {
      return str;
    }
    const num = parseFloat(str);
    if (num >= 10000) {
      return (num / 10000).toFixed(1) + '万';
    }
    return str;
  }

  /**
   * 计算互动率
   */
  calcInteractionRate(likes, comments, collects, views) {
    if (!views || views === 0) return '0%';
    const v = parseFloat(String(views).replace('万', '')) * (String(views).includes('万') ? 10000 : 1);
    const total = (parseInt(likes) || 0) + (parseInt(comments) || 0) + (parseInt(collects) || 0);
    return ((total / v) * 100).toFixed(2) + '%';
  }
}

module.exports = BaseAction;
