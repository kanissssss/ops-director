/**
 * 输出模板
 * 
 * 格式化各种输出：账号概览、数据报告、笔记列表等
 */

const Templates = {

  /**
   * 账号概览模板
   */
  accountOverview(data) {
    if (!data) return '无法获取账号数据';

    const lines = [];
    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push('       账号概览');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');
    lines.push(`  昵称：${data.nickname || '未知'}`);
    lines.push(`  小红书号：${data.xhsId || '未知'}`);
    lines.push(`  粉丝：${data.fans || '未知'}`);
    lines.push(`  获赞与收藏：${data.likes || '未知'}`);
    lines.push(`  笔记数：${data.notes || '未知'}`);
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');

    return lines.join('\n');
  },

  /**
   * 笔记列表模板
   */
  noteList(notes, options = {}) {
    const limit = options.limit || 10;
    const showHeader = options.showHeader !== false;

    if (!notes || notes.length === 0) {
      return '暂无笔记数据';
    }

    const lines = [];
    
    if (showHeader) {
      lines.push('');
      lines.push('┌─────────────────────────────────────────────────────────────────────────────┐');
      lines.push('│                           笔记列表                                      │');
      lines.push('├────┬──────────────────────────────────────┬───────┬────┬────┬────┬────┤');
      lines.push('│ #  │ 标题                                  │ 时间  │浏览│ 赞 │ 藏 │评论│');
      lines.push('├────┼──────────────────────────────────────┼───────┼────┼────┼────┼────┤');
    }

    notes.slice(0, limit).forEach((note, idx) => {
      const title = note.title?.length > 30 ? note.title.slice(0, 27) + '...' : note.title;
      const time = this._formatTime(note.time);
      const views = note.views || '-';
      const likes = note.likes || '-';
      const collects = note.collects || '-';
      const comments = note.comments || '-';

      lines.push(`│${String(idx + 1).padStart(3)} │ ${title.padEnd(36)} │${time.padStart(5)} │${String(views).padStart(4)} │${String(likes).padStart(3)} │${String(collects).padStart(3)} │${String(comments).padStart(3)} │`);
    });

    if (showHeader) {
      lines.push('└────┴──────────────────────────────────────┴───────┴────┴────┴────┴────┘');
    }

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
    lines.push('║                    小红书运营分析报告                              ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  账号：${(info.nickname || '未知').padEnd(20)} 粉丝：${(info.fans || '未知').padEnd(10)}         ║`);
    lines.push(`║  笔记：${(info.notes || '未知').padEnd(20)} 获赞：${(info.likes || '未知').padEnd(10)}         ║`);
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push('║                          数据概览                                 ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  分析笔记数：${String(stats.analyzedNotes || 0).padEnd(10)}                                      ║`);
    lines.push(`║  总浏览量：${this._formatNumber(stats.totalViews || 0).padEnd(20)}                      ║`);
    lines.push(`║  总点赞：${this._formatNumber(stats.totalLikes || 0).padEnd(25)}                      ║`);
    lines.push(`║  总收藏：${this._formatNumber(stats.totalCollects || 0).padEnd(25)}                      ║`);
    lines.push(`║  总评论：${this._formatNumber(stats.totalComments || 0).padEnd(25)}                      ║`);
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push('║                        平均数据                                   ║');
    lines.push(`║  平均浏览：${this._formatNumber(stats.avgViews || 0).padEnd(25)}                      ║`);
    lines.push(`║  平均点赞：${this._formatNumber(stats.avgLikes || 0).padEnd(25)}                      ║`);
    lines.push('╚═══════════════════════════════════════════════════════════════════╝');

    return lines.join('\n');
  },

  /**
   * TOP 笔记模板
   */
  topNotes(topNotes, type = 'views') {
    if (!topNotes || topNotes.length === 0) {
      return '暂无 TOP 笔记数据';
    }

    const lines = [];
    lines.push('');
    lines.push(`                    🔥 TOP ${topNotes.length} 笔记（${type === 'views' ? '浏览' : '互动'}排行）`);
    lines.push('');

    topNotes.forEach((note, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
      const title = note.title?.length > 40 ? note.title.slice(0, 37) + '...' : note.title;

      lines.push(`  ${medal} ${title}`);
      lines.push(`     浏览 ${note.views || '-'} | 赞 ${note.likes || '-'} | 藏 ${note.collects || '-'} | 评论 ${note.comments || '-'}`);
      lines.push('');
    });

    return lines.join('\n');
  },

  /**
   * 粉丝画像模板
   */
  fanProfile(data) {
    if (!data) return '暂无粉丝数据';

    const lines = [];
    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    lines.push('         粉丝画像');
    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    // 性别分布
    const gender = data.gender || {};
    if (gender.female || gender.male) {
      lines.push('');
      lines.push('  性别分布：');
      if (gender.female) lines.push(`    女：${gender.female}`);
      if (gender.male) lines.push(`    男：${gender.male}`);
    }

    // 年龄分布
    const age = data.age || {};
    if (Object.keys(age).length > 0) {
      lines.push('');
      lines.push('  年龄分布：');
      Object.entries(age).forEach(([key, value]) => {
        lines.push(`    ${key}：${value}`);
      });
    }

    // 地区分布
    const regions = data.regions || [];
    if (regions.length > 0) {
      lines.push('');
      lines.push('  地区分布 TOP5：');
      regions.slice(0, 5).forEach(r => {
        lines.push(`    ${r.name}：${r.percent}`);
      });
    }

    // 活跃时间
    const activeTime = data.activeTime || {};
    if (Object.keys(activeTime).length > 0) {
      lines.push('');
      lines.push('  活跃时间：');
      Object.entries(activeTime).forEach(([key, value]) => {
        lines.push(`    ${key}：${value}`);
      });
    }

    lines.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━');

    return lines.join('\n');
  },

  /**
   * 简化账号概览（单行）
   */
  briefAccount(data) {
    if (!data) return '[账号数据]';
    return `[${data.nickname || '未知'}] 粉丝${data.fans || '-'} | 笔记${data.notes || '-'} | 获赞${data.likes || '-'}`;
  },

  /**
   * 工具方法
   */
  _formatTime(timeStr) {
    if (!timeStr) return '-';
    // 简化时间显示
    if (timeStr.includes('今天')) return '今天';
    if (timeStr.includes('昨天')) return '昨天';
    if (timeStr.includes('分钟前')) return '刚刚';
    if (timeStr.includes('小时前')) return timeStr;
    // 截断日期
    const match = timeStr.match(/(\d{1,2}月\d{1,2}日)/);
    return match ? match[1] : timeStr.slice(0, 6);
  },

  _formatNumber(num) {
    if (num === null || num === undefined) return '-';
    const n = parseInt(num);
    if (isNaN(n)) return String(num);
    if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1) + '万';
    return n.toLocaleString();
  }
};

module.exports = Templates;
