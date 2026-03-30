/**
 * 笔记详情采集
 * 
 * 从笔记列表进入单条笔记详情
 */

const BaseAction = require('./base');

class NoteDetailAction extends BaseAction {
  constructor() {
    super();
    this.name = 'noteDetail';
  }

  async execute(context = {}) {
    const noteId = context.noteId || context.url;
    const url = context.url || `https://creator.xiaohongshu.com/new/note/${noteId}`;
    
    this.log('info', `采集笔记详情: ${noteId || url}`);

    const extractScript = `
      () => {
        const data = {
          title: '',
          publishTime: '',
          views: null,
          likes: null,
          collects: null,
          comments: null,
          shares: null,
          ctr: null,        // 点击率
          duration: null,    // 视频时长
          fansIncrease: null // 涨粉
        };

        // 标题
        const titleEl = document.querySelector('h1, [class*="title"], [class*="note-title"]');
        data.title = titleEl?.textContent?.trim() || '';

        const leaves = [];
        document.querySelectorAll('*').forEach(el => {
          if (el.children.length === 0 && el.textContent) {
            const t = el.textContent.trim();
            if (t && t.length > 0 && t.length < 50) {
              leaves.push(t);
            }
          }
        });

        // 数字在前模式
        const findAfter = (keyword) => {
          for (let i = 0; i < leaves.length; i++) {
            if (keyword.test(leaves[i])) {
              const next = leaves[i + 1];
              if (next && /^\\d+(\\.\\d+)?[万]?$/.test(next.trim())) {
                return next.trim();
              }
            }
          }
          return null;
        };

        data.views = findAfter(/浏览/);
        data.likes = findAfter(/点赞/);
        data.collects = findAfter(/收藏/);
        data.comments = findAfter(/评论/);
        data.shares = findAfter(/分享/);
        data.fansIncrease = findAfter(/涨粉/);
        data.ctr = findAfter(/点击率/);
        
        // 时长（秒）
        const durationMatch = document.body.textContent.match(/时长[：:]?\s*(\d+)/);
        if (durationMatch) {
          data.duration = durationMatch[1];
        }

        // 发布时间
        const timeMatch = document.body.textContent.match(/发布于\s*([年月日\d\s:]+)/);
        if (timeMatch) {
          data.publishTime = timeMatch[1].trim();
        }

        return data;
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result || !result.title) {
        return this.error('无法获取笔记详情', 'NOTE_DETAIL_FAILED');
      }

      // 计算互动率
      if (result.views) {
        const v = parseFloat(String(result.views).replace('万', '')) * (String(result.views).includes('万') ? 10000 : 1);
        const total = (parseInt(result.likes) || 0) + (parseInt(result.comments) || 0) + (parseInt(result.collects) || 0);
        result.interactionRate = v > 0 ? ((total / v) * 100).toFixed(2) + '%' : '0%';
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'NOTE_DETAIL_EXEC_FAILED');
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
