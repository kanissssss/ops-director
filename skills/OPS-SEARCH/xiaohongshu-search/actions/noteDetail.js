/**
 * 笔记详情采集
 */

const BaseAction = require('./base');

class NoteDetailAction extends BaseAction {
  constructor() {
    super();
    this.name = 'noteDetail';
  }

  async execute(context = {}) {
    this.log('info', '采集笔记详情');

    const script = `
      () => {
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
        const urlMatch = window.location.href.match(/discovery\\/item\\/([^/?]+)/);
        if (urlMatch) data.noteId = urlMatch[1];

        // 标题
        const titleEl = document.querySelector('h1, [class*="title"]');
        if (titleEl) data.title = titleEl.textContent.trim();

        // 作者
        const authorEl = document.querySelector('[class*="author"], [class*="user"] a');
        if (authorEl) {
          data.author = authorEl.textContent.trim();
          const authorMatch = authorEl.href?.match(/user\\/profile\\/([^/?]+)/);
          if (authorMatch) data.authorId = authorMatch[1];
        }

        // 数字在标签前面
        const text = document.body.innerText;
        const nums = text.match(/(\\d+)\\s*(?:赞|藏|评论|分享)/g);
        if (nums) {
          nums.forEach(m => {
            const numMatch = m.match(/(\\d+)/);
            const num = numMatch ? numMatch[1] : null;
            if (m.includes('赞')) data.likes = num;
            if (m.includes('藏')) data.collects = num;
            if (m.includes('评论')) data.comments = num;
            if (m.includes('分享')) data.share = num;
          });
        }

        // 发布时间
        const timeMatch = text.match(/(\\d{4}[-/]\\d{1,2}[-/]\\d{1,2})/);
        if (timeMatch) data.time = timeMatch[1];

        // 标签
        const tagEls = document.querySelectorAll('[class*="tag"], a[href*="topic"]');
        data.tags = Array.from(tagEls)
          .map(el => el.textContent.trim())
          .filter(t => t.startsWith('#') || t.length < 20)
          .slice(0, 10);

        return data;
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取笔记详情');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'NOTE_DETAIL_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = NoteDetailAction;
