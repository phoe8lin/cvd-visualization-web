# CVD可视化Web应用 - 项目总结

## 📦 项目信息

- **项目名称**: CVD可视化Web应用
- **版本**: v3.0.0
- **创建日期**: 2025-11-18
- **技术栈**: React 19 + TypeScript + Vite 7 + ECharts 6
- **仓库名称**: cvd-visualization-web

## 🎯 项目目标

创建一个功能强大、易用的CVD（累积成交量差）背离可视化分析工具，帮助交易者：
1. 快速识别价格与CVD之间的背离信号
2. 对比分析多个交易对的背离模式
3. 调整参数以适应不同的交易周期
4. 实时监控数据变化并接收通知

## ✨ 核心功能

### 1. 数据源管理
- ✅ 本地路径模式 - 通过API读取本地文件，支持实时刷新
- ✅ 浏览器文件模式 - 传统文件选择器
- ✅ 在线URL模式 - 从远程URL加载数据
- ✅ 自动刷新 - 默认每60秒更新

### 2. 可视化功能
- ✅ 价格与CVD双图表展示
- ✅ 背离区间高亮（绿色=看涨，红色=看跌）
- ✅ 多标的对比视图（左右并排）
- ✅ 智能小数位显示
- ✅ 时间范围选择（6小时/24小时/3天/5天/不限）

### 3. 背离检测
- ✅ 可调节极值窗口（1-20）
- ✅ 可调节背离跨度（1-5）
- ✅ 实时背离信号通知
- ✅ 日志输出

### 4. 导出功能
- ✅ 导出高清PNG图表
- ✅ 自动生成文件名（含时间戳）

## 🏗️ 技术架构

### 前端
```
React 19 (UI框架)
  ├── TypeScript (类型安全)
  ├── Vite 7 (构建工具)
  ├── ECharts 6 (图表库)
  ├── PapaParse (CSV解析)
  ├── Tailwind CSS 4 (样式)
  ├── shadcn/ui (UI组件)
  └── wouter (路由)
```

### 后端
```
Vite Dev Server
  └── Custom Middleware (CSV API)
      └── /api/csv/:filename
```

### 数据流
```
CSV文件 → API → PapaParse → 数据处理 → ECharts → 图表展示
                                ↓
                          背离检测算法
                                ↓
                          高亮区间 + 通知
```

## 📊 背离检测算法

### 极值检测
```typescript
// 在窗口范围内找到局部最高点和最低点
for (let i = window; i < arr.length - window; i++) {
  const curr = arr[i];
  let isHigh = true;
  let isLow = true;
  
  for (let j = i - window; j <= i + window; j++) {
    if (j === i) continue;
    if (arr[j] >= curr) isHigh = false;
    if (arr[j] <= curr) isLow = false;
  }
  
  if (isHigh) highs.push(i);
  if (isLow) lows.push(i);
}
```

### 背离判断
```typescript
// 看涨背离：价格创新低，CVD未创新低
for (let i = 0; i < lows.length - span; i++) {
  const i1 = lows[i];
  const i2 = lows[i + span];
  if (price[i2] < price[i1] && cvd[i2] > cvd[i1]) {
    bullDivs.push({ i1, i2 });
  }
}

// 看跌背离：价格创新高，CVD未创新高
for (let i = 0; i < highs.length - span; i++) {
  const i1 = highs[i];
  const i2 = highs[i + span];
  if (price[i2] > price[i1] && cvd[i2] < cvd[i1]) {
    bearDivs.push({ i1, i2 });
  }
}
```

## 🚀 快速开始

### 安装与启动
```bash
# 克隆仓库
git clone https://github.com/YOUR_USERNAME/cvd-visualization-web.git
cd cvd-visualization-web

# 一键启动
./start.sh
```

### 使用流程
1. 启动应用 → 访问 http://localhost:3000
2. 选择数据源 → 本地路径（推荐）
3. 配置路径 → 输入CSV文件路径和文件名
4. 调整参数 → 极值窗口和背离跨度
5. 查看图表 → 分析背离信号
6. 导出图表 → 保存分析结果

