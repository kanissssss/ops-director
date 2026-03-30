/**
 * Action 基类
 */

const { Logger } = require('../../_utils/logger');

class BaseAction {
  constructor(config = {}) {
    this.config = config;
    this.logger = Logger.createLogger('xiaohongshu-search');
  }

  success(data, meta = {}) {
    return {
      status: 'success',
      action: this.name,
      timestamp: Date.now(),
      data,
      ...meta
    };
  }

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

  error(message, code = 'UNKNOWN_ERROR') {
    return {
      status: 'error',
      action: this.name,
      timestamp: Date.now(),
      error: { message, code }
    };
  }

  log(level, message, data = {}) {
    this.logger[level](`[${this.name}] ${message}`, data);
  }

  async wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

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

  formatNumber(value) {
    if (!value) return '0';
    const str = String(value);
    if (str.includes('万')) return str;
    const num = parseFloat(str);
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    return str;
  }

  render(template, context) {
    return template.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return context[key] !== undefined ? context[key] : match;
    });
  }
}

module.exports = BaseAction;
