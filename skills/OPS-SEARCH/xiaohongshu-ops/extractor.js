/**
 * 小红书数据提取器 v2.0
 * 
 * 优化策略：
 * 1. L1: 稳定选择器优先（最快、最准）
 * 2. L2: 叶子节点兜底（依赖结构特征）
 * 3. 轻量级指纹系统（检测变更）
 * 
 * 使用方式（注入到页面 evaluate）：
 * xhsExtractor.noteList()
 */

const XHSExtractor = {
  // 脚本版本
  VERSION: '2.0.0',

  // 页面指纹（存储在 localStorage，跨会话保持）
  _getFingerprint() {
    try {
      const stored = localStorage.getItem('xhs_extractor_fp');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  _saveFingerprint(fp) {
    try {
      localStorage.setItem('xhs_extractor_fp', JSON.stringify(fp));
    } catch {
      // ignore
    }
  },

  // 记录成功提取
  _recordSuccess(method, details = {}) {
    const fp = {
      version: this.VERSION,
      method,
      timestamp: Date.now(),
      count: details.count || 0,
      selector: details.selector || null,
      pattern: details.pattern || null
    };
    this._saveFingerprint(fp);
    return fp;
  },

  // 验证结构是否变化
  _validateStructure(expectedMethod) {
    const fp = this._getFingerprint();
    if (!fp) return { valid: true, reason: 'first_run' };

    // 版本不匹配需要重新验证
    if (fp.version !== this.VERSION) {
      return { valid: false, reason: 'version_mismatch', expected: this.VERSION, actual: fp.version };
    }

    // 检查是否长期未更新（>7天）
    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - fp.timestamp > sevenDays) {
      return { valid: false, reason: 'stale', daysSinceUpdate: Math.floor((Date.now() - fp.timestamp) / (24 * 60 * 60 * 1000)) };
    }

    return { valid: true, ...fp };
  },

  /**
   * 笔记列表数据提取
   * @param {number} limit - 提取数量限制
   * @returns {object} 笔记列表数据
   */
  noteList(limit = 10) {
    // L1: 稳定选择器
    const result1 = this._extractBySelector(limit);
    if (result1.status === 'success' && result1.count > 0) {
      this._recordSuccess('selector', { count: result1.count, selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    const result2 = this._extractByLeaves(limit);
    if (result2.status === 'success' && result2.count > 0) {
      this._recordSuccess('leaves', { count: result2.count, pattern: 'publish_time' });
      return result2;
    }

    // 降级：返回原始数据
    return {
      status: 'degraded',
      warning: '高级提取失败，返回原始数据',
      method: 'none',
      count: 0,
      results: []
    };
  },

  /**
   * L1: 稳定选择器提取
   * 优先使用 class/id 选择器，最快最准
   * 创作者后台结构：div.note > div.info（包含标题、时间、数据）
   */
  _extractBySelector(limit = 10) {
    try {
      const notes = [];

      // 创作者后台专用选择器
      const selectors = [
        '.note .info',           // 创作者后台：笔记信息容器
        '[class*="note-item"]',  // 通用备选
        '[class*="content-card"]'
      ];

      let containers = [];
      let usedSelector = 'none';

      for (const sel of selectors) {
        containers = document.querySelectorAll(sel);
        if (containers.length > 0) {
          usedSelector = sel;
          break;
        }
      }

      if (containers.length === 0) {
        return { status: 'partial', method: 'selector', count: 0, selector: 'none', results: [] };
      }

      const seenTitles = new Set();

      containers.forEach((container, idx) => {
        if (idx >= limit) return;

        const lines = container.innerText.split(/\n/).filter(l => l.trim());

        // 第一行是标题
        const title = lines[0]?.trim() || '';

        // 查找时间
        let time = '';
        for (const line of lines) {
          const match = line.match(/(\d{4}年\d{1,2}月\d{1,2}日\s*\d{1,2}:\d{2})/);
          if (match) {
            time = match[1];
            break;
          }
        }

        // 发布日后的数字（浏览、赞、藏、评论、分享）
        const nums = [];
        let foundPublish = false;
        for (const line of lines) {
          if (/\d{4}年/.test(line)) {
            foundPublish = true;
            continue;
          }
          if (foundPublish && /^\d+$/.test(line.trim()) && parseInt(line) < 100000) {
            nums.push(line.trim());
          }
        }

        if (title && !seenTitles.has(title)) {
          seenTitles.add(title);
          notes.push({
            title,
            time,
            views: nums[0] || '-',
            likes: nums[1] || '-',
            collects: nums[2] || '-',
            comments: nums[3] || '-',
            shares: nums[4] || '-'
          });
        }
      });

      return {
        status: notes.length > 0 ? 'success' : 'partial',
        method: 'selector',
        count: notes.length,
        selector: usedSelector,
        results: notes
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * L2: 叶子节点提取（兜底方案）
   * 依赖页面结构特征，较脆弱但无需选择器
   */
  _extractByLeaves(limit = 10) {
    try {
      const leaves = [];
      document.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && el.textContent) {
          const t = el.textContent.trim();
          if (t && t.length > 0 && t.length < 100) {
            leaves.push(t);
          }
        }
      });

      const notes = [];
      const seenTitles = new Set();

      for (let i = 0; i < leaves.length && notes.length < limit; i++) {
        // 匹配发布日期
        if (/^发布于 \d{4}年\d{1,2}月\d{1,2}日 \d{1,2}:\d{2}$/.test(leaves[i])) {
          const time = leaves[i].replace('发布于 ', '');

          // 向后查找数据（发布日后的数字顺序：浏览、赞、藏、评论、分享）
          const nums = [];
          for (let j = i + 1; j < Math.min(i + 15, leaves.length); j++) {
            const t = leaves[j];
            if (/^\d+$/.test(t) && parseInt(t) < 100000) {
              nums.push(t);
            }
          }

          let views = '-', likes = '-', collects = '-', comments = '-', shares = '-';
          if (nums.length >= 1) views = nums[0];
          if (nums.length >= 2) likes = nums[1];
          if (nums.length >= 3) collects = nums[2];
          if (nums.length >= 4) comments = nums[3];
          if (nums.length >= 5) shares = nums[4];

          // 向前查找标题
          for (let j = i - 1; j >= Math.max(0, i - 8); j--) {
            const t = leaves[j];
            if (t.length > 10 && t.length < 80 &&
                !/粉丝|点赞|收藏|评论|浏览|发布|笔记|设置|编辑|删除/.test(t) &&
                !/^\d+$/.test(t) &&
                !seenTitles.has(t)) {
              notes.push({ title: t, time, views, likes, collects, comments, shares });
              seenTitles.add(t);
              break;
            }
          }
        }
      }

      return {
        status: notes.length > 0 ? 'success' : 'partial',
        method: 'leaves',
        count: notes.length,
        results: notes
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 账号数据提取
   */
  accountData() {
    // L1: 选择器
    const result1 = this._extractAccountBySelector();
    if (result1.status === 'success' && result1.data.nickname) {
      this._recordSuccess('account-selector', { selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    return this._extractAccountByLeaves();
  },

  _extractAccountBySelector() {
    try {
      const data = { fans: null, follows: null, likes: null, notes: null, xhsId: null, nickname: null };

      // 昵称
      const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"], h1');
      data.nickname = nicknameEl?.textContent?.trim() || null;

      // 查找数据容器
      const statContainers = document.querySelectorAll('[class*="stat"], [class*="data"]');
      statContainers.forEach(container => {
        const text = container.innerText || '';
        if (/粉丝/.test(text)) {
          const match = text.match(/(\d+)/);
          if (match) data.fans = match[1];
        }
      });

      return { status: 'success', method: 'selector', selector: 'class-stat', data };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  _extractAccountByLeaves() {
    try {
      const leaves = [];
      document.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0 && el.textContent) {
          const t = el.textContent.trim();
          if (t && t.length > 0 && t.length < 50) {
            leaves.push(t);
          }
        }
      });

      const data = { fans: null, follows: null, likes: null, notes: null, xhsId: null, nickname: null };

      // 数字在标签前面
      const findAfter = (keyword) => {
        const idx = leaves.findIndex(t => keyword.test(t));
        return idx >= 0 && idx + 1 < leaves.length ? leaves[idx + 1] : null;
      };

      data.fans = findAfter(/粉丝/);
      data.follows = findAfter(/关注/);
      data.likes = findAfter(/获赞与收藏/);
      data.notes = findAfter(/笔记/);
      data.xhsId = findAfter(/小红书号/);

      const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"]');
      data.nickname = nicknameEl?.textContent?.trim() || null;

      return { status: 'success', method: 'leaves', data };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 登录状态检测
   */
  isLoggedIn() {
    const url = window.location.href;
    const bodyText = document.body.textContent || '';

    const isLoginPage = url.includes('login') ||
                        bodyText.includes('登录') ||
                        bodyText.includes('扫码') ||
                        bodyText.includes('请先登录');

    return {
      isLoggedIn: !isLoginPage,
      isLoginPage,
      currentUrl: url
    };
  },

  /**
   * 页面类型识别
   */
  detectPageType() {
    const url = window.location.href;

    if (url.includes('creator.xiaohongshu.com/new/home')) return 'accountHome';
    if (url.includes('creator.xiaohongshu.com/new/note-manager')) return 'noteManager';
    if (url.includes('creator.xiaohongshu.com/new/data-overview')) return 'dataOverview';
    if (url.includes('xiaohongshu.com/user/profile')) return 'userProfile';
    if (url.includes('xiaohongshu.com/search_result')) return 'searchResult';

    return 'unknown';
  },

  /**
   * 验证页面是否正确加载
   */
  validatePage(expectedType) {
    const currentType = this.detectPageType();
    return {
      valid: currentType === expectedType,
      current: currentType,
      expected: expectedType
    };
  },

  /**
   * 获取提取器状态（用于调试）
   */
  getStatus() {
    const fp = this._getFingerprint();
    const structure = this._validateStructure();
    return {
      version: this.VERSION,
      fingerprint: fp,
      structureValid: structure.valid,
      structureReason: structure.reason
    };
  }
};

// 浏览器环境导出
if (typeof window !== 'undefined') {
  window.xhsExtractor = XHSExtractor;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XHSExtractor;
}