## 📁 项目结构

```
cvd_visualization_web/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Pages部署
├── client/                     # 前端代码
│   ├── src/
│   │   ├── pages/
│   │   │   └── Home.tsx       # 主页面（核心逻辑）
│   │   ├── components/        # UI组件
│   │   └── main.tsx           # 入口
│   └── index.html
├── server/
│   └── index.ts               # Express服务器
├── vite.config.ts             # Vite配置（含API中间件）
├── start.sh                   # 一键启动脚本
├── README.md                  # 项目说明
├── 改进功能说明.md             # 详细功能文档
├── PROJECT_SUMMARY.md         # 项目总结（本文件）
└── GITHUB_SETUP.md            # GitHub仓库创建指南
```

## 📈 版本演进

### v1.0.0 (初始版本)
- 基础CVD背离可视化
- 时间范围选择
- 自动刷新功能
- 多标的支持

### v2.0.0 (2025-11-17)
- 移除重复标题
- 智能小数位
- 文件上传
- 对比视图
- 图表导出
- 背离通知

### v3.0.0 (2025-11-18) ⭐ 当前版本
- 三种数据源模式
- 可调节背离参数
- 真正的自动刷新
- 一键启动脚本
- 完整文档

## 🎓 使用场景

### 场景1：日常监控
```
目标：监控多个交易对的实时背离信号
配置：
  - 数据源: 本地路径
  - 时间范围: 24小时
  - 极值窗口: 5
  - 背离跨度: 1
  - 自动刷新: 开启
  - 背离通知: 开启
```

### 场景2：深度分析
```
目标：分析历史数据，寻找背离模式
配置：
  - 数据源: 浏览器文件
  - 时间范围: 不限
  - 极值窗口: 10-15
  - 背离跨度: 2-3
  - 对比视图: 开启
```

### 场景3：长周期研究
```
目标：研究长期趋势转折点
配置：
  - 数据源: 本地路径
  - 时间范围: 5天
  - 极值窗口: 15-20
  - 背离跨度: 3-5
  - 对比视图: 开启
```

## 🔧 技术亮点

### 1. Vite自定义中间件
通过自定义插件实现本地文件API，解决浏览器无法直接访问文件系统的限制。

### 2. 可调节算法参数
将背离检测算法参数化，用户可以根据需求调整，适应不同交易周期。

### 3. 响应式设计
使用Tailwind CSS实现响应式布局，支持各种屏幕尺寸。

### 4. 类型安全
全程使用TypeScript，确保代码质量和可维护性。

### 5. 组件化开发
使用shadcn/ui组件库，保持UI一致性和可复用性。

## 📝 数据格式

### 单标的CSV
```csv
timestamp,price,cvd
2025-11-18 10:00:00,96272.37,6.42145
2025-11-18 10:01:00,96280.50,6.45231
```

### 多标的CSV
```csv
timestamp,symbol,price,cvd
2025-11-18 10:00:00,BTCUSDT_spot,96272.37,6.42145
2025-11-18 10:00:00,ETHUSDT_spot,3183.42,39.93020
```

## 🔮 未来规划

### 短期（v3.1.0）
- [ ] 添加更多技术指标（MA、RSI、MACD）
- [ ] 背离信号统计和成功率分析
- [ ] 导出背离信号列表为CSV

### 中期（v4.0.0）
- [ ] 支持更多数据源（数据库、WebSocket）
- [ ] 添加回测功能
- [ ] 多时间周期联合分析

### 长期
- [ ] 机器学习背离模式识别
- [ ] 移动端应用
- [ ] 云端数据同步

## 🤝 贡献指南

欢迎提交Issue和Pull Request！

### 开发流程
1. Fork项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启Pull Request

## 📄 许可证

MIT License - 详见LICENSE文件

## 📞 联系方式

- 提交Issue: https://github.com/YOUR_USERNAME/cvd-visualization-web/issues
- 讨论区: https://github.com/YOUR_USERNAME/cvd-visualization-web/discussions

---

**最后更新**: 2025-11-18
**维护者**: [Your Name]
**状态**: ✅ 生产就绪
