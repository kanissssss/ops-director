/**
 * 评论采集与分析
 * 
 * 采集笔记下的评论，进行情感分析和关键词提取
 */

const BaseAction = require('./base');

class CommentAnalysisAction extends BaseAction {
  constructor() {
    super();
    this.name = 'commentAnalysis';
  }

  async execute(context = {}) {
    const limit = context.limit || 50;
    const noteUrl = context.url;
    
    this.log('info', `采集评论，限制 ${limit} 条`);

    const extractScript = `
      () => {
        const comments = [];
        
        // 查找评论列表容器
        const commentItems = document.querySelectorAll('[class*="comment-item"], [class*="comment"], li[class*="user"]');
        
        if (commentItems.length > 0) {
          commentItems.forEach((item, idx) => {
            if (idx >= ${limit}) return;
            
            const userEl = item.querySelector('[class*="username"], [class*="user-name"], a[class*="user"]');
            const contentEl = item.querySelector('[class*="content"], [class*="text"]');
            const timeEl = item.querySelector('[class*="time"], [class*="date"]');
            const likeEl = item.querySelector('[class*="like-count"], [class*="like"]');
            
            const user = userEl?.textContent?.trim() || '匿名用户';
            const content = contentEl?.textContent?.trim() || '';
            const time = timeEl?.textContent?.trim() || '';
            const likes = likeEl?.textContent?.trim() || '0';
            
            if (content) {
              comments.push({ user, content, time, likes });
            }
          });
        }

        // 降级：叶子节点提取
        if (comments.length === 0) {
          const leaves = [];
          document.querySelectorAll('*').forEach(el => {
            if (el.children.length === 0 && el.textContent) {
              const t = el.textContent.trim();
              if (t && t.length > 0 && t.length < 200) {
                leaves.push(t);
              }
            }
          });
          
          // 查找包含用户名格式的行（如 @username）
          const userPattern = /^@?[\w\u4e00-\u9fa5]{2,10}$/;
          const seenComments = new Set();
          
          for (let i = 0; i < leaves.length && comments.length < ${limit}; i++) {
            const t = leaves[i];
            // 跳过太短的内容
            if (t.length < 5) continue;
            // 跳过包含特殊字符的内容
            if (/粉丝|点赞|收藏|评论|浏览|发布/.test(t)) continue;
            
            const next = leaves[i + 1];
            // 如果下一行是时间或点赞，则这行是评论内容
            if (next && (/\d+分钟|\d+小时|\d+天/.test(next) || /^\d+$/.test(next))) {
              if (!seenComments.has(t)) {
                comments.push({
                  user: '用户',
                  content: t,
                  time: next,
                  likes: '0'
                });
                seenComments.add(t);
              }
            }
          }
        }

        return {
          status: comments.length > 0 ? 'success' : 'partial',
          count: comments.length,
          results: comments
        };
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result) {
        return this.error('无法获取评论', 'COMMENT_FAILED');
      }

      // 分析评论
      const analysis = this._analyzeComments(result.results);
      
      return this.success({
        comments: result.results,
        analysis
      }, { method: result.status === 'success' ? 'dom' : 'leaves' });
    } catch (error) {
      return this.error(error.message, 'COMMENT_EXEC_FAILED');
    }
  }

  /**
   * 分析评论
   */
  _analyzeComments(comments) {
    const keywords = {};
    const questions = [];
    const suggestions = [];
    
    const stopWords = ['这个', '那个', '真的', '好像', '应该', '但是', '所以', '因为', '所以'];
    
    comments.forEach(c => {
      const content = c.content;
      
      // 提取关键词（2-4个字）
      const words = content.match(/[\u4e00-\u9fa5]{2,4}/g) || [];
      words.forEach(w => {
        if (!stopWords.includes(w)) {
          keywords[w] = (keywords[w] || 0) + 1;
        }
      });
      
      // 提取问题
      if (content.includes('？') || content.includes('?')) {
        questions.push(content);
      }
      
      // 提取建议/反馈
      if (content.includes('建议') || content.includes('希望') || content.includes('能不能')) {
        suggestions.push(content);
      }
    });

    // 排序关键词
    const topKeywords = Object.entries(keywords)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20)
      .map(([word, count]) => ({ word, count }));

    return {
      total: comments.length,
      topKeywords,
      questions: questions.slice(0, 10),
      suggestions: suggestions.slice(0, 10)
    };
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = CommentAnalysisAction;
