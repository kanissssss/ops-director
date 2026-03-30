# 微信视频号运营 - 数据提取脚本参考

## 创作者后台入口
- 网址：https://channels.weixin.qq.com
- 需登录后访问

## 账号基础数据提取

```javascript
// 视频号创作者后台 - 账号数据
// 注意：标签在数值前面，使用 findAfter 模式
() => {
  const data = {};

  // 先通过主文档获取账号信息
  const accountEl = document.querySelector('.finder-uniq-id');
  if (accountEl) {
    data.accountName = accountEl.textContent?.trim();
  }

  // 获取视频数、粉丝数等
  // 标签在数值前面，如 "粉丝 1.2万"
  const text = document.body.innerText;
  const patterns = [
    [/作品[^\d]*([\d,.]+[万]?)/, 'videos'],
    [/粉丝[^\d]*([\d,.]+[万]?)/, 'fans'],
    [/关注[^\d]*([\d,.]+[万]?)/, 'follows'],
    [/获赞[^\d]*([\d,.]+[万]?)/, 'likes']
  ];

  patterns.forEach(([pat, key]) => {
    const m = text.match(pat);
    if (m) data[key] = m[1];
  });

  return JSON.stringify(data);
}
```

## 视频列表数据提取

```javascript
// 视频号 - 视频列表
// 注意：视频列表在 Shadow DOM 中
() => {
  // 访问 Shadow DOM
  const wujieApp = document.querySelector('wujie-app');
  if (!wujieApp) return JSON.stringify({ error: 'wujie-app not found' });

  const shadowRoot = wujieApp.shadowRoot;
  if (!shadowRoot) return JSON.stringify({ error: 'shadowRoot not found' });

  // 在 Shadow DOM 中查找视频卡片
  const videoCards = shadowRoot.querySelectorAll('.data-item, .video-item');

  const videos = [];
  videoCards.forEach(card => {
    const text = card.textContent?.trim() || '';
    // 提取视频信息
    const titleMatch = text.match(/(.{5,50})/);
    const statsMatch = text.match(/播放(\d+)|点赞(\d+)|评论(\d+)/);

    if (titleMatch) {
      videos.push({
        title: titleMatch[1].slice(0, 30),
        stats: statsMatch ? statsMatch[0] : ''
      });
    }
  });

  return JSON.stringify({ videos: videos.slice(0, 10) });
}
```

## 昨日数据提取

```javascript
// 视频号 - 昨日数据
// 注意：使用 .data-item 容器定位昨日数据
() => {
  const data = {};

  // 定位昨日数据容器
  const dataItems = document.querySelectorAll('.data-item');

  dataItems.forEach(item => {
    const text = item.textContent || '';
    // 标签在数值前面
    if (text.includes('播放')) {
      const m = text.match(/([\d,.]+[万]?)/);
      if (m) data.plays = m[1];
    }
    if (text.includes('点赞')) {
      const m = text.match(/([\d,.]+[万]?)/);
      if (m) data.likes = m[1];
    }
    if (text.includes('评论')) {
      const m = text.match(/([\d,.]+[万]?)/);
      if (m) data.comments = m[1];
    }
  });

  return JSON.stringify(data);
}
```

## 评论采集

```javascript
// 视频号 - 评论列表
() => {
  // 评论在主文档中
  const comments = [];

  // 查找评论元素
  const commentEls = document.querySelectorAll('.comment-item, [class*="comment"]');

  commentEls.forEach(el => {
    const text = el.textContent?.trim();
    if (text && text.length > 5 && text.length < 200) {
      comments.push(text);
    }
  });

  return JSON.stringify({ comments: comments.slice(0, 10) });
}
```

## 注意事项

1. **Shadow DOM**：视频列表在 `wujie-app` 的 Shadow DOM 中，必须先访问 `shadowRoot`
2. **标签在数值前面**：如 "粉丝 1.2万"，需用正则提取
3. **昨日数据用 `.data-item` 容器**：不要用固定索引
4. **登录检测**：创作者后台需登录，检测到登录页需扫码
