/**
 * 输出模板
 * 
 * 格式化各种输出：账号概览、数据报告、视频列表等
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
    lines.push(`  抖音号：${data.douyinId || '未知'}`);
    lines.push(`  昵称：${data.nickname || '未知'}`);
    lines.push(`  MCN：${data.mcn || '无'}`);
    lines.push(`  粉丝：${this._formatNumber(data.fans)}`);
    lines.push(`  关注：${this._formatNumber(data.following)}`);
    lines.push(`  获赞：${this._formatNumber(data.likes)}`);
    lines.push('━━━━━━━━━━━━━━━━━━━━━━');

    return lines.join('\n');
  },

  /**
   * 视频列表模板
   */
  videoList(videos, options = {}) {
    const limit = options.limit || 10;
    const showHeader = options.showHeader !== false;

    if (!videos || videos.length === 0) {
      return '暂无视频数据';
    }

    const lines = [];

    if (showHeader) {
      lines.push('');
      lines.push('┌─────────────────────────────────────────────────────────────────────────────┐');
      lines.push('│                           视频列表                                      │');
      lines.push('├────┬──────────────────────────────────────┬───────┬────┬────┬────┐');
      lines.push('│ #  │ 标题                                  │ 播放  │点赞│评论│分享│');
      lines.push('├────┼──────────────────────────────────────┼───────┼────┼────┼────┤');
    }

    videos.slice(0, limit).forEach((video, idx) => {
      const title = video.title?.length > 30 ? video.title.slice(0, 27) + '...' : video.title;
      const play = video.play || '-';
      const like = video.like || '-';
      const comment = video.comment || '-';
      const share = video.share || '-';

      lines.push(`│${String(idx + 1).padStart(3)} │ ${title.padEnd(36)} │${String(play).padStart(5)} │${String(like).padStart(4)} │${String(comment).padStart(4)} │${String(share).padStart(4)} │`);
    });

    if (showHeader) {
      lines.push('└────┴──────────────────────────────────────┴───────┴────┴────┴────┘');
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
    lines.push('║                    抖音运营分析报告                              ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  账号：${(info.nickname || '未知').padEnd(20)} 粉丝：${(this._formatNumber(info.fans) || '未知').padEnd(10)}         ║`);
    lines.push(`║  抖音号：${(info.douyinId || '未知').padEnd(20)} MCN：${(info.mcn || '无').padEnd(10)}         ║`);
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push('║                          数据概览                               ║');
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push(`║  分析视频数：${String(stats.analyzedVideos || 0).padEnd(10)}                                      ║`);
    lines.push(`║  总播放量：${this._formatNumber(stats.totalPlay || 0).padEnd(20)}                      ║`);
    lines.push(`║  总点赞：${this._formatNumber(stats.totalLike || 0).padEnd(25)}                      ║`);
    lines.push(`║  总评论：${this._formatNumber(stats.totalComment || 0).padEnd(25)}                      ║`);
    lines.push('╠═══════════════════════════════════════════════════════════════════╣');
    lines.push('║                        平均数据                                 ║');
    lines.push(`║  平均播放：${this._formatNumber(stats.avgPlay || 0).padEnd(25)}                      ║`);
    lines.push(`║  平均点赞：${this._formatNumber(stats.avgLike || 0).padEnd(25)}                      ║`);
    lines.push('╚═══════════════════════════════════════════════════════════════════╝');

    return lines.join('\n');
  },

  /**
   * TOP 视频模板
   */
  topVideos(topVideos, type = 'play') {
    if (!topVideos || topVideos.length === 0) {
      return '暂无 TOP 视频数据';
    }

    const lines = [];
    lines.push('');
    lines.push(`                    🔥 TOP ${topVideos.length} 视频（${type === 'play' ? '播放' : '互动'}排行）`);
    lines.push('');

    topVideos.forEach((video, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}.`;
      const title = video.title?.length > 40 ? video.title.slice(0, 37) + '...' : video.title;

      lines.push(`  ${medal} ${title}`);
      lines.push(`     播放 ${video.play || '-'} | 赞 ${video.like || '-'} | 评论 ${video.comment || '-'}`);
      lines.push('');
    });

    return lines.join('\n');
  },

  /**
   * 简化账号概览（单行）
   */
  briefAccount(data) {
    if (!data) return '[账号数据]';
    return `[${data.nickname || data.douyinId || '未知'}] 粉丝${this._formatNumber(data.fans) || '-'} | 获赞${this._formatNumber(data.likes) || '-'}`;
  },

  /**
   * 工具方法
   */
  _formatNumber(num) {
    if (num === null || num === undefined) return '-';
    const str = String(num);
    if (str.includes('万')) {
      return str;
    }
    const n = parseInt(str.replace(/,/g, ''));
    if (isNaN(n)) return str;
    if (n >= 100000000) return (n / 100000000).toFixed(1) + '亿';
    if (n >= 10000) return (n / 10000).toFixed(1) + '万';
    return n.toLocaleString();
  }
};

module.exports = Templates;
