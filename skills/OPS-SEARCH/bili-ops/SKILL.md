---
name: bili-ops
description: B站运营数据采集 Skill，自动采集B站账号数据、视频分析、粉丝数据。
---

# B站运营框架

## 入口
- 创作者中心: https://member.bilibili.com

## 核心数据提取
```javascript
// B站创作者后台 - 核心数据
() => {
  const text = document.body.innerText;

  // 提取B站关键数据
  const data = {};

  // 粉丝数
  const fansMatch = text.match(/粉丝[^\d]*([\d,.]+[万w]?)/);
  if (fansMatch) data.fans = fansMatch[1];

  // 播放数
  const playsMatch = text.match(/播放[^\d]*([\d,.]+[万w]?)/);
  if (playsMatch) data.plays = playsMatch[1];

  // 获赞数
  const likesMatch = text.match(/获赞[^\d]*([\d,.]+[万w]?)/);
  if (likesMatch) data.likes = likesMatch[1];

  // 点赞数（独立）
  const thumbsMatch = text.match(/点赞[^\d]*([\d,.]+[万w]?)/);
  if (thumbsMatch) data.thumbs = thumbsMatch[1];

  // 硬币数
  const coinsMatch = text.match(/投币[^\d]*([\d,.]+[万w]?)/);
  if (coinsMatch) data.coins = coinsMatch[1];

  // 收藏数
  const favsMatch = text.match(/收藏[^\d]*([\d,.]+[万w]?)/);
  if (favsMatch) data.favs = favsMatch[1];

  return JSON.stringify({
    account: data,
    status: 'completed'
  });
}
```

## 采集限制
- 视频列表: 最多10条
- 评论: 最多10条

## 登录状态
- 需要登录创作者中心

| 功能模块 | 数据内容 | 优先级 |
|---------|---------|--------|
| 账号基础 | 粉丝数、播放数、获赞数 | P0 |
| 稿件数据 | 播放/点赞/投币/收藏 | P0 |
| 粉丝画像 | 性别、地域、年龄 | P1 |

## 数据来源

```
B站创作者中心：https://member.bilibili.com
B站用户主页：https://space.bilibili.com/{mid}
```

## 执行流程

### Step 1: 账号基础数据（创作者后台）

```
地址：https://member.bilibili.com

采集：粉丝数、播放数、获赞数、分享、收藏、投币
```

**采集脚本（精准版）**：
```javascript
// B站创作者后台 - 直接查询数值区域
() => {
  // 方法1: 直接查询数字元素（最快）
  const nums = Array.from(document.querySelectorAll('.data-value, .number, [class*="num"]'))
    .map(el => el.textContent?.trim())
    .filter(t => t && /^[\d,.]+[万w]?$/.test(t));

  // 方法2: 查询关键统计卡
  const cards = document.querySelectorAll('.stat-item, .data-card, .overview-card');
  const stats = {};
  cards.forEach(card => {
    const label = card.querySelector('.label, .title')?.textContent?.trim();
    const value = card.querySelector('.value, .num')?.textContent?.trim();
    if (label && value) stats[label] = value;
  });

  // 方法3: 从页面文本提取关键数据（兜底）
  const text = document.body.innerText;
  const patterns = {
    fans: /粉丝[:：]\s*([\d,.]+[万w]?)/,
    plays: /(?:播放|播放量)[:：]\s*([\d,.]+[万w]?)/,
    likes: /(?:获赞|点赞)[:：]\s*([\d,.]+[万w]?)/,
    shares: /(?:分享)[:：]\s*([\d,.]+[万w]?)/,
    favs: /(?:收藏)[:：]\s*([\d,.]+[万w]?)/,
    coins: /(?:投币)[:：]\s*([\d,.]+[万w]?)/
  };

  const result = {};
  Object.entries(patterns).forEach(([key, pat]) => {
    const m = text.match(pat);
    if (m) result[key] = m[1];
  });

  return JSON.stringify(result || { nums: nums.slice(0, 6) });
}
```

### Step 2: 稿件数据采集

```
地址：创作者中心-内容管理

采集：视频标题、播放量、点赞数、投币数、收藏数
```

**采集脚本（精简版）**：
```javascript
// B站稿件列表 - 表格模式
() => {
  // 直接查询表格行
  const rows = Array.from(document.querySelectorAll('tr, .video-item, .content-item'));
  const videos = [];

  rows.slice(1, 11).forEach(row => { // 取前10条
    const cells = row.querySelectorAll('td, .cell');
    if (cells.length >= 3) {
      videos.push({
        title: cells[0]?.textContent?.trim().slice(0, 50) || '',
        plays: cells[1]?.textContent?.trim() || '',
        likes: cells[2]?.textContent?.trim() || ''
      });
    }
  });

  return JSON.stringify(videos.length ? videos : { error: 'no_data' });
}
```

### Step 3: 用户主页数据

```
地址：https://space.bilibili.com/{mid}

采集：粉丝数、播放数、获赞数、作品数
```

**采集脚本**：
```javascript
// B站用户主页
() => {
  const text = document.body.innerText;

  // 正则精确提取
  const data = {};
  const patterns = [
    [/粉丝.*?([\d,.]+[万w]?)/, 'fans'],
    [/播放.*?([\d,.]+[万w]?)/, 'plays'],
    [/获赞.*?([\d,.]+[万w]?)/, 'likes'],
    [/作品.*?(\d+)/, 'videos']
  ];

  patterns.forEach(([pat, key]) => {
    const m = text.match(pat);
    if (m) data[key] = m[1];
  });

  // 兜底：查询统计元素
  if (Object.keys(data).length === 0) {
    const nums = Array.from(document.querySelectorAll('.num, .count'))
      .map(el => el.textContent?.trim())
      .filter(t => /^[\d,.]+[万w]?$/.test(t));
    data.nums = nums.slice(0, 4);
  }

  return JSON.stringify(data);
}
```

---

## 输出格式

```json
{
  "account": {
    "fans": "72",
    "plays": "17,547",
    "likes": "81,751",
    "shares": "13,490",
    "favs": "36,042",
    "coins": "11,209"
  },
  "videos": [
    { "title": "视频标题", "plays": "1000", "likes": "50" }
  ],
  "status": "completed"
}
```

## 注意事项

- 需要登录B站创作者中心
- 优先使用正则匹配，效率最高
- 限制采集前10条数据
- 数值单位：万/w 表示（如 77.8万）
