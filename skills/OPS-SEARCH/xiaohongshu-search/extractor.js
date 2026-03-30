/**
 * 小红书搜索提取器 v1.0
 * 
 * 用于竞品分析、搜索结果提取、用户主页数据采集
 * 
 * 平台特性：
 * - 搜索结果需要登录才能查看
 * - 数字在标签前面，需用 findBefore 模式
 * - 用户主页 URL：/user/profile/{userId}
 * - 笔记详情 URL：/discovery/item/{noteId}
 */

const XHSSearchExtractor = {
  VERSION: '1.0.0',

  _FP_KEY: 'xhs_search_fp',

  _getFingerprint() {
    try {
      const stored = localStorage.getItem(this._FP_KEY);
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  },

  _saveFingerprint(fp) {
    try {
      localStorage.setItem(this._FP_KEY, JSON.stringify(fp));
    } catch {
      // ignore
    }
  },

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

  _validateStructure() {
    const fp = this._getFingerprint();
    if (!fp) return { valid: true, reason: 'first_run' };

    if (fp.version !== this.VERSION) {
      return { valid: false, reason: 'version_mismatch' };
    }

    const sevenDays = 7 * 24 * 60 * 60 * 1000;
    if (Date.now() - fp.timestamp > sevenDays) {
      return { valid: false, reason: 'stale' };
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

    if (url.includes('xiaohongshu.com/search_result')) return 'searchResult';
    if (url.includes('xiaohongshu.com/user/profile')) return 'userProfile';
    if (url.includes('xiaohongshu.com/discovery/item')) return 'noteDetail';
    if (url.includes('xiaohongshu.com')) return 'home';

    return 'unknown';
  },

  /**
   * 搜索结果提取
   * @param {number} limit - 提取数量限制
   */
  searchResults(limit = 10) {
    // L1: 选择器
    const result1 = this._extractSearchBySelector(limit);
    if (result1.status === 'success' && result1.count > 0) {
      this._recordSuccess('search-selector', { count: result1.count, selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    const result2 = this._extractSearchByLeaves(limit);
    if (result2.status === 'success' && result2.count > 0) {
      this._recordSuccess('search-leaves', { count: result2.count });
      return result2;
    }

    return {
      status: 'degraded',
      warning: '高级提取失败',
      method: 'none',
      count: 0,
      results: []
    };
  },

  /**
   * L1: 搜索结果选择器提取
   */
  _extractSearchBySelector(limit = 10) {
    try {
      const results = [];

      // 搜索结果选择器
      const selectors = [
        '[class*="search-result"] [class*="item"]',
        '[class*="feeds"] [class*="note"]',
        '[class*="content"] [class*="card"]',
        '[class*="discovery"] [class*="item"]'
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

        const text = container.innerText || '';
        const lines = text.split(/\n/).filter(l => l.trim());

        // 小红书特点：数字在标签前面
        // 解析：赞 1234，数字在"赞"前面
        let title = '';
        let author = '';
        let likes = '-';
        let collects = '-';
        let comments = '-';

        for (const line of lines) {
          // 标题特征
          if (!title && line.length > 5 && line.length < 80 &&
              !/赞|藏|评论|粉丝|关注|用户/.test(line) &&
              !seenTitles.has(line)) {
            title = line;
          }

          // 点赞（数字在前面）
          const likeMatch = line.match(/(\d+)\s*[赞👍]/);
          if (likeMatch) likes = likeMatch[1];

          // 收藏
          const collectMatch = line.match(/(\d+)\s*藏/);
          if (collectMatch) collects = collectMatch[1];

          // 评论
          const commentMatch = line.match(/(\d+)\s*评论/);
          if (commentMatch) comments = commentMatch[1];
        }

        // 作者名通常在特定元素中
        const authorEl = container.querySelector('[class*="user"], [class*="author"]');
        if (authorEl) {
          author = authorEl.textContent.trim();
        }

        if (title && !seenTitles.has(title)) {
          seenTitles.add(title);
          results.push({
            title,
            author,
            likes,
            collects,
            comments
          });
        }
      });

      return {
        status: results.length > 0 ? 'success' : 'partial',
        method: 'selector',
        count: results.length,
        selector: usedSelector,
        results
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * L2: 搜索结果叶子节点提取
   */
  _extractSearchByLeaves(limit = 10) {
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

      const results = [];
      const seenTitles = new Set();

      // findBefore: 数字在标签前面
      const findBefore = (keyword, offset = 3) => {
        const idx = leaves.findIndex(t => keyword.test(t));
        if (idx < 0) return null;
        for (let i = Math.max(0, idx - offset); i < idx; i++) {
          const t = leaves[i];
          if (/^\d+$/.test(t)) return t;
        }
        return null;
      };

      for (let i = 0; i < leaves.length && results.length < limit; i++) {
        const t = leaves[i];

        // 匹配标题特征
        if (t.length > 10 && t.length < 80 &&
            !/点赞|收藏|评论|粉丝|关注|用户/.test(t) &&
            !/^\d+$/.test(t) &&
            !seenTitles.has(t)) {

          // 向后查找作者
          let author = '';
          for (let j = i + 1; j < Math.min(i + 5, leaves.length); j++) {
            const next = leaves[j];
            if (next.length > 1 && next.length < 30 && !/^\d+$/.test(next)) {
              author = next;
              break;
            }
          }

          // 用 findBefore 模式（数字在标签前）
          const likes = findBefore(/赞/, 3) || '-';
          const collects = findBefore(/藏/, 3) || '-';
          const comments = findBefore(/评论/, 3) || '-';

          // 只保留有数据的
          if (likes !== '-' || collects !== '-' || comments !== '-') {
            seenTitles.add(t);
            results.push({
              title: t,
              author,
              likes,
              collects,
              comments
            });
          }
        }
      }

      return {
        status: results.length > 0 ? 'success' : 'partial',
        method: 'leaves',
        count: results.length,
        results
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 用户主页提取（竞品账号）
   */
  userProfile() {
    // L1: 选择器
    const result1 = this._extractProfileBySelector();
    if (result1.status === 'success' && result1.data.nickname) {
      this._recordSuccess('profile-selector', { selector: result1.selector });
      return result1;
    }

    // L2: 叶子节点
    const result2 = this._extractProfileByLeaves();
    if (result2.status === 'success' && result2.data.nickname) {
      this._recordSuccess('profile-leaves');
      return result2;
    }

    return {
      status: 'degraded',
      warning: '高级提取失败',
      method: 'none',
      data: result1.data || {}
    };
  },

  /**
   * L1: 用户主页选择器提取
   */
  _extractProfileBySelector() {
    try {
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
      const urlMatch = window.location.href.match(/user\/profile\/([^/?]+)/);
      if (urlMatch) {
        data.userId = urlMatch[1];
      }

      // 昵称
      const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"], h1');
      if (nicknameEl) {
        data.nickname = nicknameEl.textContent.trim();
      }

      // 小红书号
      const text = document.body.innerText;
      const xhsIdMatch = text.match(/小红书号[：:]\s*(\w+)/);
      if (xhsIdMatch) {
        data.xhsId = xhsIdMatch[1];
      }

      // 数字在标签前面
      const statEls = document.querySelectorAll('[class*="stat"], [class*="number"], [class*="count"]');
      statEls.forEach(el => {
        const label = el.textContent || '';
        const numEl = el.querySelector('[class*="num"], span');
        if (numEl) {
          const num = numEl.textContent.trim();
          if (/粉丝/.test(label)) data.fans = num;
          if (/关注/.test(label)) data.likes = num;  // 获赞与收藏
          if (/笔记/.test(label)) data.notes = num;
        }
      });

      // 简介
      const bioEl = document.querySelector('[class*="bio"], [class*="desc"], [class*="introduction"]');
      if (bioEl) {
        data.bio = bioEl.textContent.trim();
      }

      return {
        status: 'success',
        method: 'selector',
        selector: 'profile',
        data
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * L2: 用户主页叶子节点提取
   */
  _extractProfileByLeaves() {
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
        userId: null,
        nickname: null,
        xhsId: null,
        fans: null,
        likes: null,
        notes: null,
        bio: null
      };

      // 从 URL 提取 userId
      const urlMatch = window.location.href.match(/user\/profile\/([^/?]+)/);
      if (urlMatch) {
        data.userId = urlMatch[1];
      }

      // findBefore: 数字在标签前面
      const findBefore = (keyword, offset = 3) => {
        const idx = leaves.findIndex(t => keyword.test(t));
        if (idx < 0) return null;
        for (let i = Math.max(0, idx - offset); i < idx; i++) {
          const t = leaves[i];
          if (/^\d+$/.test(t.replace(/,/g, ''))) return t;
        }
        return null;
      };

      data.fans = findBefore(/粉丝/);
      data.likes = findBefore(/获赞/);
      data.notes = findBefore(/笔记/);
      data.xhsId = findBefore(/小红书号/);

      // 昵称
      for (const leaf of leaves) {
        if (leaf.length > 2 && leaf.length < 30 &&
            !/^\d+$/.test(leaf) &&
            !/粉丝|关注|赞|藏|评论|小红书号/.test(leaf)) {
          data.nickname = leaf;
          break;
        }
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
   * 笔记详情提取
   */
  noteDetail() {
    try {
      const data = {
        noteId: null,
        title: null,
        author: null,
        authorId: null,
        likes: null,
        collects: null,
        comments: null,
        share: null,
        time: null,
        tags: []
      };

      // 从 URL 提取 noteId
      const urlMatch = window.location.href.match(/discovery\/item\/([^/?]+)/);
      if (urlMatch) {
        data.noteId = urlMatch[1];
      }

      const text = document.body.innerText;

      // 标题
      const titleEl = document.querySelector('h1, [class*="title"]');
      if (titleEl) {
        data.title = titleEl.textContent.trim();
      }

      // 作者
      const authorEl = document.querySelector('[class*="author"], [class*="user"] a');
      if (authorEl) {
        data.author = authorEl.textContent.trim();
        const authorMatch = authorEl.href?.match(/user\/profile\/([^/?]+)/);
        if (authorMatch) data.authorId = authorMatch[1];
      }

      // 数字在标签前面
      const nums = text.match(/(\d+)\s*(?:赞|藏|评论|分享)/g);
      if (nums) {
        nums.forEach(m => {
          const numMatch = m.match(/(\d+)/);
          const num = numMatch ? numMatch[1] : null;
          if (m.includes('赞')) data.likes = num;
          if (m.includes('藏')) data.collects = num;
          if (m.includes('评论')) data.comments = num;
          if (m.includes('分享')) data.share = num;
        });
      }

      // 发布时间
      const timeMatch = text.match(/(\d{4}[-/]\d{1,2}[-/]\d{1,2})/);
      if (timeMatch) {
        data.time = timeMatch[1];
      }

      // 标签
      const tagEls = document.querySelectorAll('[class*="tag"], a[href*="topic"]');
      data.tags = Array.from(tagEls)
        .map(el => el.textContent.trim())
        .filter(t => t.startsWith('#') || t.length < 20)
        .slice(0, 10);

      return {
        status: 'success',
        method: 'dom',
        data
      };
    } catch (error) {
      return { status: 'error', error: error.message };
    }
  },

  /**
   * 评论采集
   */
  comments(limit = 10) {
    try {
      const comments = [];

      // 评论选择器
      const selectors = [
        '[class*="comment"] [class*="item"]',
        '[class*="reviews"] [class*="item"]'
      ];

      let containers = [];
      for (const sel of selectors) {
        containers = document.querySelectorAll(sel);
        if (containers.length > 0) break;
      }

      if (containers.length === 0) {
        return { status: 'partial', count: 0, comments: [] };
      }

      containers.forEach((container, idx) => {
        if (idx >= limit) return;

        const text = container.innerText || '';
        const lines = text.split(/\n/).filter(l => l.trim());

        const user = lines[0] || '';
        const content = lines.slice(1, -1).join(' ').trim();
        const likeMatch = text.match(/(\d+)\s*(?:赞|👍)/);
        const likes = likeMatch ? likeMatch[1] : '0';

        comments.push({
          user,
          content,
          likes
        });
      });

      return {
        status: 'success',
        count: comments.length,
        comments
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
  window.xhsExtractor = XHSSearchExtractor;
}

// Node.js 环境导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = XHSSearchExtractor;
}
