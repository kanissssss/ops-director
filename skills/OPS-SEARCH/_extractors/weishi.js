/**
 * 视频号统一数据提取器
 * 
 * 功能：
 * - 搜索结果提取
 * - 用户主页数据提取
 * - 视频详情提取
 * - 创作者后台数据提取
 * - 登录状态检测
 * 
 * 平台特性：
 * - 视频在 Shadow DOM：`document.querySelector('wujie-app')?.shadowRoot`
 * - 需要特殊方式访问 Shadow DOM 内容
 */

const weishiExtractor = {
  
  /**
   * 获取 Shadow DOM 根节点
   * @param {string} selector - 选择器
   */
  getShadowRoot: (selector = 'wujie-app') => {
    const app = document.querySelector(selector);
    return app?.shadowRoot;
  },

  /**
   * 在 Shadow DOM 中查询
   * @param {string} selector - 选择器
   */
  shadowQuery: (selector) => {
    const shadowRoot = weishiExtractor.getShadowRoot();
    if (!shadowRoot) return null;
    return shadowRoot.querySelector(selector);
  },

  /**
   * 在 Shadow DOM 中查询所有
   * @param {string} selector - 选择器
   */
  shadowQueryAll: (selector) => {
    const shadowRoot = weishiExtractor.getShadowRoot();
    if (!shadowRoot) return [];
    return Array.from(shadowRoot.querySelectorAll(selector));
  },

  /**
   * 提取叶子节点文本
   */
  getLeaves: () => {
    const leaves = [];
    // 先从主文档提取
    document.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0 && el.tagName !== 'WUJIE-APP') {
        const t = el.textContent?.trim();
        if (t) leaves.push(t);
      }
    });
    // 再从 Shadow DOM 提取
    const shadowRoot = weishiExtractor.getShadowRoot();
    if (shadowRoot) {
      shadowRoot.querySelectorAll('*').forEach(el => {
        if (el.children.length === 0) {
          const t = el.textContent?.trim();
          if (t) leaves.push(t);
        }
      });
    }
    return leaves;
  },

  /**
   * 搜索结果提取
   * @param {number} limit - 最大条数
   */
  searchResults: (limit = 10) => {
    const leaves = weishiExtractor.getLeaves();
    const results = [];
    
    // 尝试从 Shadow DOM 提取视频卡片
    const videoCards = weishiExtractor.shadowQueryAll('[class*="video"], [class*="item"]');
    
    if (videoCards.length > 0) {
      videoCards.forEach((card, idx) => {
        if (idx >= limit) return;
        
        const titleEl = card.querySelector('[class*="title"]');
        const title = titleEl?.textContent?.trim();
        
        const authorEl = card.querySelector('[class*="author"], [class*="name"]');
        const author = authorEl?.textContent?.trim();
        
        const statsEl = card.querySelector('[class*="stat"]');
        const stats = statsEl?.textContent?.trim();

        if (title) {
          results.push({ title, author, stats });
        }
      });
    }

    // 备选：从叶子节点提取
    if (results.length < 3) {
      const titles = [];
      const seen = new Set();
      leaves.forEach(t => {
        if (t.length > 5 && t.length < 80 && !seen.has(t)) {
          seen.add(t);
          titles.push(t);
        }
      });
      return {
        status: 'partial',
        method: 'leaves',
        count: titles.length,
        titles: titles.slice(0, limit),
        raw: leaves.slice(0, 50)
      };
    }

    return {
      status: 'success',
      method: 'shadow-dom',
      count: results.length,
      results
    };
  },

  /**
   * 用户主页数据提取
   */
  userProfile: () => {
    const leaves = weishiExtractor.getLeaves();
    const data = {
      nickname: null,
      weishiId: null,
      bio: null,
      following: null,
      fans: null,
      likes: null,
      videos: []
    };

    // 提取昵称
    const nicknameEl = weishiExtractor.shadowQuery('[class*="nickname"], [class*="name"]');
    data.nickname = nicknameEl?.textContent?.trim();

    // 从叶子节点提取关键数据
    leaves.forEach((t, i) => {
      if (t === '关注' && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.following = parseFloat(prev);
      }
      if (t === '粉丝' && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.fans = parseFloat(prev);
      }
      if (/赞/.test(t) && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.likes = parseFloat(prev);
      }
    });

    // 提取视频列表
    const videoCards = weishiExtractor.shadowQueryAll('[class*="video-item"]');
    videoCards.slice(0, 10).forEach(card => {
      const titleEl = card.querySelector('[class*="title"]');
      if (titleEl) {
        data.videos.push(titleEl.textContent.trim());
      }
    });

    return {
      status: data.nickname ? 'success' : 'partial',
      data
    };
  },

  /**
   * 视频详情提取
   */
  videoDetail: () => {
    const url = window.location.href;
    const videoId = url.match(/\/detail\/(\d+)/)?.[1];
    
    const data = {
      videoId,
      title: null,
      author: null,
      play: null,
      like: null,
      comment: null,
      collect: null
    };

    // 从 Shadow DOM 提取
    const titleEl = weishiExtractor.shadowQuery('[class*="video-title"]');
    data.title = titleEl?.textContent?.trim();

    const authorEl = weishiExtractor.shadowQuery('[class*="author-name"]');
    data.author = authorEl?.textContent?.trim();

    const leaves = weishiExtractor.getLeaves();
    leaves.forEach((t, i) => {
      if (t === '赞' && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.like = parseFloat(prev);
      }
      if (t === '评论' && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.comment = parseFloat(prev);
      }
      if (t === '收藏' && i > 0) {
        const prev = leaves[i - 1];
        if (/^\d/.test(prev)) data.collect = parseFloat(prev);
      }
    });

    return {
      status: videoId ? 'success' : 'partial',
      data
    };
  },

  /**
   * 创作者后台数据提取
   */
  creatorDashboard: () => {
    const text = document.body.innerText;
    const data = {
      nickname: null,
      fans: null,
      views: null,
      likes: null,
      comments: null
    };

    // 提取昵称
    const nicknameEl = document.querySelector('[class*="nickname"], [class*="name"]');
    data.nickname = nicknameEl?.textContent?.trim();

    // 从文本提取数据
    const fansMatch = text.match(/粉丝[^\d]*([\d,]+)/);
    const viewsMatch = text.match(/播放[^\d]*([\d,]+)/);
    const likesMatch = text.match(/点赞[^\d]*([\d,]+)/);
    const commentsMatch = text.match(/评论[^\d]*([\d,]+)/);

    if (fansMatch) data.fans = parseInt(fansMatch[1].replace(/,/g, ''));
    if (viewsMatch) data.views = parseInt(viewsMatch[1].replace(/,/g, ''));
    if (likesMatch) data.likes = parseInt(likesMatch[1].replace(/,/g, ''));
    if (commentsMatch) data.comments = parseInt(commentsMatch[1].replace(/,/g, ''));

    return {
      status: data.nickname ? 'success' : 'partial',
      data
    };
  },

  /**
   * 登录状态检测
   */
  isLoggedIn: () => {
    const url = window.location.href;
    const body = document.body.textContent;
    
    const isLoginPage = url.includes('login') || 
                        body.includes('登录') || 
                        body.includes('扫码');

    // 检测用户入口
    const hasUserEntry = !!document.querySelector('[class*="user-info"]') ||
                        weishiExtractor.shadowQuery('[class*="user"]');
    
    return {
      isLoggedIn: !isLoginPage && hasUserEntry,
      isLoginPage,
      hasShadowDOM: !!weishiExtractor.getShadowRoot(),
      url
    };
  },

  /**
   * 验证 DOM 是否存在（用于提取前检查）
   */
  validateDOM: (selector, inShadow = false) => {
    let el;
    if (inShadow) {
      el = weishiExtractor.shadowQuery(selector);
    } else {
      el = document.querySelector(selector);
    }
    return {
      exists: !!el,
      tag: el?.tagName,
      visible: el?.offsetParent !== null,
      inShadowDOM: inShadow
    };
  },

  /**
   * 批量提取（带置信度）
   */
  batchExtract: (selectors) => {
    const results = {};
    let confidence = 1.0;
    
    selectors.forEach(({name, selector, inShadow, transform}) => {
      let el;
      if (inShadow) {
        el = weishiExtractor.shadowQuery(selector);
      } else {
        el = document.querySelector(selector);
      }
      
      if (el) {
        let value = el.textContent?.trim();
        if (transform) value = transform(value);
        results[name] = value;
      } else {
        results[name] = null;
        confidence *= 0.7;
      }
    });

    return { results, confidence };
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = weishiExtractor;
}
