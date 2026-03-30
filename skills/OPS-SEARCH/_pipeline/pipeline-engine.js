/**
 * Pipeline 核心引擎 v1.0
 *
 * 功能：
 * - 定义步骤顺序执行
 * - 状态共享与传递
 * - 条件分支与循环
 * - 错误处理与重试
 * - 结果缓存
 *
 * 使用方式：
 * const pipeline = new SkillPipeline(config);
 * const result = await pipeline.run(context);
 */

class SkillPipeline {
  constructor(config) {
    this.config = config;
    this.steps = config.steps || [];
    this.name = config.name || 'unnamed';
    this.description = config.description || '';
    this.state = {};
    this.results = [];
    this.errors = [];
    this.startTime = null;
    this.endTime = null;
  }

  /**
   * 运行 Pipeline
   * @param {object} initialContext - 初始上下文
   * @returns {object} 运行结果
   */
  async run(initialContext = {}) {
    this.startTime = Date.now();
    this.state = { ...initialContext };
    this.results = [];
    this.errors = [];

    console.log(`[Pipeline:${this.name}] 开始执行`);

    for (let i = 0; i < this.steps.length; i++) {
      const step = this.steps[i];

      // 先检查条件，条件不满足直接跳过
      if (step.when && !this.evaluateCondition(step.when)) {
        console.log(`[Pipeline:${this.name}] 步骤 ${step.name} 条件不满足，跳过`);
        continue;
      }

      try {
        const result = await this.executeStep(step, i);
        this.results.push({
          step: step.name || step.action,
          status: 'success',
          data: result,
          duration: result?._duration || 0
        });

        // 状态合并
        if (result && typeof result === 'object') {
          // 如果步骤返回了要存储的数据
          if (result._store) {
            this.state = { ...this.state, ...result._store };
          }
          // 如果步骤返回了 outputs
          if (result.outputs) {
            this.state = { ...this.state, ...result.outputs };
          }
        }

        // 检查是否提前结束
        if (result && result._break) {
          console.log(`[Pipeline:${this.name}] 步骤 ${step.name} 要求提前结束`);
          break;
        }

      } catch (error) {
        console.error(`[Pipeline:${this.name}] 步骤 ${step.name} 执行失败:`, error.message);

        this.errors.push({
          step: step.name || step.action,
          error: error.message,
          retryable: step.retryable !== false
        });

        // 处理错误
        if (step.onError === 'abort') {
          break;
        } else if (step.onError === 'continue') {
          continue;
        } else if (step.retryable !== false && step.maxRetries > 0) {
          // 重试逻辑
          const retryResult = await this.retryStep(step, i);
          if (retryResult) {
            this.results.push(retryResult);
          } else {
            if (step.required === true) {
              break;
            }
          }
        } else {
          if (step.required === true) {
            break;
          }
        }
      }
    }

    this.endTime = Date.now();

    return this.generateReport();
  }

  /**
   * 执行单个步骤
   */
  async executeStep(step, index) {
    const startTime = Date.now();
    
    // 解析 action
    const action = this.resolveAction(step.action);
    
    // 构建步骤上下文
    const stepContext = {
      ...this.state,
      stepIndex: index,
      stepName: step.name,
      pipelineName: this.name,
      outputs: {}
    };

    // 如果有 inputMapping，从 state 中提取
    if (step.inputMapping) {
      step.inputMapping.forEach(({ from, to }) => {
        stepContext[to] = this.resolveValue(from, this.state);
      });
    }

    // 执行动作
    let result;
    if (typeof action === 'function') {
      result = await action(stepContext);
    } else if (typeof action === 'string') {
      // 简单字符串动作，可能是 skill 名称
      result = await this.executeSkillAction(action, stepContext);
    } else if (action && action.type === 'skill') {
      result = await this.executeSkillAction(action.name, stepContext);
    }

    result._duration = Date.now() - startTime;
    return result;
  }

  /**
   * 解析动作引用
   */
  resolveAction(actionRef) {
    if (!actionRef) return null;
    
    // 支持 $ref 引用
    if (typeof actionRef === 'string' && actionRef.startsWith('$')) {
      const refName = actionRef.substring(1);
      return this.config.actions?.[refName] || null;
    }
    
    return actionRef;
  }

  /**
   * 执行 Skill 动作
   * 支持格式：
   * - 'xiaohongshu-ops' → 调用默认动作
   * - 'xiaohongshu-ops.checkLogin' → 调用指定动作
   * - 'xiaohongshu-ops.workflow:accountOverview' → 调用工作流
   */
  async executeSkillAction(actionString, context) {
    console.log(`[Pipeline:${this.name}] 执行: ${actionString}`);

    // 解析 skill 名和动作
    const [skillName, action] = actionString.split('.');
    const skillPath = this.resolveSkillPath(skillName);

    if (!skillPath) {
      throw new Error(`Skill ${skillName} not found`);
    }

    try {
      // 动态加载 Skill 模块
      const skill = require(skillPath);

      // 工作流模式
      if (action?.startsWith('workflow:')) {
        const workflowName = action.replace('workflow:', '');
        if (skill.runWorkflow) {
          return await skill.runWorkflow(workflowName, context);
        }
        throw new Error(`Workflow ${workflowName} not found in ${skillName}`);
      }

      // 直接动作模式
      if (action) {
        if (skill.run) {
          return await skill.run(action, context);
        }
        throw new Error(`Action ${action} not found in ${skillName}`);
      }

      // 默认：尝试运行 checkLogin
      if (skill.run) {
        return await skill.run('checkLogin', context);
      }

      return { status: 'success', skill: skillName };
    } catch (error) {
      console.error(`[Pipeline:${this.name}] Skill ${skillName} 加载失败:`, error.message);
      throw error;
    }
  }

