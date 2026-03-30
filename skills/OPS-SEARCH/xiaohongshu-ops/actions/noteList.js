/**
 * 笔记列表采集
 * 
 * 页面：https://creator.xiaohongshu.com/new/note-manager
 */

const BaseAction = require('./base');

class NoteListAction extends BaseAction {
  constructor() {
    super();
    this.name = 'noteList';
    this.url = 'https://creator.xiaohongshu.com/new/note-manager';
  }

  async execute(context = {}) {
    const limit = context.limit || 10;
    this.log('info', `采集笔记列表，限制 ${limit} 条`);

    const extractScript = `
      () => {
        const notes = [];
        
        // 优先查找笔记列表容器
        const containers = document.querySelectorAll('[class*="note-item"], [class*="content-card"], [class*="list-item"]');
        
        if (containers.length > 0) {
          containers.forEach((item, idx) => {
            if (idx >= ${limit}) return;
            
            const titleEl = item.querySelector('h3, [class*="title"], [class*="note-title"], span');
            const title = titleEl?.textContent?.trim() || '';
            
            // 提取数据
            const stats = {};
            const text = item.textContent || '';
            
            const viewMatch = text.match(/浏览[：:]?\s*(\d+)/);
            const likeMatch = text.match(/赞[：:]?\s*(\d+)/);
            const collectMatch = text.match(/收藏[：:]?\s*(\d+)/);
            const commentMatch = text.match(/评论[：:]?\s*(\d+)/);
            const shareMatch = text.match(/分享[：:]?\s*(\d+)/);
            
            if (viewMatch) stats.views = viewMatch[1];
            if (likeMatch) stats.likes = likeMatch[1];
            if (collectMatch) stats.collects = collectMatch[1];
            if (commentMatch) stats.comments = commentMatch[1];
            if (shareMatch) stats.shares = shareMatch[1];

            // 时间
            const timeMatch = item.textContent.match(/发布于\s*([^(]+)/);
            const time = timeMatch ? timeMatch[1].trim() : '';

            if (title && title.length > 5) {
              notes.push({ title, time, ...stats });
            }
          });
        }

        // 降级：从叶子节点提取
        if (notes.length === 0) {
          const leaves = [];
          document.querySelectorAll('*').forEach(el => {
            if (el.children.length === 0 && el.textContent) {
              const t = el.textContent.trim();
              if (t && t.length > 5 && t.length < 200) {
                leaves.push(t);
              }
            }
          });

          const seenTitles = new Set();
          
          for (let i = 0; i < leaves.length && notes.length < ${limit}; i++) {
            const t = leaves[i];
            // 识别标题
            if (t.length > 10 && t.length < 80 &&
                !/粉丝|点赞|收藏|评论|浏览|发布|笔记/.test(t) &&
                !/^\\d+[万]?$/.test(t) &&
                !seenTitles.has(t)) {
              
              const stats = {};
              // 向前查找数据
              for (let j = i - 1; j >= Math.max(0, i - 5); j--) {
                const prev = leaves[j];
                if (/浏览/.test(prev)) stats.views = leaves[j + 1];
                else if (/赞/.test(prev)) stats.likes = leaves[j + 1];
                else if (/藏/.test(prev)) stats.collects = leaves[j + 1];
                else if (/评论/.test(prev)) stats.comments = leaves[j + 1];
                else if (/分享/.test(prev)) stats.shares = leaves[j + 1];
              }
              // 向后查找时间
              let time = '';
              for (let j = i; j < Math.min(i + 10, leaves.length); j++) {
                if (/发布于/.test(leaves[j])) {
                  time = leaves[j + 1] || '';
                  break;
                }
              }

              notes.push({ title: t, time, ...stats });
              seenTitles.add(t);
            }
          }
        }

        return {
          status: notes.length > 0 ? 'success' : 'partial',
          method: containers.length > 0 ? 'dom' : 'leaves',
          count: notes.length,
          results: notes,
          total: '未知' // 需从页面获取
        };
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result) {
        return this.error('无法获取笔记列表', 'NOTE_LIST_FAILED');
      }

      this.log('info', `获取到 ${result.count} 条笔记`);
      return this.success(result.results, { method: result.method, total: result.total });
    } catch (error) {
      return this.error(error.message, 'NOTE_LIST_EXEC_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = NoteListAction;
