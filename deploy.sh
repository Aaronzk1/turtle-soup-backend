#!/bin/bash
# 海龟汤后端 - 一键部署脚本

echo "🐢 海龟汤后端部署开始..."

# 1. 安装依赖
echo "📦 安装依赖..."
npm install

# 2. 构建
echo "🔨 构建项目..."
npm run build

# 3. 检查 pm2
if ! command -v pm2 &> /dev/null; then
    echo "📥 安装 pm2..."
    npm install -g pm2
fi

# 4. 停止旧进程
pm2 stop turtle-soup-api 2>/dev/null || true
pm2 delete turtle-soup-api 2>/dev/null || true

# 5. 启动新进程
echo "🚀 启动服务..."
pm2 start dist/index.js --name turtle-soup-api

# 6. 保存配置
pm2 save
pm2 startup

echo ""
echo "✅ 部署完成！"
echo ""
echo "📊 查看日志: pm2 logs turtle-soup-api"
echo "🔄 重启服务: pm2 restart turtle-soup-api"
echo "🛑 停止服务: pm2 stop turtle-soup-api"
echo ""
echo "🌐 访问地址: https://93122.asia"
echo "❤️  健康检查: https://93122.asia/health"
