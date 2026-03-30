/**
 * 视频列表采集
 */

const BaseAction = require('./base');

class VideoListAction extends BaseAction {
  constructor() {
    super();
    this.name = 'videoList';
  }

  async execute(context = {}) {
    const limit = context.limit || 10;
    this.log('info', `采集视频列表，限制 ${limit} 条`);

    const script = `
      () => {
        const videos = [];
        const seenTitles = new Set();

        // 尝试多个选择器
        const selectors = [
          '[class*="video-item"]',
          '[class*="videoList"] [class*="item"]',
          '[class*="feed"] [class*="item"]',
          '[class*="content"] [class*="card"]'
        ];

        let containers = [];
        for (const sel of selectors) {
          containers = document.querySelectorAll(sel);
          if (containers.length > 0) break;
        }

        if (containers.length === 0) {
          return { count: 0, videos: [], method: 'selector-failed' };
        }

        containers.forEach((container, idx) => {
          if (idx >= ${limit}) return;

          const text = container.innerText || '';
          const lines = text.split(/\\n/).filter(l => l.trim());

          let title = '';
          const stats = { play: '-', like: '-', comment: '-', share: '-' };

          for (const line of lines) {
            if (!title && line.length > 5 && line.length < 80 && !/^[\\d,]+$/.test(line)) {
              title = line;
            }

            const playMatch = line.match(/播放[^\\d]*([\\d,]+)/);
            if (playMatch) stats.play = playMatch[1];

            const likeMatch = line.match(/点赞[^\\d]*([\\d,]+)/);
            if (likeMatch) stats.like = likeMatch[1];

            const commentMatch = line.match(/评论[^\\d]*([\\d,]+)/);
            if (commentMatch) stats.comment = commentMatch[1];

            const shareMatch = line.match(/分享[^\\d]*([\\d,]+)/);
            if (shareMatch) stats.share = shareMatch[1];
          }

          if (title && !seenTitles.has(title)) {
            seenTitles.add(title);
            videos.push({ title, ...stats });
          }
        });

        return {
          count: videos.length,
          videos,
          method: 'selector'
        };
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取视频列表');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'VIDEO_LIST_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = VideoListAction;
