#!/bin/bash

# CVD可视化Web应用 - 一键启动脚本
# 版本: v3.0.0
# 日期: 2025-11-18

echo "=========================================="
echo "  CVD可视化Web应用 - 启动中..."
echo "=========================================="
echo ""

# 检查Node.js是否安装
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未检测到Node.js"
    echo "请先安装Node.js: https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js版本: $(node -v)"

# 检查pnpm是否安装
if ! command -v pnpm &> /dev/null; then
    echo "⚠️  未检测到pnpm，正在安装..."
    npm install -g pnpm
    if [ $? -ne 0 ]; then
        echo "❌ pnpm安装失败"
        exit 1
    fi
    echo "✅ pnpm安装成功"
fi

echo "✅ pnpm版本: $(pnpm -v)"
echo ""

# 检查依赖是否已安装
if [ ! -d "node_modules" ]; then
    echo "📦 首次运行，正在安装依赖..."
    pnpm install
    if [ $? -ne 0 ]; then
        echo "❌ 依赖安装失败"
        exit 1
    fi
    echo "✅ 依赖安装完成"
    echo ""
fi

# 启动开发服务器
echo "🚀 启动开发服务器..."
echo ""
echo "=========================================="
echo "  访问地址:"
echo "  - 本地: http://localhost:3000"
echo "  - 网络: http://$(ipconfig getifaddr en0 2>/dev/null || hostname):3000"
echo "=========================================="
echo ""
echo "💡 提示:"
echo "  - 按 Ctrl+C 停止服务器"
echo "  - 默认数据源: 本地路径"
echo "  - 自动刷新: 已启用 (60秒)"
echo ""

pnpm dev
