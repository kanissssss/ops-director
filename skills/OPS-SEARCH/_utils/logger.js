/**
 * 结构化日志系统 v1.0
 *
 * 功能：
 * - 统一日志格式
 * - 多级别日志（debug/info/warn/error）
 * - 日志分级输出
 * - 性能追踪
 * - 错误追踪
 */

const Logger = {
  // 日志级别
  levels: {
    DEBUG: 0,
    INFO: 1,
    WARN: 2,
    ERROR: 3,
    NONE: 4
  },

  // 当前级别
  currentLevel: 'INFO',

  // 输出目标
  outputs: ['console'], // console | storage | remote

  // 设置级别
  setLevel: function(level) {
    this.currentLevel = level;
  },

  // 设置输出
  setOutput: function(outputs) {
    this.outputs = outputs;
  },

  // 格式化日志
  format: function(level, context, message, data) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      context,
      message,
      data: data || null,
      pid: typeof process !== 'undefined' ? process.pid : null,
      tid: typeof threadId !== 'undefined' ? threadId : null
    };
    return logEntry;
  },

  // 输出日志
  output: function(entry) {
    const level = entry.level;
    const currentLevelNum = this.levels[this.currentLevel] || 1;
    const entryLevelNum = this.levels[level] || 1;

    // 级别过滤
    if (entryLevelNum < currentLevelNum) return;

    // 格式化输出
    const prefix = `[${entry.timestamp}] [${level}] [${entry.context}]`;
    const msg = `${prefix} ${entry.message}`;

    if (this.outputs.includes('console')) {
      switch (level) {
        case 'DEBUG':
          console.debug(msg, entry.data || '');
          break;
        case 'INFO':
          console.info(msg, entry.data || '');
          break;
        case 'WARN':
          console.warn(msg, entry.data || '');
          break;
        case 'ERROR':
          console.error(msg, entry.data || '');
          break;
        default:
          console.log(msg, entry.data || '');
      }
    }

    // 可扩展：storage | remote
  },

  // 调试日志
  debug: function(context, message, data) {
    const entry = this.format('DEBUG', context, message, data);
    this.output(entry);
    return entry;
  },

  // 信息日志
  info: function(context, message, data) {
    const entry = this.format('INFO', context, message, data);
    this.output(entry);
    return entry;
  },

  // 警告日志
  warn: function(context, message, data) {
    const entry = this.format('WARN', context, message, data);
    this.output(entry);
    return entry;
  },

  // 错误日志
  error: function(context, message, data) {
    const entry = this.format('ERROR', context, message, data);
    this.output(entry);
    return entry;
  },

  // 性能追踪
  timing: function(context, label) {
    const key = `${context}:${label}`;
    if (!this._timings) this._timings = {};

    if (this._timings[key]) {
      const duration = Date.now() - this._timings[key];
      delete this._timings[key];
      const entry = this.format('INFO', context, `${label} completed`, { duration_ms: duration });
      this.output(entry);
      return duration;
    } else {
      this._timings[key] = Date.now();
      const entry = this.format('DEBUG', context, `${label} started`, { timestamp: this._timings[key] });
      this.output(entry);
      return null;
    }
  },

  // 分组日志
  group: function(context, label, fn) {
    const entry = this.format('INFO', context, `Group: ${label} started`, { timestamp: Date.now() });
    this.output(entry);

    const result = fn();

    const endEntry = this.format('INFO', context, `Group: ${label} ended`, { timestamp: Date.now() });
    this.output(endEntry);

    return result;
  },

  // 创建带上下文logger
  createLogger: function(context) {
    const self = this;
    return {
      debug: (msg, data) => self.debug(context, msg, data),
      info: (msg, data) => self.info(context, msg, data),
      warn: (msg, data) => self.warn(context, msg, data),
      error: (msg, data) => self.error(context, msg, data),
      timing: (label) => self.timing(context, label),
      group: (label, fn) => self.group(context, label, fn)
    };
  }
};

// Skill 执行日志
const SkillLogger = {
  createLogger: function(skillName) {
    return Logger.createLogger(`skill:${skillName}`);
  },

  // 记录 Skill 开始
  skillStart: function(skillName, action, input) {
    return Logger.info(`skill:${skillName}`, `Action ${action} started`, { input });
  },

  // 记录 Skill 成功
  skillSuccess: function(skillName, action, result, duration) {
    return Logger.info(`skill:${skillName}`, `Action ${action} succeeded`, {
      duration_ms: duration,
      result_size: JSON.stringify(result).length
    });
  },

  // 记录 Skill 失败
  skillError: function(skillName, action, error, duration) {
    return Logger.error(`skill:${skillName}`, `Action ${action} failed`, {
      duration_ms: duration,
      error: error.message || error,
      stack: error.stack
    });
  },

  // 记录提取结果
  extractionResult: function(skillName, method, status, count, duration) {
    return Logger.info(`skill:${skillName}`, `Extraction ${method}`, {
      status,
      items_extracted: count,
      duration_ms: duration
    });
  }
};

// Pipeline 日志
const PipelineLogger = {
  createLogger: function(pipelineName) {
    return Logger.createLogger(`pipeline:${pipelineName}`);
  },

  stepStart: function(pipelineName, stepName) {
    return Logger.debug(`pipeline:${pipelineName}`, `Step ${stepName} started`, { timestamp: Date.now() });
  },

  stepComplete: function(pipelineName, stepName, result, duration) {
    return Logger.info(`pipeline:${pipelineName}`, `Step ${stepName} completed`, {
      duration_ms: duration,
      status: result?.status || 'unknown'
    });
  },

  stepError: function(pipelineName, stepName, error, duration) {
    return Logger.error(`pipeline:${pipelineName}`, `Step ${stepName} failed`, {
      duration_ms: duration,
      error: error.message || error
    });
  },

  pipelineComplete: function(pipelineName, totalSteps, successCount, failedCount, totalDuration) {
    const status = failedCount === 0 ? 'success' : (successCount === 0 ? 'failed' : 'partial');
    return Logger.info(`pipeline:${pipelineName}`, `Pipeline ${status}`, {
      total_steps: totalSteps,
      success_count: successCount,
      failed_count: failedCount,
      total_duration_ms: totalDuration
    });
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { Logger, SkillLogger, PipelineLogger };
}
