/**
 * B站（Bilibili）统一数据提取器
 *
 * 功能：
 * - 搜索结果提取
 * - 用户主页数据提取
 * - 视频详情提取
 * - 创作者后台数据提取
 * - 登录状态检测
 *
 * 平台特性：
 * - 视频有 BV 号（BV1xx4y1x7EN）和 AV 号
 * - 播放、点赞、投币、收藏、分享分开展示
 * - 用户有 UID 和用户名
 */

const biliExtractor = {

  /**
   * 提取叶子节点文本
   */
  getLeaves: () => {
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
   * 搜索结果提取
   * @param {number} limit - 最大条数
   */
  searchResults: (limit = 10) => {
    const results = [];

    // 方法1：从视频卡片提取
    const videoCards = document.querySelectorAll(
      '[class*="video-list"] a[href*="/video/"], ' +
      '[class*="bili-video-card"], ' +
      '[class*="video-card"]'
    );

    if (videoCards.length > 0) {
      videoCards.forEach((card, idx) => {
        if (idx >= limit) return;

        const href = card.getAttribute('href');
        const bvid = href?.match(/\/video\/(BV\w+)/)?.[1];

        // 查找标题
        const titleEl = card.querySelector(
          '[class*="title"], [class*="video-title"], .video-name'
        );
        const title = titleEl?.textContent?.trim();

        // 查找作者
        const authorEl = card.querySelector(
          '[class*="author"], [class*="up"], [class*="name"]'
        );
        const author = authorEl?.textContent?.trim();

        // 查找播放量
        const playEl = card.querySelector('[class*="play"], [class*="views"]');
        const playText = playEl?.textContent?.trim();

        if (title) {
          results.push({
            bvid,
            title,
            author,
            play: playText,
            url: href
          });
        }
      });
    }

    // 方法2：从叶子节点提取
    if (results.length < 3) {
      const leaves = biliExtractor.getLeaves();
      const titles = [];
      const seen = new Set();

      leaves.forEach(t => {
        if (t.length > 10 && t.length < 80 && !seen.has(t) && !/^\d+$/.test(t)) {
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
      method: 'dom',
      count: results.length,
      results
    };
  },

  /**
   * 用户主页数据提取
   */
  userProfile: () => {
    const data = {
      uid: null,
      nickname: null,
      fans: null,
      following: null,
      likes: null,
      videos: []
    };

    // 提取 UID
    const url = window.location.href;
    const uidMatch = url.match(/space\.bilibili\.com\/(\d+)/);
    data.uid = uidMatch?.[1];

    // 提取昵称
    const nicknameEl = document.querySelector(
      '[class*="nickname"], [class*="username"], .user-name, h1'
    );
    data.nickname = nicknameEl?.textContent?.trim();

    // 从页面文本提取统计数据
    const text = document.body.innerText;
    const statsMatch = text.match(/粉丝[^\d]*([\d,]+)/);
    const followingMatch = text.match(/关注[^\d]*([\d,]+)/);
    const likesMatch = text.match(/获赞[^\d]*([\d,]+)/);

    if (statsMatch) data.fans = parseInt(statsMatch[1].replace(/,/g, ''));
    if (followingMatch) data.following = parseInt(followingMatch[1].replace(/,/g, ''));
    if (likesMatch) data.likes = parseInt(likesMatch[1].replace(/,/g, ''));

    // 提取视频列表
    const videoCards = document.querySelectorAll(
      '[class*="video-list"] a[href*="/video/"], ' +
      '.video-card a[href*="/video/"]'
    );
    videoCards.slice(0, 10).forEach(card => {
      const href = card.getAttribute('href');
      const bvid = href?.match(/\/video\/(BV\w+)/)?.[1];
      const titleEl = card.querySelector('[class*="title"]');
      const title = titleEl?.textContent?.trim();
      if (bvid && title) {
        data.videos.push({ bvid, title, url: href });
      }
    });

    return {
      status: data.uid || data.nickname ? 'success' : 'partial',
      data
    };
  },

  /**
   * 视频详情提取
   */
  videoDetail: () => {
    const url = window.location.href;
    const bvid = url.match(/\/video\/(BV\w+)/)?.[1];

    const data = {
      bvid,
      title: null,
      author: null,
      authorUid: null,
      play: null,
      like: null,
      coin: null,
      favorite: null,
      share: null,
      publishTime: null,
      tags: []
    };

    // 提取标题
    const titleEl = document.querySelector(
      'h1, [class*="video-title"], [class*="title"]'
    );
    data.title = titleEl?.textContent?.trim();

    // 提取作者
    const authorEl = document.querySelector(
      '[class*="up-name"], [class*="author-name"], a[href*="/space/"]'
    );
    const authorLink = authorEl?.getAttribute('href');
    data.authorUid = authorLink?.match(/space\.bilibili\.com\/(\d+)/)?.[1];
    data.author = authorEl?.textContent?.trim();

    // 从页面提取互动数据
    const text = document.body.innerText;

    // 播放
    const playMatch = text.match(/播放[^\d]*([\d,]+)/);
    if (playMatch) data.play = parseInt(playMatch[1].replace(/,/g, ''));

    // 点赞
    const likeMatch = text.match(/点赞[^\d]*([\d,]+)/);
    if (likeMatch) data.like = parseInt(likeMatch[1].replace(/,/g, ''));

    // 投币
    const coinMatch = text.match(/投币[^\d]*([\d,]+)/);
    if (coinMatch) data.coin = parseInt(coinMatch[1].replace(/,/g, ''));

    // 收藏
    const favMatch = text.match(/收藏[^\d]*([\d,]+)/);
    if (favMatch) data.favorite = parseInt(favMatch[1].replace(/,/g, ''));

    // 分享
    const shareMatch = text.match(/分享[^\d]*([\d,]+)/);
    if (shareMatch) data.share = parseInt(shareMatch[1].replace(/,/g, ''));

    // 提取标签
    const tagEls = document.querySelectorAll(
      '[class*="tag"], a[href*="/tag/"], .tag-link'
    );
    data.tags = Array.from(tagEls)
      .map(el => el.textContent?.trim())
      .filter(t => t && !t.includes('标签'));

    return {
      status: bvid ? 'success' : 'partial',
      data
    };
  },

  /**
   * 创作者后台数据提取
   */
  creatorDashboard: () => {
    const data = {
      nickname: null,
      fans: null,
      views: null,
      likes: null,
      coins: null,
      favorites: null
    };

    // 提取昵称
    const nicknameEl = document.querySelector(
      '[class*="nickname"], [class*="username"], .user-name'
    );
    data.nickname = nicknameEl?.textContent?.trim();

    // 从页面提取数据
    const text = document.body.innerText;

    const fansMatch = text.match(/粉丝[^\d]*([\d,]+)/);
    const viewsMatch = text.match(/总播放[^\d]*([\d,]+)/);
    const likesMatch = text.match(/点赞[^\d]*([\d,]+)/);
    const coinsMatch = text.match(/投币[^\d]*([\d,]+)/);
    const favMatch = text.match(/收藏[^\d]*([\d,]+)/);

    if (fansMatch) data.fans = parseInt(fansMatch[1].replace(/,/g, ''));
    if (viewsMatch) data.views = parseInt(viewsMatch[1].replace(/,/g, ''));
    if (likesMatch) data.likes = parseInt(likesMatch[1].replace(/,/g, ''));
    if (coinsMatch) data.coins = parseInt(coinsMatch[1].replace(/,/g, ''));
    if (favMatch) data.favorites = parseInt(favMatch[1].replace(/,/g, ''));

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
    const hasUserEntry = !!document.querySelector(
      '[class*="user-info"], [class*="avatar"], a[href*="/space/"]'
    );

    return {
      isLoggedIn: !isLoginPage && hasUserEntry,
      isLoginPage,
      url
    };
  },

  /**
   * 验证 DOM 是否存在
   */
  validateDOM: (selector) => {
    const el = document.querySelector(selector);
    return {
      exists: !!el,
      tag: el?.tagName,
      visible: el?.offsetParent !== null
    };
  },

  /**
   * 批量提取（带置信度）
   */
  batchExtract: (fields) => {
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
  module.exports = biliExtractor;
}
