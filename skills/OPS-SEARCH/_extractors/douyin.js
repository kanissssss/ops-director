/**
 * 抖音统一数据提取器 v1.2
 *
 * 功能：
 * - 搜索结果提取
 * - 用户主页数据提取
 * - 视频详情提取
 * - 创作者后台数据提取
 * - 登录状态检测
 *
 * 平台特性：
 * - "播放量"出现3次，需用 [role="tabpanel"] 隔离数据中心
 * - MCN机构和抖音号是合并文本，需字符串解析
 * - 关注/粉丝/获赞三个数字连续排列，顺序固定
 */

const dyExtractor = {

  /**
   * 提取叶子节点文本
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
   * 从叶子节点提取数字（按顺序）
   */
  extractNumbers: function(count = 3) {
    const leaves = dyExtractor.getLeaves();
    const numbers = [];

    leaves.forEach(t => {
      const cleanNum = t.replace(/,/g, '');
      const match = cleanNum.match(/^(\d+\.?\d*)(万)?$/);
      if (match) {
        let num = parseFloat(match[1]);
        if (match[2] === '万') num *= 10000;
        if (num > 0 && !numbers.includes(num)) {
          numbers.push(num);
        }
      }
    });

    return numbers.slice(0, count);
  },

  /**
   * 解析抖音号（格式：抖音号：dylgrvr9whoy）
   */
  parseDouyinId: function(text) {
    const match = text.match(/抖音号[：:]\s*(\w+)/);
    return match ? match[1] : null;
  },

  /**
   * 解析MCN机构
   */
  parseMCN: function(text) {
    const match = text.match(/所属MCN[：:]\s*([^\s\n]+)/);
    return match ? match[1] : null;
  },

  /**
   * 搜索结果提取 v1.2
   * 抖音搜索结果动态加载，优先使用 DOM 提取
   */
  searchResults: function(limit = 10) {
    const results = [];

    // 尝试多种选择器
    const selectors = [
      'a[href*="/video/"]',
      '[class*="video-card"] a',
      '[class*="video-list"] a'
    ];

    let links = [];
    for (const sel of selectors) {
      links = Array.from(document.querySelectorAll(sel));
      if (links.length > 0) break;
    }

    links.forEach((link) => {
      if (results.length >= limit) return;

      const href = link.getAttribute('href');
      const title = link.textContent?.trim();

      if (href && title && title.length > 3 && title.length < 200) {
        results.push({
          title,
          url: href
        });
      }
    });

    if (results.length < 3) {
      // 降级到叶子节点
      const leaves = dyExtractor.getLeaves();
      const titles = [];
      const skipPatterns = [/抖音/, /微信/, /微博/, /搜索/, /下载/, /客户端/, /精选/, /推荐/, /关注/, /朋友/, /我的/, /直播/, /放映/];

      leaves.forEach(t => {
        if (t.length > 5 && t.length < 50) {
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
        suggestion: '视频链接选择器未匹配，使用叶子节点备选'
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
   * 创作者后台 - 账号数据提取
   */
  creatorAccount: function() {
    const text = document.body.innerText;
    const data = {
      douyinId: dyExtractor.parseDouyinId(text),
      mcn: dyExtractor.parseMCN(text),
      following: null,
      fans: null,
      likes: null
    };

    // 从三个连续数字中根据大小判断类型
    const numbers = dyExtractor.extractNumbers(10);

    if (numbers.length >= 3) {
      data.following = numbers.find(n => n > 0 && n < 10000) || numbers[0];
      data.fans = numbers.find(n => n >= 100 && n < 10000000) || numbers[1];
      data.likes = numbers.filter(n => n >= 10000).sort((a, b) => b - a)[0] || numbers[2];
    }

    return {
      status: data.douyinId ? 'success' : 'partial',
      data
    };
  },

  /**
   * 创作者后台 - 视频列表提取
   */
  videoList: function(limit = 10) {
    const videos = [];

    // 尝试多种选择器
    const selectors = [
      '[class*="video-item"]',
      '[class*="video-card"]',
      '[class*="video-list"] > div'
    ];

    let blocks = [];
    for (const sel of selectors) {
      blocks = Array.from(document.querySelectorAll(sel));
      if (blocks.length > 0) break;
    }

    blocks.forEach((block) => {
      if (videos.length >= limit) return;

      const titleEl = block.querySelector('[class*="title"]');
      const title = titleEl?.textContent?.trim();

      if (title) {
        const statsText = block.textContent || '';
        const playMatch = statsText.match(/播放[^\d]*([\d,]+)/);
        const likeMatch = statsText.match(/点赞[^\d]*([\d,]+)/);
        const commentMatch = statsText.match(/评论[^\d]*([\d,]+)/);

        videos.push({
          title,
          play: playMatch ? parseInt(playMatch[1].replace(/,/g, '')) : null,
          like: likeMatch ? parseInt(likeMatch[1].replace(/,/g, '')) : null,
          comment: commentMatch ? parseInt(commentMatch[1].replace(/,/g, '')) : null
        });
      }
    });

    return {
      status: videos.length > 0 ? 'success' : 'partial',
      count: videos.length,
      videos
    };
  },

  /**
   * 数据中心 - 使用 [role="tabpanel"] 隔离"播放量"
   * 重要：页面中"播放量"出现3次，必须隔离
   */
  dataCenter: function() {
    const panel = document.querySelector('[role="tabpanel"]');
    if (!panel) {
      return {
        status: 'error',
        error: '数据中心面板未找到，请确认是否在数据中心页面',
        suggestion: '数据中心 URL 通常是 https://creator.douyin.com/data'
      };
    }

    const text = panel.innerText;
    const data = {
      play: null,
      like: null,
      comment: null,
      share: null
    };

    const playMatch = text.match(/播放[^\d]*([\d,]+)/);
    const likeMatch = text.match(/(?:点赞)[^\d]*([\d,]+)/);
    const commentMatch = text.match(/评论[^\d]*([\d,]+)/);
    const shareMatch = text.match(/分享[^\d]*([\d,]+)/);

    if (playMatch) data.play = parseInt(playMatch[1].replace(/,/g, ''));
    if (likeMatch) data.like = parseInt(likeMatch[1].replace(/,/g, ''));
    if (commentMatch) data.comment = parseInt(commentMatch[1].replace(/,/g, ''));
    if (shareMatch) data.share = parseInt(shareMatch[1].replace(/,/g, ''));

    return {
      status: 'success',
      panel: '[role="tabpanel"]',
      data
    };
  },

  /**
   * 视频详情提取
   */
  videoDetail: function() {
    const url = window.location.href;
    const videoIdMatch = url.match(/\/video\/(\d+)/);
    const videoId = videoIdMatch?.[1];

    const data = {
      videoId,
      title: null,
      author: null,
      authorId: null,
      play: null,
      like: null,
      comment: null,
      collect: null,
      share: null
    };

    // 提取标题
    const titleEl = document.querySelector('h1, [class*="video-title"]');
    data.title = titleEl?.textContent?.trim();

    // 提取作者
    const authorEl = document.querySelector('[class*="author-name"]');
    const authorLink = authorEl?.closest('a') || document.querySelector('a[href*="/user/"]');
    data.authorId = authorLink?.getAttribute('href')?.match(/\/user\/(\d+)/)?.[1];
    data.author = authorEl?.textContent?.trim() || authorLink?.textContent?.trim();

    // 从页面提取互动数据
    const text = document.body.innerText;
    const statsMatch = text.match(/(?:点赞|评论|收藏|分享)[^\d]*([\d,]+)/g);

    return {
      status: videoId ? 'success' : 'partial',
      data
    };
  },

  /**
   * 登录状态检测
   */
  isLoggedIn: function() {
    const url = window.location.href;
    const body = document.body.textContent;

    const isLoginPage = url.includes('login') ||
                        body.includes('登录') ||
                        body.includes('扫码');

    // 检测用户入口
    const hasUserEntry = !!(
      document.querySelector('[class*="user-info"]') ||
      document.querySelector('[class*="avatar"]') ||
      document.querySelector('a[href*="/user/"]')
    );

    return {
      isLoggedIn: !isLoginPage && hasUserEntry,
      isLoginPage,
      hasUserEntry,
      url
    };
  },

  /**
   * 验证 DOM 是否存在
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
  module.exports = dyExtractor;
}