  /**
   * 解析 Skill 路径
   */
  resolveSkillPath(skillName) {
    // 已知的 Skill 路径映射
    // 仅包含存在 index.js 的 skill；无入口的目录勿加入（否则 require 会失败）
    const skillPaths = {
      'xiaohongshu-ops': '../xiaohongshu-ops',
      'douyin-ops': '../douyin-ops',
      'xiaohongshu-search': '../xiaohongshu-search'
    };

    return skillPaths[skillName] || null;
  }

  /**
   * 重试步骤
   */
  async retryStep(step, index) {
    const maxRetries = step.maxRetries || 2;
    const retryDelay = step.retryDelay || 1000;

    for (let i = 1; i <= maxRetries; i++) {
      console.log(`[Pipeline:${this.name}] 步骤 ${step.name} 重试 ${i}/${maxRetries}`);
      
      await new Promise(resolve => setTimeout(resolve, retryDelay * i));
      
      try {
        const result = await this.executeStep(step, index);
        return {
          step: step.name || step.action,
          status: 'success',
          data: result,
          retry: i,
          duration: result?._duration || 0
        };
      } catch (error) {
        if (i === maxRetries) {
          return null;
        }
      }
    }
    
    return null;
  }

  /**
   * 评估条件
   */
  evaluateCondition(condition) {
    if (!condition) return true;
    
    if (typeof condition === 'boolean') return condition;
    
    if (typeof condition === 'string') {
      // 简单表达式，如 "state.count > 5"
      try {
        const state = this.state;
        return eval(condition);
      } catch {
        return false;
      }
    }
    
    if (typeof condition === 'function') {
      return condition(this.state);
    }
    
    return true;
  }

  /**
   * 解析值（支持路径引用）
   */
  resolveValue(path, obj) {
    if (!path) return null;
    
    if (typeof path === 'string' && path.startsWith('{{') && path.endsWith('}}')) {
      const key = path.slice(2, -2).trim();
      return key.split('.').reduce((o, k) => o?.[k], obj);
    }
    
    return path;
  }

  /**
   * 生成报告
   */
  generateReport() {
    const duration = this.endTime - this.startTime;
    const successCount = this.results.filter(r => r.status === 'success').length;
    const errorCount = this.errors.length;

    return {
      pipeline: this.name,
      status: errorCount === 0 ? 'success' : (errorCount < this.steps.length ? 'partial' : 'failed'),
      duration,
      steps: {
        total: this.steps.length,
        success: successCount,
        failed: errorCount
      },
      results: this.results,
      errors: this.errors,
      finalState: this.state,
      report: this.generateTextReport()
    };
  }

  /**
   * 生成文本报告
   */
  generateTextReport() {
    const lines = [];
    lines.push(`=== Pipeline: ${this.name} ===`);
    lines.push(`状态: ${this.results.length > 0 ? '成功' : '失败'}`);
    lines.push(`耗时: ${this.endTime - this.startTime}ms`);
    lines.push('');
    lines.push('步骤执行:');
    
    this.results.forEach(r => {
      lines.push(`  ✓ ${r.step} (${r.duration}ms)`);
    });
    
    this.errors.forEach(e => {
      lines.push(`  ✗ ${e.step}: ${e.error}`);
    });
    
    return lines.join('\n');
  }
}

/**
 * Pipeline 工厂函数
 */
const createPipeline = (config) => new SkillPipeline(config);

/**
 * 预定义 Pipeline 模板（与 workflows.js 对齐，仅 OPS-SEARCH 内可加载的 Skill）
 */
const pipelineTemplates = {
  douyinAccountOverview: {
    name: 'douyinAccountOverview',
    description: '抖音：登录检测 → 账号概览',
    steps: [
      { name: 'check-login', action: 'douyin-ops.checkLogin' },
      { name: 'account-overview', action: 'douyin-ops.accountOverview' }
    ]
  },
  xhsSearchByKeyword: {
    name: 'xhsSearchByKeyword',
    description: '小红书：关键词搜索（initialContext 需含 query）',
    steps: [
      { name: 'search', action: 'xiaohongshu-search.search' }
    ]
  },
  xhsAccountOverview: {
    name: 'xhsAccountOverview',
    description: '小红书：登录检测 → 账号概览',
    steps: [
      { name: 'check-login', action: 'xiaohongshu-ops.checkLogin' },
      { name: 'account-overview', action: 'xiaohongshu-ops.accountOverview' }
    ]
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { SkillPipeline, createPipeline, pipelineTemplates };
}
