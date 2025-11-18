# 快速参考卡片

## 🚀 启动命令

```bash
# 一键启动
./start.sh

# 或手动启动
pnpm dev
```

访问：http://localhost:3000

---

## 📊 背离参数速查表

| 交易风格 | 极值窗口 | 背离跨度 | 说明 |
|---------|---------|---------|------|
| 超短线 | 1-3 | 1 | 最敏感，信号最多 |
| 短线 | 5 | 1 | 默认配置 |
| 波段 | 10 | 2-3 | 过滤噪音 |
| 趋势 | 15-20 | 3-5 | 重要转折点 |

---

## 🎯 常用配置

### 日常监控
```
数据源: 本地路径
时间: 24小时
窗口: 5
跨度: 1
刷新: 60秒
通知: 开启
```

### 深度分析
```
数据源: 浏览器文件
时间: 不限
窗口: 10-15
跨度: 2-3
对比: 开启
```

### 长周期研究
```
数据源: 本地路径
时间: 5天
窗口: 15-20
跨度: 3-5
对比: 开启
```

---

## 📁 CSV格式

### 单标的
```csv
timestamp,price,cvd
2025-11-18 10:00:00,96272.37,6.42145
```

### 多标的
```csv
timestamp,symbol,price,cvd
2025-11-18 10:00:00,BTCUSDT_spot,96272.37,6.42145
2025-11-18 10:00:00,ETHUSDT_spot,3183.42,39.93020
```

---

## 🔧 常用Git命令

```bash
# 查看状态
git status

# 查看日志
git log --oneline

# 推送到GitHub
git push origin main

# 创建标签
git tag -a v3.0.0 -m "Release v3.0.0"
git push origin v3.0.0
```

---

## 🌐 GitHub仓库创建

1. 访问：https://github.com/new
2. 仓库名：`cvd-visualization-web`
3. 描述：`CVD可视化Web应用 - 支持多标的对比、可调节背离参数、实时数据刷新`
4. 不勾选任何选项
5. 创建后执行：
```bash
git remote add origin https://github.com/YOUR_USERNAME/cvd-visualization-web.git
git push -u origin main
```

---

## 📞 快速链接

- **项目说明**: README.md
- **功能详解**: 改进功能说明.md
- **项目总结**: PROJECT_SUMMARY.md
- **GitHub指南**: GITHUB_SETUP.md
- **下一步**: NEXT_STEPS.md

---

## 💡 快速提示

- **Ctrl+C** - 停止服务器
- **F5** - 刷新页面
- **Ctrl+Shift+I** - 打开开发者工具
- 修改参数后图表自动更新
- 日志显示在页面底部

---

## ⚡ 性能优化

- 使用本地路径模式（最快）
- 限制时间范围（减少数据量）
- 调大极值窗口（减少计算量）
- 关闭对比视图（单图表更快）

---

**版本**: v3.0.0 | **更新**: 2025-11-18
