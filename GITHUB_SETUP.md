# GitHub仓库创建指南

## 方式一：通过GitHub网页创建（推荐）

### 1. 创建新仓库
1. 访问 https://github.com/new
2. 填写仓库信息：
   - **Repository name**: `cvd-visualization-web`
   - **Description**: `CVD可视化Web应用 - 支持多标的对比、可调节背离参数、实时数据刷新`
   - **Visibility**: Public（公开）或 Private（私有）
   - **不要勾选** "Add a README file"（我们已经有了）
   - **不要勾选** "Add .gitignore"（我们已经有了）
   - **不要勾选** "Choose a license"（可选）

3. 点击 "Create repository"

### 2. 推送代码到GitHub

创建仓库后，GitHub会显示推送命令，执行以下命令：

```bash
cd /Volumes/external/trade/cvd_visualization_web

# 添加远程仓库（替换YOUR_USERNAME为你的GitHub用户名）
git remote add origin https://github.com/YOUR_USERNAME/cvd-visualization-web.git

# 推送代码
git branch -M main
git push -u origin main
```

### 3. 添加仓库主题标签（可选）

在GitHub仓库页面点击 "Add topics"，添加以下标签：
- `cvd`
- `trading`
- `visualization`
- `react`
- `typescript`
- `echarts`
- `divergence`
- `technical-analysis`

---

## 方式二：使用GitHub CLI（需要先安装）

### 1. 安装GitHub CLI

```bash
brew install gh
```

### 2. 登录GitHub

```bash
gh auth login
```

### 3. 创建仓库并推送

```bash
cd /Volumes/external/trade/cvd_visualization_web

# 创建公开仓库
gh repo create cvd-visualization-web --public --source=. --remote=origin --push

# 或创建私有仓库
gh repo create cvd-visualization-web --private --source=. --remote=origin --push
```

---

## 仓库设置建议

### 1. 添加仓库描述
```
CVD可视化Web应用 - 支持多标的对比、可调节背离参数、实时数据刷新
```

### 2. 添加仓库网站（可选）
如果部署到了在线服务，可以添加网站链接

### 3. 启用GitHub Pages（可选）
如果想要在线演示：
1. 进入仓库 Settings
2. 点击 Pages
3. Source 选择 "GitHub Actions"
4. 创建 `.github/workflows/deploy.yml` 文件

---

## 推送后的验证

访问你的GitHub仓库页面，应该能看到：
- ✅ README.md 正确显示
- ✅ 91个文件
- ✅ 改进功能说明.md
- ✅ start.sh 启动脚本
- ✅ 完整的项目结构

---

## 后续维护

### 提交新的更改

```bash
git add .
git commit -m "描述你的更改"
git push
```

### 创建新版本标签

```bash
git tag -a v3.0.0 -m "Release v3.0.0"
git push origin v3.0.0
```

### 创建Release

1. 访问 https://github.com/YOUR_USERNAME/cvd-visualization-web/releases/new
2. 选择标签 v3.0.0
3. 填写Release标题和说明
4. 点击 "Publish release"

---

## 常见问题

### Q: 推送失败，提示权限问题
A: 确保你已经配置了SSH密钥或使用了正确的GitHub令牌

### Q: 如何更改仓库可见性
A: 进入仓库 Settings -> Danger Zone -> Change repository visibility

### Q: 如何删除远程仓库
A: 进入仓库 Settings -> Danger Zone -> Delete this repository
