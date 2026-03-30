/**
 * Pipeline 状态管理器
 *
 * 功能：
 * - 步骤间状态共享
 * - 结果缓存
 * - 中间数据持久化
 */

class StateStore {
  constructor(options = {}) {
    this.namespace = options.namespace || 'default';
    this.storage = options.storage || 'memory'; // memory | localStorage | sessionStorage
    this.ttl = options.ttl || 3600000; // 1小时
    this.data = {};
    this.cache = new Map();
    this.listeners = new Map();
  }

  /**
   * 设置状态
   */
  set(key, value, options = {}) {
    const fullKey = `${this.namespace}:${key}`;
    const entry = {
      value,
      timestamp: Date.now(),
      ttl: options.ttl || this.ttl,
      tags: options.tags || []
    };
    
    this.data[fullKey] = entry;
    
    // 触发监听器
    this.emit(key, { type: 'set', key, value });
    
    return entry;
  }

  /**
   * 获取状态
   */
  get(key, options = {}) {
    const fullKey = `${this.namespace}:${key}`;
    const entry = this.data[fullKey];
    
    if (!entry) return null;
    
    // 检查过期
    if (Date.now() - entry.timestamp > entry.ttl) {
      delete this.data[fullKey];
      return null;
    }
    
    // 深度克隆，避免引用修改
    return this.deepClone(entry.value);
  }

  /**
   * 获取并删除
   */
  getAndDelete(key) {
    const value = this.get(key);
    this.delete(key);
    return value;
  }

  /**
   * 删除状态
   */
  delete(key) {
    const fullKey = `${this.namespace}:${key}`;
    delete this.data[fullKey];
    this.emit(key, { type: 'delete', key });
  }

  /**
   * 检查是否存在
   */
  has(key) {
    return this.get(key) !== null;
  }

  /**
   * 批量设置
   */
  setMany(entries) {
    const results = {};
    entries.forEach(({ key, value, options }) => {
      results[key] = this.set(key, value, options);
    });
    return results;
  }

  /**
   * 批量获取
   */
  getMany(keys) {
    const results = {};
    keys.forEach(key => {
      results[key] = this.get(key);
    });
    return results;
  }

  /**
   * 按标签查找
   */
  findByTag(tag) {
    const results = [];
    const now = Date.now();
    
    Object.entries(this.data).forEach(([fullKey, entry]) => {
      if (entry.tags.includes(tag) && now - entry.timestamp <= entry.ttl) {
        const key = fullKey.replace(`${this.namespace}:`, '');
        results.push({ key, value: this.deepClone(entry.value) });
      }
    });
    
    return results;
  }

  /**
   * 清除过期数据
   */
  cleanup() {
    const now = Date.now();
    const keysToDelete = [];
    
    Object.entries(this.data).forEach(([fullKey, entry]) => {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(fullKey);
      }
    });
    
    keysToDelete.forEach(key => delete this.data[key]);
    
