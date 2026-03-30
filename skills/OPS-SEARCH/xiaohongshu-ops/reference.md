# 小红书运营 - 数据提取脚本参考

## 创作者后台入口（直链优先）
- 笔记/视频列表：`https://creator.xiaohongshu.com/new/note-manager`（今日新发、列表数据优先从此进）
- 首页概览：`https://creator.xiaohongshu.com/new/home`
- 需登录后访问

## 账号基础数据提取

```javascript
// 小红书创作者后台 - 账号数据
// 注意：数字在标签前面，使用 findAfter 模式
() => {
  const data = {};

  // 采集叶子节点
  const leaves = [];
  document.querySelectorAll('*').forEach(el => {
    if (el.children.length === 0) {
      const t = el.textContent?.trim();
      if (t && t.length > 0 && t.length < 50) {
        leaves.push(t);
      }
    }
  });

  // 提取粉丝数（数字在前）
  const fansIdx = leaves.findIndex(t => /粉丝/.test(t));
  data.fans = fansIdx >= 0 && fansIdx + 1 < leaves.length ? leaves[fansIdx + 1] : null;

  // 提取关注数
  const followIdx = leaves.findIndex(t => /关注/.test(t) && !/粉丝/.test(t));
  data.follows = followIdx >= 0 && followIdx + 1 < leaves.length ? leaves[followIdx + 1] : null;

  // 提取获赞与收藏
  const likesIdx = leaves.findIndex(t => /获赞与收藏/.test(t));
  data.likes = likesIdx >= 0 && likesIdx + 1 < leaves.length ? leaves[likesIdx + 1] : null;

  // 提取笔记数
  const notesIdx = leaves.findIndex(t => /笔记/.test(t));
  data.notes = notesIdx >= 0 && notesIdx + 1 < leaves.length ? leaves[notesIdx + 1] : null;

  // 提取小红书号
  const xhsIdIdx = leaves.findIndex(t => /小红书号/.test(t));
  data.xhsId = xhsIdIdx >= 0 && xhsIdIdx + 1 < leaves.length ? leaves[xhsIdIdx + 1] : null;

  return JSON.stringify(data);
}
```

## 笔记列表数据提取

```javascript
// 小红书创作者后台 - 笔记列表
() => {
  const leaves = [];
  document.querySelectorAll('*').forEach(el => {
    if (el.children.length === 0) {
      const t = el.textContent?.trim();
      if (t && t.length > 0 && t.length < 100) {
        leaves.push(t);
      }
    }
  });

  // 笔记标题通常在 h3 或特定 class 中
  const titles = leaves.filter(t =>
    t.length > 10 && t.length < 80 &&
    !/粉丝|点赞|收藏|评论|浏览|发布/.test(t)
  );

  // 提取数据（数字在前）
  const notes = [];
  for (let i = 0; i < leaves.length && notes.length < 10; i++) {
    const t = leaves[i];
    if (/浏览|点赞|收藏|评论/.test(t) && i + 1 < leaves.length) {
      const num = leaves[i + 1];
      if (/^\d+[万]?$/.test(num)) {
        notes.push({ type: t, value: num });
      }
    }
  }

  return JSON.stringify({
    titles: titles.slice(0, 10),
    noteStats: notes.slice(0, 10)
  });
}
```

## 粉丝画像数据提取

```javascript
// 小红书 - 粉丝画像
// 注意：数字在标签前面
() => {
  const leaves = [];
  document.querySelectorAll('*').forEach(el => {
    if (el.children.length === 0) {
      const t = el.textContent?.trim();
      if (t && t.length > 0 && t.length < 50) {
        leaves.push(t);
      }
    }
  });

  const data = {
    gender: {},
    age: {},
    regions: []
  };

  // 性别分布（女在前）
  const femaleIdx = leaves.findIndex(t => t.includes('女'));
  const maleIdx = leaves.findIndex(t => t.includes('男'));
  if (femaleIdx > 0) data.gender.female = leaves[femaleIdx - 1];
  if (maleIdx > 0) data.gender.male = leaves[maleIdx - 1];

  // 年龄分布（数字在前）
  const ageKeywords = ['18岁', '19岁', '20岁', '21岁', '22岁', '23岁', '24岁', '25岁', '30岁', '35岁', '40岁'];
  ageKeywords.forEach(age => {
    const idx = leaves.findIndex(t => t === age);
    if (idx >= 0 && idx + 1 < leaves.length) {
      data.age[age] = leaves[idx + 1];
    }
  });

  return JSON.stringify(data);
}
```

## 注意事项

1. **数字在标签前面**：与抖音相反，提取时用 `leaves[idx + 1]`
2. **数值和单位可能分离**：如 "30.4" + "万" 是两个独立节点，需拼接
3. **必须用叶子节点提取**：避免父节点 textContent 造成文本重复
4. **登录检测**：专业号需登录，检测到登录页需扫码
