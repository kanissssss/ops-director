# 抖音运营 - 数据提取脚本参考

## 创作者后台入口
- 网址：https://creator.douyin.com
- 需登录后访问

## 账号基础数据提取

```javascript
// 抖音创作者后台 - 账号数据
() => {
  const text = document.body.innerText;

  // 提取抖音号（格式：抖音号：dylgrvr9whoy）
  const douyinIdMatch = text.match(/抖音号[：:]\s*(\w+)/);
  const douyinId = douyinIdMatch ? douyinIdMatch[1] : null;

  // 提取MCN机构（格式：所属MCN：xxx）
  const mcnMatch = text.match(/所属MCN[：:]\s*([^\s\n]+)/);
  const mcn = mcnMatch ? mcnMatch[1] : null;

  // 提取关注/粉丝/获赞（三个数字连续排列）
  // 顺序固定：关注数 粉丝数 获赞数
  const nums = text.match(/[\d,]+/g);
  let follows = null, fans = null, likes = null;

  if (nums && nums.length >= 3) {
    // 通常关注数较小，获赞数最大，可以此判断顺序
    const sortedNums = nums.slice(0, 10).map(n => parseInt(n.replace(/,/g, '')));
    follows = sortedNums.find(n => n > 0 && n < 10000) || nums[0];
    fans = sortedNums.find(n => n >= 100 && n < 10000000) || nums[1];
    likes = sortedNums.filter(n => n >= 10000).sort((a, b) => b - a)[0] || nums[2];
  }

  return JSON.stringify({
    douyinId,
    mcn,
    follows,
    fans,
    likes
  });
}
```

## 视频列表数据提取

```javascript
// 抖音创作者后台 - 视频列表
() => {
  const text = document.body.innerText;

  // 提取视频项（需在视频管理页面使用）
  // 视频数据通常包含：标题、播放、点赞、评论、分享
  const videoBlocks = text.split(/\n/).filter(line =>
    line.includes('播放') || line.includes('点赞') || line.includes('评论')
  );

  const videos = videoBlocks.slice(0, 10).map(block => {
    const lines = block.split('\n');
    return {
      title: lines[0] || '',
      stats: lines.slice(1, 4).join(' | ')
    };
  });

  return JSON.stringify({ videos });
}
```

## 数据中心数据提取

```javascript
// 抖音数据中心 - 需用 [role="tabpanel"] 隔离"播放量"标签
() => {
  // 首先隔离数据中心面板
  const panel = document.querySelector('[role="tabpanel"]');
  if (!panel) return JSON.stringify({ error: 'no panel found' });

  const text = panel.innerText;

  // 在隔离区域内提取播放数据
  const playMatch = text.match(/播放[^\d]*([\d,]+)/);
  const interactMatch = text.match(/(?:点赞|评论|分享)[^\d]*([\d,]+)/g);

  return JSON.stringify({
    plays: playMatch ? playMatch[1] : null,
    interactions: interactMatch
  });
}
```

## 注意事项

1. **播放量标签重复**：页面中"播放量"出现3次，必须用 `[role="tabpanel"]` 隔离数据中心数据
2. **MCN和抖音号**：是合并文本，需用字符串解析
3. **三个数字连续排列**：关注/粉丝/获赞无独立标签，需根据数值大小判断
4. **登录检测**：创作者后台需登录，检测到登录页需扫码
