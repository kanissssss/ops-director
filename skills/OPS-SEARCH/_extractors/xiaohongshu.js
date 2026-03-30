/**
 * 小红书统一数据提取器 v1.3
 *
 * 功能：
 * - 搜索结果提取
 * - 用户主页数据提取
 * - 笔记详情提取
 * - 评论采集
 * - 登录状态检测
 *
 * 使用方式：
 * evaluate_script(() => xhsExtractor.searchResults())
 * evaluate_script(() => xhsExtractor.userProfile())
 */

const xhsExtractor = {

  /**
   * 提取叶子节点文本（通用方法）
   */
  getLeaves: function() {
    const leaves = [];
    document.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0 && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE') {
        const t = el.textContent?.trim();
        if (t) leaves.push(t);
      }
    });
    return leaves;
  },

  /**
   * 查找前一个兄弟元素中的数字（小红书特殊：数字在标签前）
   * @param {string} keyword - 关键词
   * @param {number} maxDistance - 最大距离（元素个数）
   */
  findBefore: function(keyword, maxDistance = 10) {
    const allEls = Array.from(document.querySelectorAll('*'));
    for (let i = 0; i < allEls.length; i++) {
      const text = allEls[i].textContent?.trim();
      if (text === keyword) {
        // 向前查找数字
        for (let j = Math.max(0, i - maxDistance); j < i; j++) {
          const beforeText = allEls[j].textContent?.trim();
          if (/^\d+\.?\d*[万]?$/.test(beforeText)) {
            return beforeText;
          }
        }
        // 如果没找到数字，返回前一个元素的文本
        if (i > 0) return allEls[i - 1].textContent?.trim();
      }
    }
    return null;
  },

  /**
   * 搜索结果提取 v1.3 - 修复版
   * @param {number} limit - 最大条数
   */
  searchResults: function(limit = 10) {
    const results = [];

    // 从链接提取笔记
    const noteLinks = document.querySelectorAll('a[href*="/search_result/"]');
    noteLinks.forEach((link) => {
      if (results.length >= limit) return;

      const href = link.getAttribute('href');
      if (!href) return;

      const noteIdMatch = href.match(/\/search_result\/([a-f0-9]+)/);
      if (!noteIdMatch) return;

      const noteId = noteIdMatch[1];

      // 向上查找父容器
      let parent = link.parentElement;
      for (let i = 0; i < 5 && parent; i++) {
        if (parent.className && /note|item|card|feed/.test(parent.className)) break;
        parent = parent.parentElement;
      }
      parent = parent || link.parentElement;

      // 提取标题 - 多种选择器尝试
      let title = null;
      const titleSelectors = ['h3', '[class*="title"]', '[class*="note"]'];
      for (const sel of titleSelectors) {
        const el = parent.querySelector(sel);
        if (el?.textContent?.trim()) {
          title = el.textContent.trim();
          break;
        }
      }

      // 提取作者
      const userLink = parent.querySelector('a[href*="/user/profile/"]');
      const author = userLink?.textContent?.trim()?.split('\n')[0] || null;

      if (title) {
        results.push({
          noteId,
          title: title.length > 100 ? title.substring(0, 100) + '...' : title,
          author,
          url: href
        });
      }
    });

    // 如果 DOM 提取失败，使用叶子节点作为备选
    if (results.length < 3) {
      const leaves = xhsExtractor.getLeaves();
      const titles = [];
      const skipPatterns = [/^\d+$/, /小红书/, /抖音/, /微信/, /微博/, /IP/, /属地/, /ICP/, /粤/, /京ICP备/, /网络文化/, /广播电视/, /违法/, /互联网宗教/, /收藏/, /关注/, /粉丝/, /获赞/, /点赞/, /评论/];

      leaves.forEach(t => {
        if (t.length > 10 && t.length < 80) {
          const shouldSkip = skipPatterns.some(p => p.test(t));
          if (!shouldSkip && !titles.includes(t)) {
            titles.push(t);
          }
        }
      });

      return {
        status: 'partial',
        method: 'leaves',
        count: titles.length,
        titles: titles.slice(0, limit),
        suggestion: 'DOM 选择器匹配不足，使用叶子节点备选'
      };
    }

    return {
      status: 'success',
      method: 'dom',
      count: results.length,
      results
    };
  },

  /**
   * 用户主页数据提取 v1.3
   */
  userProfile: function() {
    const leaves = xhsExtractor.getLeaves();
    const data = {
      userId: null,
      nickname: null,
      xhsId: null,
      ipLocation: null,
      bio: null,
      following: null,
      fans: null,
      likes: null,
      notes: []
    };

    // 提取用户ID - 从任意链接中查找
    const profileLinks = document.querySelectorAll('a[href*="/user/profile/"]');
    for (const link of profileLinks) {
      const href = link.getAttribute('href');
      const match = href?.match(/\/user\/profile\/([a-f0-9]+)/);
      if (match) {
        data.userId = match[1];
        break;
      }
    }

    // 提取昵称 - 多种方式
    const nicknameEl = document.querySelector('[class*="nickname"], [class*="user-name"], h1');
    if (nicknameEl) {
      data.nickname = nicknameEl.textContent?.trim();
    }
    if (!data.nickname) {
      // 从叶子节点找
      for (let i = 0; i < leaves.length; i++) {
        const t = leaves[i];
        if (t.length >= 2 && t.length <= 20 && !/^\d+$/.test(t) && !/粉丝|关注|获赞|收藏/.test(t)) {
          data.nickname = t;
          break;
        }
      }
    }

    // 提取小红书号
    const xhsIdIdx = leaves.findIndex(t => /小红书号/.test(t));
    if (xhsIdIdx >= 0 && xhsIdIdx < leaves.length - 1) {
      data.xhsId = leaves[xhsIdIdx + 1].replace('：', '').replace(':', '');
    }

    // 提取IP属地
    const ipIdx = leaves.findIndex(t => /IP属地/.test(t));
    if (ipIdx >= 0 && ipIdx < leaves.length - 1) {
      data.ipLocation = leaves[ipIdx + 1];
    }

    // 使用 findBefore 提取关键数据
    const following = xhsExtractor.findBefore('关注');
    const fans = xhsExtractor.findBefore('粉丝');
    const likes = xhsExtractor.findBefore('获赞与收藏');

    if (following) data.following = parseFloat(following.replace(/[万]/g, '')) || following;
    if (fans) data.fans = parseFloat(fans.replace(/[万]/g, '')) || fans;
    if (likes) {
      const likesNum = parseFloat(likes.replace(/[万]/g, ''));
      data.likes = isNaN(likesNum) ? likes : likesNum;
    }

    // 提取笔记列表
    const noteLinks = document.querySelectorAll('a[href*="/user/profile/"][href*="xsec_source=pc_note"]');
    noteLinks.forEach((link) => {
      if (data.notes.length >= 10) return;
      const href = link.getAttribute('href');
      const match = href?.match(/\/user\/profile\/[a-f0-9]+\/([a-f0-9]+)/);
      if (match) {
        const noteId = match[1];
        // 尝试找标题
        let title = link.textContent?.trim();
        if (title && title.length > 5 && title.length < 100) {
          data.notes.push({ noteId, title });
        }
      }
    });

    return {
      status: data.userId ? 'success' : 'partial',
      data
    };
  },

  /**
   * 笔记详情提取
   */
  noteDetail: function() {
    const leaves = xhsExtractor.getLeaves();
    const data = {
      noteId: null,
      title: null,
      author: null,
      authorId: null,
      publishTime: null,
      likes: null,
      collects: null,
      comments: null,
      share: null,
      tags: []
    };

    // 提取笔记ID
    const url = window.location.href;
    const noteIdMatch = url.match(/\/discovery\/item\/([a-f0-9]+)/);
    data.noteId = noteIdMatch?.[1];

    // 提取标题
    const titleEl = document.querySelector('h1, [class*="title"]');
    data.title = titleEl?.textContent?.trim();

    // 提取作者
    const authorLink = document.querySelector('a[href*="/user/profile/"]');
    const authorIdMatch = authorLink?.getAttribute('href')?.match(/\/user\/profile\/([a-f0-9]+)/);
    data.authorId = authorIdMatch?.[1];
    data.author = authorLink?.textContent?.trim()?.split('\n')[0];

    // 提取互动数据
    const likes = xhsExtractor.findBefore('赞');
    const collects = xhsExtractor.findBefore('收藏');
    const comments = xhsExtractor.findBefore('评论');

    if (likes) data.likes = likes;
    if (collects) data.collects = collects;
    if (comments) data.comments = comments;

    // 提取标签
    const tagEls = document.querySelectorAll('[class*="tag"], a[href*="/topic/"]');
    data.tags = Array.from(tagEls)
      .map(el => el.textContent?.trim())
      .filter(t => t && t.startsWith('#'));

    return {
      status: data.noteId ? 'success' : 'partial',
      data
    };
  },

  /**
   * 登录状态检测
   */
  isLoggedIn: function() {
    const url = window.location.href;
    const body = document.body.textContent;

    // 检测是否为登录页
    const isLoginPage = url.includes('login') ||
                        ['登录', '扫码', '请先登录', '小红书扫码'].some(k => body.includes(k));

    // 检测用户入口是否存在
    const profileLinks = document.querySelectorAll('a[href*="/user/profile/"]');
    const hasUserEntry = profileLinks.length > 0;

    // 额外检查：是否有明显的登录按钮
    const loginButtons = document.querySelectorAll('button, a');
    let hasLoginButton = false;
    loginButtons.forEach(el => {
      const text = el.textContent?.trim();
      if (text === '登录' || text === '注册') {
        hasLoginButton = true;
      }
    });

    return {
      isLoggedIn: !isLoginPage && hasUserEntry && !hasLoginButton,
      isLoginPage,
      hasUserEntry,
      hasLoginButton,
      url
    };
  },

  /**
   * 验证 DOM 是否存在（用于提取前检查）
   */
  validateDOM: function(selector) {
    try {
      const el = document.querySelector(selector);
      return {
        exists: !!el,
        tag: el?.tagName || null,
        visible: el?.offsetParent !== null
      };
    } catch (e) {
      return { exists: false, error: e.message };
    }
  },

  /**
   * 批量提取（带置信度）
   */
  batchExtract: function(fields) {
    const results = {};
    let confidence = 1.0;

    fields.forEach(({name, selector, transform}) => {
      const el = document.querySelector(selector);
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
  module.exports = xhsExtractor;
}
