/**
 * 统一模式库 v3.0
 *
 * 特性：
 * - 版本管理：每平台独立版本号，追踪变更
 * - 变更检测：记录最后验证时间 + 稳定性评分
 * - 降级策略：L1选择器 → L2叶子节点 → L3原始数据
 * - 创作者后台专用模式
 */

const patterns = {

  // ==================== 版本信息 ====================
  version: '3.0.0',
  lastUpdated: '2026-03-29',

  // ==================== 小红书模式 ====================
  xiaohongshu: {
    version: '2.0.0',

    // 稳定性评分（0-100）
    stability: 70,

    // DOM 选择器（按优先级排列）
    selectors: {
      // 搜索结果
      searchResult: [
        'a[href*="/search_result/"]',
        '[class*="search-result"] a',
        '[class*="note-list"] a'
      ],
      noteCard: [
        '[class*="note-card"]',
        '[class*="note-item"]',
        '[class*="explore-card"]'
      ],
      noteTitle: [
        'h3[class*="title"]',
        '[class*="title"]',
        '[class*="note-title"]'
      ],
      userLink: [
        'a[href*="/user/profile/"]'
      ],

      // 用户主页
      userProfile: {
        nickname: ['[class*="nickname"]', '[class*="name"]', 'h1'],
        bio: ['[class*="bio"]', '[class*="desc"]', '[class*="intro"]'],
        fans: ['[class*="fans"]', '[class*="follower"]'],
        following: ['[class*="following"]'],
        likes: ['[class*="likes"]', '[class*="like"]']
      },

      // 笔记详情
      noteDetail: {
        title: ['h1', '[class*="title"]'],
        author: ['[class*="author"] a', 'a[href*="/user/profile/"]'],
        likes: ['[class*="like"]', '[class*="heart"]'],
        collects: ['[class*="collect"]', '[class*="save"]'],
        comments: ['[class*="comment"]']
      }
    },

    // 创作者后台专用选择器
    creator: {
      version: '1.0.0',

      // 笔记管理页面
      noteManager: {
        // 实际验证的选择器（2026-03-29）
        container: ['.note', '[class*="note-item"]'],
        info: ['.info', '[class*="note-info"]'],
        title: ['.info', 'h3', '[class*="title"]'],
        time: ['.time', '[class*="time"]'],
        // 数据顺序：浏览、赞、藏、评论、分享（发布日后连续数字）
        dataAfterPublish: true,
        dataOrder: ['views', 'likes', 'collects', 'comments', 'shares']
      },

      // 首页概览
      home: {
        container: ['[class*="overview"]', '[class*="summary"]'],
        nickname: ['[class*="nickname"]', 'h1'],
        fans: ['[class*="fans"]'],
        likes: ['[class*="likes"]'],
        notes: ['[class*="notes"]']
      },

      // 数据看板
      dataOverview: {
        container: ['[class*="chart"]', '[class*="graph"]', 'canvas'],
        stats: ['[class*="stat-item"]']
      }
    },

    // 叶子节点查找规则
    // 注意：创作者后台和用户主页结构不同！
    // 用户主页：数字在标签前（如 "粉丝 1万"）
    // 创作者后台：数据在发布日后（如 "发布于 xxx 4033 9 66 61"）
    leafRules: {
      // 用户主页（数字在标签前）
      userProfile: {
        '赞': -1,  // 后向查找
        '收藏': -1,
        '评论': -1,
        '粉丝': -1,
        '关注': -1,
        '获赞': -1
      },
      // 创作者后台（数字在发布日后）
      creator: {
        afterPublish: true,  // 数据在发布日之后
        order: ['views', 'likes', 'collects', 'comments', 'shares'],
        maxDistance: 10
      }
    },

    // 页面特征（用于验证）
    signatures: {
      searchResult: ['搜索结果', '找到约', '相关笔记'],
      userProfile: ['小红书号', 'IP属地', '关注', '粉丝'],
      noteDetail: ['赞', '收藏', '评论', '分享'],
      // 创作者后台特征
      creatorHome: ['创作服务平台', '首页', '数据看板'],
      creatorNoteManager: ['笔记管理', '全部笔记', '已发布']
    },

    // URL 模板
    urls: {
      search: (keyword) => `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(keyword)}&type=51`,
      user: (userId) => `https://www.xiaohongshu.com/user/profile/${userId}`,
      note: (noteId) => `https://www.xiaohongshu.com/discovery/item/${noteId}`,
      explore: 'https://www.xiaohongshu.com/explore',
      creator: 'https://creator.xiaohongshu.com'
    },

    // 正则表达式
    regex: {
      noteId: /\/discovery\/item\/([a-f0-9]+)/,
      userId: /\/user\/profile\/([a-f0-9]+)/,
      searchResultId: /\/search_result\/([a-f0-9]+)/,
      number: /(\d+\.?\d*)([万亿]?)/,
      likes: /(\d+\.?\d*)([万])?赞/,
      fans: /(\d+\.?\d*)([万])?粉丝/
    }
  },

  // ==================== 抖音模式 ====================
  douyin: {
    version: '1.1.0',

    selectors: {
      // 搜索结果
      searchResult: [
        '[class*="video-list"] a',
        '[class*="search-result"] a[href*="/video/"]'
      ],
      videoCard: [
        '[class*="video-card"]',
        '[class*="video-item"]'
      ],
      videoTitle: [
        '[class*="title"]',
        '[class*="video-title"]'
      ],

      // 用户主页
      userProfile: {
        nickname: ['[class*="nickname"]', '[class*="author-name"]'],
        douyinId: ['[class*="douyin-id"]'],
        fans: ['[class*="fans"]'],
        following: ['[class*="following"]'],
        likes: ['[class*="likes"]']
      },

      // 数据中心（需隔离）
      dataCenter: {
        container: '[role="tabpanel"]',
        play: null,  // 通过 text 匹配
        like: null,
        comment: null
      }
    },

    // 页面特征
    signatures: {
      searchResult: ['视频', '综合', '最热'],
      userProfile: ['抖音号', '关注', '粉丝', '获赞'],
      dataCenter: ['数据概览', '播放量', '粉丝数据']
    },

    urls: {
      search: (keyword) => `https://www.douyin.com/search/${encodeURIComponent(keyword)}`,
      user: (uid) => `https://www.douyin.com/user/${uid}`,
      video: (videoId) => `https://www.douyin.com/video/${videoId}`,
      creator: 'https://creator.douyin.com',
      hotsearch: 'https://www.douyin.com/hot-search'
    },

    regex: {
      videoId: /\/video\/(\d+)/,
      userId: /\/user\/(\d+)/,
      awemeId: /\/aweme\/v1\/detail\/\?id=(\d+)/,
      douyinId: /抖音号[：:]\s*(\w+)/,
      mcn: /所属MCN[：:]\s*([^\s\n]+)/,
      number: /^[\d,]+$/,
      plays: /播放[^\d]*([\d,]+)/,
      likes: /点赞[^\d]*([\d,]+)/
    },

    // 特殊处理
    specialCases: {
      // "播放量"出现3次，必须用 [role="tabpanel"] 隔离
      playIsolation: true,
      // 关注/粉丝/获赞三个数字连续排列
      sequentialNumbers: true
    }
  },

  // ==================== 视频号模式 ====================
  weishi: {
    version: '1.0.0',

    // Shadow DOM 选择器
    shadowSelectors: {
      container: 'wujie-app',
      videoList: ['[class*="video-list"]', '[class*="video-item"]'],
      userProfile: ['[class*="profile"]', '[class*="user-info"]'],
      videoCard: ['[class*="video-card"]']
    },

    // 主文档选择器
    selectors: {
      searchResult: ['[class*="search-result"]'],
      userProfile: ['[class*="profile-info"]']
    },

    signatures: {
      searchResult: ['视频号搜索', '相关视频'],
      userProfile: ['关注', '粉丝', '获赞']
    },

    urls: {
      search: (keyword) => `https://channels.weixin.qq.com/search?search_text=${encodeURIComponent(keyword)}`,
      user: (username) => `https://channels.weixin.qq.com/profile/${username}`,
      creator: 'https://channels.weixin.qq.com'
    },

    regex: {
      videoId: /\/detail\/(\d+)/,
      userId: /\/profile\/([^/?]+)/
    },

    // 特殊处理
    specialCases: {
      // 视频在 Shadow DOM
      shadowDOM: true
    }
  },

  // ==================== B站模式 ====================
  bilibili: {
    version: '1.0.0',

    selectors: {
      searchResult: [
        '[class*="video-list"] a',
        '[class*="search-result"] a'
      ],
      videoCard: [
        '[class*="video-card"]',
        '[class*="bili-video-card"]'
      ],
      videoTitle: [
        '[class*="title"]',
        '.video-title'
      ],

      userProfile: {
        nickname: ['[class*="nickname"]', '.username'],
        fans: ['[class*="fans"]', '.fan'],
        following: ['[class*="following"]'],
        likes: ['[class*="like"]']
      }
    },

    signatures: {
      searchResult: ['视频', '综合', '最多播放'],
      userProfile: ['关注', '粉丝', '获赞', '播放']
    },

    urls: {
      search: (keyword) => `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`,
      user: (mid) => `https://space.bilibili.com/${mid}`,
      video: (bvid) => `https://www.bilibili.com/video/${bvid}`,
      creator: 'https://member.bilibili.com'
    },

    regex: {
      bvid: /\/video\/(BV\w+)/,
      mid: /\/space\/(\d+)/,
      aid: /\/video\/(\d+)/,
      number: /(\d+[\d,]*)/,
      plays: /播放[^\d]*([\d,]+)/,
      likes: /点赞[^\d]*([\d,]+)/
    }
  },

  // ==================== 通用工具 ====================

  /**
   * 等待条件获取
   * @param {string} platform - 平台名
   * @param {string} pageType - 页面类型
   * @returns {string[]} 等待条件数组
   */
  waitFor: (platform, pageType) => {
    const p = patterns[platform];
    if (!p) return [];
    const sigs = p.signatures?.[pageType];
    return sigs || [];
  },

  /**
   * 验证页面类型
   * @param {string} platform - 平台名
   * @param {string} pageType - 页面类型
   * @returns {{valid: boolean, found: string[]}}
   */
  validatePage: (platform, pageType) => {
    const conditions = patterns.waitFor(platform, pageType);
    const bodyText = document.body.textContent;
    const found = conditions.filter(c => bodyText.includes(c));
    return {
      valid: found.length > 0,
      found,
      missing: conditions.filter(c => !found.includes(c))
    };
  },

  /**
   * 多选择器查询（返回第一个匹配的）
   * @param {string[]} selectors - 选择器数组
   * @param {string} scope - 作用域
   * @returns {Element|null}
   */
  queryFirst: (selectors, scope = document) => {
    for (const sel of selectors) {
      try {
        const el = scope.querySelector(sel);
        if (el) return el;
      } catch (e) {
        // 无效选择器，跳过
      }
    }
    return null;
  },

  /**
   * 多选择器查询所有
   * @param {string[]} selectors - 选择器数组
   * @param {string} scope - 作用域
   * @returns {Element[]}
   */
  queryAll: (selectors, scope = document) => {
    const results = [];
    for (const sel of selectors) {
      try {
        const els = scope.querySelectorAll(sel);
        results.push(...Array.from(els));
      } catch (e) {
        // 无效选择器，跳过
      }
    }
    return results;
  },

  /**
   * 数字解析（支持万、亿）
   * @param {string} str - 数字字符串
   * @returns {number|null}
   */
  parseNumber: (str) => {
    if (!str) return null;
    const match = str.match(/(\d+\.?\d*)([万亿]?)/);
    if (!match) return null;
    let num = parseFloat(match[1]);
    const unit = match[2];
    if (unit === '万') num *= 10000;
    if (unit === '亿') num *= 100000000;
    return num;
  },

  /**
   * 生成提取器配置
   * @param {string} platform - 平台名
   * @param {string} extractType - 提取类型
   * @returns {object} 提取器配置
   */
  getExtractorConfig: (platform, extractType) => {
    const p = patterns[platform];
    if (!p) return null;

    return {
      platform,
      extractType,
      selectors: p.selectors?.[extractType] || p.selectors,
      urls: p.urls,
      regex: p.regex,
      version: p.version
    };
  }
};

// 导出
if (typeof module !== 'undefined' && module.exports) {
  module.exports = patterns;
}
