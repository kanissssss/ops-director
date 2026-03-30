/**
 * 抖音数据提取器 v1.0
 * 
 * 三层防御提取体系：
 * 1. L1: 稳定选择器优先（最快、最准）
 * 2. L2: 叶子节点兜底（依赖结构特征）
 * 3. 降级告警 + 原始数据
 * 
 * 平台特性：
 * - "播放量"出现3次，必须用 [role="tabpanel"] 隔离数据中心
 * - MCN和抖音号是合并文本，需字符串解析
 * - 关注/粉丝/获赞三个数字连续排列，无独立标签
 */

const DouyinExtractor = {
  VERSION: '1.0.0',

  // localStorage 指纹键名
  _FP_KEY: 'dy_extractor_fp',

  /**
   * 获取页面指纹
   */
  _getFingerprint() {
    try {
      const stored = localStorage.getItem(this._FP_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  /**
   * 保存页面指纹
   */
  _saveFingerprint(fp) {
    try {
      localStorage.setItem(this._FP_KEY, JSON.stringify(fp));
    } catch {
      // ignore
    }
  },

  /**
   * 记录成功提取
   */
  _recordSuccess(method, details = {}) {
    const fp = {
      version: this.VERSION,
      method,
      timestamp: Date.now(),
      count: details.count || 0,
      selector: details.selector || null
    };
    this._saveFingerprint(fp);
    return fp;
  },

  /**
   * 验证结构是否变化
   */
  _validateStructure() {
    const fp = this._getFingerprint();
    if (!fp) return { valid: true, reason: 'first_run' };

    if (fp.version !== this.VERSION) {
      return { valid: false, reason: 'version_mismatch', expected: this.VERSION, actual: fp.version };
    }

    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - fp.timestamp > sevenDays) {
      return { valid: false, reason: 'stale', daysSinceUpdate: Math.floor((Date.now() - fp.timestamp) / (24 * 60 * 60 * 1000)) };
    }

    return { valid: true, ...fp };
  },

  /**
   * 登录状态检测
   */
  isLoggedIn() {
    const url = window.location.href;
    const bodyText = document.body.textContent || '';

    const isLoginPage = url.includes('login') ||
                        url.includes('creator.douyin.com/author') ||
                        bodyText.includes('登录') ||
                        bodyText.includes('扫码') ||
                        bodyText.includes('请先登录') ||
                        bodyText.includes('点击登录');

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

    if (url.includes('creator.douyin.com')) return 'creator';
    if (url.includes('www.douyin.com/search')) return 'search';
    if (url.includes('www.douyin.com/user')) return 'userProfile';
    if (url.includes('creator.douyin.com/data')) return 'dataCenter';

    return 'unknown';
  },

  /**
   * 创作者账号数据提取
   * L1: 选择器 → L2: 叶子节点 → 降级
   */
  creatorAccount() {
    // L1: 选择器
    const result1 = this._extractAccountBySelector();
    if (result1.status === 'success' && result1.data.douyinId) {
      this._recordSuccess('account-selector', { selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    const result2 = this._extractAccountByLeaves();
    if (result2.status === 'success' && result2.data.douyinId) {
      this._recordSuccess('account-leaves');
      return result2;
    }

    // 降级
    return {
      status: 'degraded',
      warning: '高级提取失败，返回原始数据',
      method: 'none',
      data: result1.data || {}
    };
  },

  /**
   * L1: 创作者账号选择器提取
   */
  _extractAccountBySelector() {
    try {
      const data = {
        douyinId: null,
        mcn: null,
        nickname: null,
        following: null,
        fans: null,
        likes: null
      };

      const text = document.body.innerText;

      // 提取抖音号（格式：抖音号：dylgrvr9whoy）
      const douyinIdMatch = text.match(/抖音号[：:]\s*(\w+)/);
      if (douyinIdMatch) {
        data.douyinId = douyinIdMatch[1];
      }

      // 提取MCN机构（格式：所属MCN：xxx）
      const mcnMatch = text.match(/所属MCN[：:]\s*([^\s\n]{2,20})/);
      if (mcnMatch) {
        data.mcn = mcnMatch[1];
      }

      // 提取昵称（通常在页面顶部）
      const nicknameEl = document.querySelector('[class*="nickname"], [class*="name"], h1[class*="title"]');
      if (nicknameEl) {
        data.nickname = nicknameEl.textContent.trim();
      }

      // 提取关注/粉丝/获赞
      // 顺序固定：关注数 粉丝数 获赞数，三个数字连续排列
      const nums = text.match(/[\d,]+/g)?.map(n => parseInt(n.replace(/,/g, ''))) || [];

      if (nums.length >= 3) {
        // 策略：根据数值大小判断
        // 关注数通常 < 1万
        // 粉丝数中等
        // 获赞数最大

        const smallNums = nums.filter(n => n > 0 && n < 10000);
        const midNums = nums.filter(n => n >= 100 && n < 10000000);
        const largeNums = nums.filter(n => n >= 10000);

        data.following = smallNums[0] || nums[0];
        data.fans = midNums[0] || nums[1];
        data.likes = largeNums.sort((a, b) => b - a)[0] || nums[2];
      }

      return {
        status: 'success',
        method: 'selector',
        selector: 'body.innerText',
        data
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * L2: 叶子节点提取
   */
  _extractAccountByLeaves() {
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

      const data = {
        douyinId: null,
        mcn: null,
        nickname: null,
        following: null,
        fans: null,
        likes: null
      };

      // 向前查找（数字在标签后面）
      const findAfter = (keyword) => {
        const idx = leaves.findIndex(t => keyword.test(t));
        return idx >= 0 && idx + 1 < leaves.length ? leaves[idx + 1] : null;
      };

      data.douyinId = findAfter(/抖音号/);
      data.mcn = findAfter(/所属MCN/);
      data.nickname = findAfter(/昵称/);

      // 提取三个数字
      const nums = [];
      for (const leaf of leaves) {
        const cleaned = leaf.replace(/,/g, '');
        if (/^\d+$/.test(cleaned) && parseInt(cleaned) > 0) {
          nums.push(parseInt(cleaned));
        }
      }

      if (nums.length >= 3) {
        data.following = nums.find(n => n > 0 && n < 10000) || nums[0];
        data.fans = nums.find(n => n >= 100 && n < 10000000) || nums[1];
        data.likes = nums.filter(n => n >= 10000).sort((a, b) => b - a)[0] || nums[2];
      }

      return {
        status: 'success',
        method: 'leaves',
        data
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 视频列表提取
   * @param {number} limit - 提取数量限制
   */
  videoList(limit = 10) {
    // L1: 选择器
    const result1 = this._extractVideoBySelector(limit);
    if (result1.status === 'success' && result1.count > 0) {
      this._recordSuccess('video-selector', { count: result1.count, selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    const result2 = this._extractVideoByLeaves(limit);
    if (result2.status === 'success' && result2.count > 0) {
      this._recordSuccess('video-leaves', { count: result2.count });
      return result2;
    }

    return {
      status: 'degraded',
      warning: '高级提取失败',
      method: 'none',
      count: 0,
      videos: []
    };
  },

  /**
   * L1: 视频列表选择器提取
   */
  _extractVideoBySelector(limit = 10) {
    try {
      const videos = [];

      // 创作者后台视频列表选择器
      const selectors = [
        '[class*="video-item"]',
        '[class*="videoList"] [class*="item"]',
        '[class*="feed"] [class*="item"]',
        '[class*="content"] [class*="card"]'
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
        return { status: 'partial', method: 'selector', count: 0, selector: 'none', videos: [] };
      }

      const seenTitles = new Set();

      containers.forEach((container, idx) => {
        if (idx >= limit) return;

        const text = container.innerText || '';
        const lines = text.split(/\n/).filter(l => l.trim());

        // 标题通常是第一行或包含标题特征的
        let title = '';
        let stats = {};

        for (const line of lines) {
          // 播放量
          const playMatch = line.match(/播放[^\d]*([\d,]+)/);
          if (playMatch) {
            stats.play = playMatch[1];
          }

          // 点赞
          const likeMatch = line.match(/点赞[^\d]*([\d,]+)/);
          if (likeMatch) {
            stats.like = likeMatch[1];
          }

          // 评论
          const commentMatch = line.match(/评论[^\d]*([\d,]+)/);
          if (commentMatch) {
            stats.comment = commentMatch[1];
          }

          // 分享
          const shareMatch = line.match(/分享[^\d]*([\d,]+)/);
          if (shareMatch) {
            stats.share = shareMatch[1];
          }
        }

        // 标题取法：第一行且不是数字或统计数据
        title = lines.find(l => l.length > 5 && l.length < 80 && !/^[\d,]+$/.test(l)) || '';

        if (title && !seenTitles.has(title)) {
          seenTitles.add(title);
          videos.push({
            title,
            play: stats.play || '-',
            like: stats.like || '-',
            comment: stats.comment || '-',
            share: stats.share || '-'
          });
        }
      });

      return {
        status: videos.length > 0 ? 'success' : 'partial',
        method: 'selector',
        count: videos.length,
        selector: usedSelector,
        videos
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * L2: 视频列表叶子节点提取
   */
  _extractVideoByLeaves(limit = 10) {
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

      const videos = [];
      const seenTitles = new Set();

      for (let i = 0; i < leaves.length && videos.length < limit; i++) {
        const t = leaves[i];

        // 匹配视频标题特征：较长文本，不包含特定关键词
        if (t.length > 10 && t.length < 80 &&
            !/播放|点赞|评论|分享|粉丝|关注|获赞/.test(t) &&
            !/^\d+$/.test(t) &&
            !seenTitles.has(t)) {

          // 向后查找统计数据
          const stats = {};
          let statsFound = 0;

          for (let j = i + 1; j < Math.min(i + 10, leaves.length); j++) {
            const statLine = leaves[j];

            if (/播放/.test(statLine)) {
              const m = statLine.match(/([\d,]+)/);
              if (m) { stats.play = m[1]; statsFound++; }
            }
            if (/点赞/.test(statLine)) {
              const m = statLine.match(/([\d,]+)/);
              if (m) { stats.like = m[1]; statsFound++; }
            }
            if (/评论/.test(statLine)) {
              const m = statLine.match(/([\d,]+)/);
              if (m) { stats.comment = m[1]; statsFound++; }
            }
            if (/分享/.test(statLine)) {
              const m = statLine.match(/([\d,]+)/);
              if (m) { stats.share = m[1]; statsFound++; }
            }
          }

          if (statsFound > 0 || stats.play) {
            seenTitles.add(t);
            videos.push({
              title: t,
              play: stats.play || '-',
              like: stats.like || '-',
              comment: stats.comment || '-',
              share: stats.share || '-'
            });
          }
        }
      }

      return {
        status: videos.length > 0 ? 'success' : 'partial',
        method: 'leaves',
        count: videos.length,
        videos
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 数据中心提取（必须隔离 [role="tabpanel"]）
   */
  dataCenter() {
    try {
      // 关键：必须隔离"播放量"标签
      const panel = document.querySelector('[role="tabpanel"]');
      if (!panel) {
        return {
          status: 'error',
          error: '数据中心面板未找到，请确保在数据中心页面'
        };
      }

      const text = panel.innerText;

      const data = {
        play: null,
        like: null,
        comment: null,
        share: null
      };

      // 播放量（隔离区域内）
      const playMatch = text.match(/播放[^\d]*([\d,]+)/);
      if (playMatch) {
        data.play = playMatch[1];
      }

      // 点赞/评论/分享
      const interactMatch = text.match(/(?:点赞|评论|分享)[^\d]*([\d,]+)/g);
      if (interactMatch) {
        interactMatch.forEach(m => {
          if (/点赞/.test(m)) {
            data.like = m.match(/([\d,]+)/)?.[1];
          }
          if (/评论/.test(m)) {
            data.comment = m.match(/([\d,]+)/)?.[1];
          }
          if (/分享/.test(m)) {
            data.share = m.match(/([\d,]+)/)?.[1];
          }
        });
      }

      this._recordSuccess('datacenter', { panel: '[role="tabpanel"]' });

      return {
        status: 'success',
        method: 'selector',
        panel: '[role="tabpanel"]',
        data
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 搜索结果提取
   */
  searchResults() {
    try {
      const results = [];

      // 搜索结果选择器
      const selectors = [
        '[class*="search-result"] [class*="item"]',
        '[class*="video-card"]',
        '[class*="feed"] [class*="item"]'
      ];

      let containers = [];
      for (const sel of selectors) {
        containers = document.querySelectorAll(sel);
        if (containers.length > 0) break;
      }

      if (containers.length === 0) {
        return { status: 'partial', count: 0, results: [] };
      }

      const seenTitles = new Set();

      containers.forEach((container) => {
        const text = container.innerText || '';
        const lines = text.split(/\n/).filter(l => l.trim());

        // 标题通常是第一行
        const title = lines[0] || '';

        // 解析统计数据
        let play = '-', like = '-', comment = '-';

        for (const line of lines) {
          const playMatch = line.match(/播放[^\d]*([\d,]+)/);
          if (playMatch) play = playMatch[1];
          const likeMatch = line.match(/点赞[^\d]*([\d,]+)/);
          if (likeMatch) like = likeMatch[1];
          const commentMatch = line.match(/评论[^\d]*([\d,]+)/);
          if (commentMatch) comment = commentMatch[1];
        }

        if (title && !seenTitles.has(title)) {
          seenTitles.add(title);
          results.push({ title, play, like, comment });
        }
      });

      return {
        status: 'success',
        count: results.length,
        results: results.slice(0, 10)
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 获取提取器状态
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
  window.dyExtractor = DouyinExtractor;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DouyinExtractor;
}
