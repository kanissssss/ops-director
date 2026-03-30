---
name: bili-search
description: B站搜索与竞品分析 Skill，搜索用户/关键词，获取竞品账号数据、视频列表、视频详情。用于竞品分析、热点追踪、内容调研。
---

# B站搜索与竞品分析框架

## 核心功能

| 功能 | 说明 | 优先级 |
|------|------|--------|
| 关键词搜索 | 搜索关键词获取视频列表 | P0 |
| 竞品主页 | 获取竞品账号数据 | P0 |
| 视频详情 | 获取单个视频详细数据 | P1 |

## 数据来源

```
B站搜索：https://search.bilibili.com?keyword={关键词}
B站视频页：https://www.bilibili.com/video/{bv_id}
B站用户页：https://space.bilibili.com/{mid}
```

## 执行流程

### Step 1: 关键词搜索（无需登录）

```
地址：https://search.bilibili.com?keyword={关键词}

采集：视频标题、播放量、UP主、发布时间
```

**采集脚本（高效版）**：
```javascript
// B站搜索结果 - 正则匹配（优化版）
() => {
  const text = document.body.innerText;

  // 提取播放量
  const plays = text.match(/[\d,.]+万/g)?.slice(0, 10) || [];

  // 提取标题（过滤日期格式）
  const titleMatch = text.match(/.{5,60}/g) || [];
  const titles = titleMatch
    .filter(t => 
      t.length > 8 && 
      t.length < 60 && 
      !/^[\d,.:：\s]+$/.test(t) &&
      !/^\d{4}[-/年]/.test(t) &&  // 过滤日期
      !/^\d{1,2}月\d{1,2}/.test(t)  // 过滤月日
    )
    .slice(0, 10);

  // 提取UP主（过滤导航栏噪音）
  const upMatch = text.match(/(?:UP主|[\u4e00-\u9fa5]{2,8})\s*[:：]?\s*[\u4e00-\u9fa5]{2,10}/g) || [];
  const validUps = ['首页', '番剧', '直播', '游戏', '会员', '漫画', '搜索', '综合', '排序', '筛选', '最多', '最新', '收藏', '发布'];
  const ups = upMatch
    .map(u => u.replace(/UP主|[:：]\s*/, '').trim())
    .filter(u => u.length >= 2 && !validUps.some(v => u.includes(v)))
    .slice(0, 10);
  
  return JSON.stringify({
    plays,
    titles,
    ups,
    count: Math.min(plays.length, titles.length)
  });
}
```

### Step 2: 竞品主页（需登录）

```
地址：https://space.bilibili.com/{mid}

采集：粉丝数、播放数、获赞数、作品数
```

**采集脚本**：
```javascript
// B站用户主页 - 正则精准版
() => {
  const text = document.body.innerText;
  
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
  
  // 昵称
  const nameEl = document.querySelector('.name, .username, [class*="nick"]');
  if (nameEl) data.name = nameEl.textContent?.trim();
  
  return JSON.stringify(data);
}
```

### Step 3: 视频详情

```
地址：https://www.bilibili.com/video/{bv_id}

采集：标题、播放量、点赞/投币/收藏、弹幕数
```

**采集脚本**：
```javascript
// B站视频详情 - 正则版
() => {
  const text = document.body.innerText;
  
  const data = {};
  const patterns = [
    [/播放.*?([\d,.]+[万w]?)/, 'plays'],
    [/点赞.*?([\d,.]+[万w]?)/, 'likes'],
    [/投币.*?([\d,.]+[万w]?)/, 'coins'],
    [/收藏.*?([\d,.]+[万w]?)/, 'favorites'],
    [/分享.*?([\d,.]+[万w]?)/, 'shares'],
    [/弹幕.*?([\d,.]+[万w]?)/, 'danmu']
  ];
  
  patterns.forEach(([pat, key]) => {
    const m = text.match(pat);
    if (m) data[key] = m[1];
  });
  
  // 标题
  const titleEl = document.querySelector('h1, .title, [class*="title"]');
  if (titleEl) data.title = titleEl.textContent?.trim().slice(0, 50);
  
  return JSON.stringify(data);
}
```

---

## 输出示例

```json
{
  "searchResults": {
    "keyword": "NAS",
    "videos": [
      { "title": "NAS从入门到精通全集", "plays": "52.3万", "up": "科技测评员" }
    ]
  },
  "competitor": {
    "name": "科技测评员",
    "fans": "80万",
    "plays": "5000万",
    "likes": "200万"
  },
  "videoDetail": {
    "title": "NAS从入门到精通",
    "plays": "52.3万",
    "likes": "2.3万",
    "coins": "1.5万"
  },
  "status": "completed"
}
```

## 注意事项

- 搜索无需登录，竞品主页需要登录
- 优先使用正则匹配，效率最高
- 限制采集前10条数据
- B站使用BV号标识视频
