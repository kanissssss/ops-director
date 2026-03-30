/**
 * 输出模板
 */

const Templates = {

  /**
   * 竞品账号概览模板
   */
  competitorOverview(data) {
    if (!data) return '无法获取账号数据';

    const lines = [];
    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push('       竞品账号概览');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push(`  昵称：${data.nickname || '未知'}`);
    lines.push(`  小红书号：${data.xhsId || '未知'}`);
    lines.push(`  粉丝：${this._formatNumber(data.fans)}`);
    lines.push(`  获赞与收藏：${this._formatNumber(data.likes)}`);
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');

    return lines.join('\n');
  },

  /**
   * 搜索结果模板
   */
  searchResults(items, options = {}) {
    const limit = options.limit || 10;
    const keyword = options.keyword || '';

    if (!items || items.length === 0) {
      return '暂无搜索结果';
    }

    const lines = [];
    lines.push('');
    lines.push(`【${keyword}】搜索结果 TOP${items.length}：`);

    items.slice(0, limit).forEach((item, idx) => {
      const title = item.title?.length > 30 ? item.title.slice(0, 27) + '...' : item.title;
      lines.push(`${idx + 1}. ${title}`);
      lines.push(`   ${item.author || ''} | 浏览- 赞${item.likes} 藏${item.collects}`);
    });

    lines.push('');
    return lines.join('\n');
  },

  /**
   * 笔记详情模板
   */
  noteDetail(data) {
    if (!data) return '无法获取笔记详情';

    const lines = [];
    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push('        笔记详情');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push(`  标题：${data.title || '未知'}`);
    lines.push(`  作者：${data.author || '未知'} @${data.authorId || ''}`);
    lines.push(`  点赞：${this._formatNumber(data.likes)}`);
    lines.push(`  收藏：${this._formatNumber(data.collects)}`);
    lines.push(`  评论：${this._formatNumber(data.comments)}`);
    if (data.tags && data.tags.length > 0) {
      lines.push(`  标签：${data.tags.slice(0, 5).join(' ')}`);
    }
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');

    return lines.join('\n');
  },

  /**
   * 数据报告模板
   */
  dataReport(data) {
    if (!data) return '无法获取数据';

    const lines = [];
    const info = data.basicInfo || {};
    const stats = data.stats || {};

    lines.push('');
    lines.push('╔═══════════════════════════════════════════════════════════════════╗');
    lines.push('║              小红书竞品分析报告                               ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  账号：${(info.nickname || '未知').padEnd(20)} 粉丝：${(this._formatNumber(info.fans) || '未知').padEnd(10)}         ║`);
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push('║                          数据概览                              ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  分析笔记：${String(stats.analyzedNotes || 0).padEnd(15)}                                      ║`);
    lines.push(`║  总点赞：${this._formatNumber(stats.totalLikes || 0).padEnd(25)}                      ║`);
    lines.push(`║  总收藏：${this._formatNumber(stats.totalCollects || 0).padEnd(25)}                      ║`);
    lines.push('╚═══════════════════════════════════════════════════════════════════╝');

    return lines.join('\n');
  },

  /**
   * 简化账号概览（单行）
   */
  briefAccount(data) {
    if (!data) return '[账号数据]';
    return `[${data.nickname || '未知'}] 粉丝${this._formatNumber(data.fans) || '-'} | 获赞${this._formatNumber(data.likes) || '-'}`;
  },

  /**
   * 工具方法
   */
  _formatNumber(num) {
    if (num === null || num === undefined) return '-';
    const str = String(num);
    if (str.includes('万')) return str;
    const n = parseInt(str.replace(/,/g, ''));
    if (isNaN(n)) return str;
    if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1) + '万';
    return n.toLocaleString();
  }
};

module.exports = Templates;
