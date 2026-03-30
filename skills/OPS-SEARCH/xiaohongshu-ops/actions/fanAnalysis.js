/**
 * 粉丝数据分析
 * 
 * 页面：创作者后台 - 粉丝数据
 */

const BaseAction = require('./base');

class FanAnalysisAction extends BaseAction {
  constructor() {
    super();
    this.name = 'fanAnalysis';
  }

  async execute(context = {}) {
    this.log('info', '采集粉丝数据');

    const extractScript = `
      () => {
        const leaves = [];
        document.querySelectorAll('*').forEach(el => {
          if (el.children.length === 0 && el.textContent) {
            const t = el.textContent.trim();
            if (t && t.length > 0 && t.length < 50) {
              leaves.push(t);
            }
          }
        });

        const data = {
          gender: {},
          age: {},
          regions: [],
          activeTime: {}
        };

        // 性别分布（数字在前）
        const femaleIdx = leaves.findIndex(t => t === '女');
        const maleIdx = leaves.findIndex(t => t === '男');
        if (femaleIdx > 0) data.gender.female = leaves[femaleIdx - 1];
        if (maleIdx > 0) data.gender.male = leaves[maleIdx - 1];

        // 年龄分布（数字在前）
        const ageKeywords = ['18岁', '19岁', '20岁', '21岁', '22岁', '23岁', '24岁', '25岁', '30岁', '35岁', '40岁'];
        ageKeywords.forEach(age => {
          const idx = leaves.findIndex(t => t === age);
          if (idx >= 0 && idx + 1 < leaves.length) {
            const num = leaves[idx + 1];
            if (/^\\d+(\\.\\d+)?%$/.test(num)) {
              data.age[age] = num;
            }
          }
        });

        // 地区分布
        const regionKeywords = ['广东', '北京', '上海', '深圳', '浙江', '江苏', '四川', '湖北', '山东', '河南'];
        regionKeywords.forEach(region => {
          const idx = leaves.findIndex(t => t.includes(region));
          if (idx >= 0 && idx + 1 < leaves.length) {
            const num = leaves[idx + 1];
            if (/^\\d+(\\.\\d+)?%$/.test(num)) {
              data.regions.push({ name: region, percent: num });
            }
          }
        });

        // 活跃时间
        const timeSlots = ['早上', '中午', '下午', '晚上', '深夜'];
        timeSlots.forEach(slot => {
          const idx = leaves.findIndex(t => t.includes(slot));
          if (idx >= 0 && idx + 1 < leaves.length) {
            const num = leaves[idx + 1];
            if (/^\\d+(\\.\\d+)?%$/.test(num)) {
              data.activeTime[slot] = num;
            }
          }
        });

        // 粉丝增长数据
        const growthData = {};
        const growthKeywords = ['新增关注', '取消关注', '净增粉丝', '总粉丝'];
        growthKeywords.forEach(kw => {
          const idx = leaves.findIndex(t => t.includes(kw));
          if (idx >= 0 && idx + 1 < leaves.length) {
            growthData[kw] = leaves[idx + 1];
          }
        });

        return { ...data, growth: growthData };
      }
    `;

    try {
      const result = await this.evaluate(extractScript);
      
      if (!result) {
        return this.error('无法获取粉丝数据', 'FAN_DATA_FAILED');
      }

      return this.success(result);
    } catch (error) {
      return this.error(error.message, 'FAN_ANALYSIS_FAILED');
    }
  }

  async evaluate(scriptStr) {
    if (typeof global.evaluate === 'function') {
      return await global.evaluate(scriptStr);
    }
    return null;
  }
}

module.exports = FanAnalysisAction;