    return keysToDelete.length;
  }

  /**
   * 清除命名空间下所有数据
   */
  clear() {
    const keysToDelete = Object.keys(this.data).filter(k => k.startsWith(`${this.namespace}:`));
    keysToDelete.forEach(key => delete this.data[key]);
    this.cache.clear();
  }

  /**
   * 深度克隆
   */
  deepClone(obj) {
    if (obj === null || typeof obj !== 'object') return obj;
    if (obj instanceof Date) return new Date(obj);
    if (obj instanceof Array) return obj.map(item => this.deepClone(item));
    if (obj instanceof Object) {
      const cloned = {};
      Object.entries(obj).forEach(([k, v]) => {
        cloned[k] = this.deepClone(v);
      });
      return cloned;
    }
    return obj;
  }

  /**
   * 添加监听器
   */
  on(key, callback) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, []);
    }
    this.listeners.get(key).push(callback);
  }

  /**
   * 移除监听器
   */
  off(key, callback) {
    if (!this.listeners.has(key)) return;
    const callbacks = this.listeners.get(key);
    const index = callbacks.indexOf(callback);
    if (index > -1) callbacks.splice(index, 1);
  }

  /**
   * 触发监听器
   */
  emit(key, event) {
    if (!this.listeners.has(key)) return;
    this.listeners.get(key).forEach(callback => {
      try {
        callback(event);
      } catch (e) {
        console.error(`[StateStore] Listener error for ${key}:`, e);
      }
    });
  }

  /**
   * 获取所有键
   */
  keys() {
    const prefix = `${this.namespace}:`;
    return Object.keys(this.data)
      .filter(k => k.startsWith(prefix))
      .map(k => k.replace(prefix, ''));
  }

  /**
   * 获取统计信息
   */
  stats() {
    const now = Date.now();
    let expired = 0;
    let valid = 0;
    
    Object.values(this.data).forEach(entry => {
      if (now - entry.timestamp > entry.ttl) {
        expired++;
      } else {
        valid++;
      }
    });
    
    return {
      namespace: this.namespace,
      total: Object.keys(this.data).length,
      valid,
      expired,
      listeners: this.listeners.size
    };
  }

  /**
   * 导出所有数据（用于调试）
   */
  export() {
    const now = Date.now();
    const data = {};
    
    Object.entries(this.data).forEach(([fullKey, entry]) => {
      if (now - entry.timestamp <= entry.ttl) {
        const key = fullKey.replace(`${this.namespace}:`, '');
        data[key] = this.deepClone(entry.value);
      }
    });
    
    return {
      namespace: this.namespace,
      exportedAt: new Date().toISOString(),
      count: Object.keys(data).length,
      data
    };
  }
}

/**
 * Pipeline 执行上下文
 */
class PipelineContext {
  constructor(initialState = {}) {
    this.store = new StateStore({ namespace: 'pipeline' });
    this.initialState = initialState;
    this.stepResults = [];
    this.currentStep = null;
    
    // 初始化状态
    if (initialState) {
      this.store.setMany(
        Object.entries(initialState).map(([key, value]) => ({ key, value }))
      );
    }
  }

  /**
   * 获取当前状态
   */
  get(key) {
    return this.store.get(key);
  }

  /**
   * 设置状态
   */
  set(key, value, options = {}) {
    return this.store.set(key, value, options);
  }

  /**
   * 获取所有状态
   */
  getAll() {
    const all = {};
    this.store.keys().forEach(key => {
      all[key] = this.store.get(key);
    });
    return all;
  }

  /**
   * 添加步骤结果
   */
  addResult(stepName, result) {
    this.stepResults.push({ step: stepName, result, timestamp: Date.now() });
  }

  /**
   * 获取步骤结果
   */
  getResult(stepName) {
    return this.stepResults.find(r => r.step === stepName)?.result;
  }

  /**
   * 获取所有步骤结果
   */
  getAllResults() {
    return [...this.stepResults];
  }

  /**
   * 检查是否为新运行
   */
  isNewRun() {
    return this.stepResults.length === 0;
  }

  /**
   * 创建子上下文
   */
  fork(childNamespace) {
    const child = new PipelineContext();
    child.store = this.store; // 共享同一个 store
    child.stepResults = this.stepResults;
    return child;
  }
}

/**
 * 缓存管理器
 */
class CacheManager {
  constructor(options = {}) {
    this.ttl = options.ttl || 300000; // 5分钟
    this.maxSize = options.maxSize || 100;
    this.cache = new Map();
  }

  /**
   * 生成缓存键
   */
  generateKey(prefix, params) {
    const paramStr = JSON.stringify(params);
    return `${prefix}:${this.hashString(paramStr)}`;
  }

  /**
   * 简单哈希
   */
  hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
  }

  /**
   * 获取缓存
   */
  get(key) {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.value;
  }

  /**
   * 设置缓存
   */
  set(key, value) {
    // 如果超过最大 size，删除最老的
    if (this.cache.size >= this.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
    
    this.cache.set(key, {
      value,
      timestamp: Date.now()
    });
  }

  /**
   * 删除缓存
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * 清除所有缓存
   */
  clear() {
    this.cache.clear();
  }

  /**
   * 获取统计
   */
  stats() {
    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      ttl: this.ttl
    };
  }
}

// 全局实例
const globalStore = new StateStore({ namespace: 'global' });
const globalCache = new CacheManager();

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StateStore, PipelineContext, CacheManager, globalStore, globalCache };
}
