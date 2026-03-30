/**
 * 搜索结果采集
 */

const BaseAction = require('./base');

class SearchAction extends BaseAction {
  constructor() {
    super();
    this.name = 'search';
  }

  async execute(context = {}) {
    const limit = context.limit || 10;
    const keyword = context.keyword || '';
    this.log('info', `采集搜索结果，关键字：${keyword}`);

    const script = `
      () => {
        const results = [];
        const seenTitles = new Set();

        // 搜索结果选择器
        const selectors = [
          '[class*="search-result"] [class*="item"]',
          '[class*="feeds"] [class*="note"]',
          '[class*="content"] [class*="card"]'
        ];

        let containers = [];
        for (const sel of selectors) {
          containers = document.querySelectorAll(sel);
          if (containers.length > 0) break;
        }

        if (containers.length === 0) {
          return { count: 0, results: [], method: 'selector-failed' };
        }

        containers.forEach((container, idx) => {
          if (idx >= ${limit}) return;

          const text = container.innerText || '';
          const lines = text.split(/\\n/).filter(l => l.trim());

          let title = '';
          let author = '';
          let likes = '-';
          let collects = '-';
          let comments = '-';

          for (const line of lines) {
            if (!title && line.length > 5 && line.length < 80 &&
                !/赞|藏|评论|粉丝|关注|用户/.test(line)) {
              title = line;
            }

            // 小红书特点：数字在标签前面
            const likeMatch = line.match(/(\\d+)\\s*[赞👍]/);
            if (likeMatch) likes = likeMatch[1];

            const collectMatch = line.match(/(\\d+)\\s*藏/);
            if (collectMatch) collects = collectMatch[1];

            const commentMatch = line.match(/(\\d+)\\s*评论/);
            if (commentMatch) comments = commentMatch[1];
          }

          const authorEl = container.querySelector('[class*="user"], [class*="author"]');
          if (authorEl) author = authorEl.textContent.trim();

          if (title && !seenTitles.has(title)) {
            seenTitles.add(title);
            results.push({ title, author, likes, collects, comments });
          }
        });

        return {
          count: results.length,
          results,
          method: 'selector'
        };
      }
    `;

    try {
      const result = await this.evaluate(script);

      if (!result) {
        return this.error('无法获取搜索结果');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'SEARCH_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = SearchAction;
