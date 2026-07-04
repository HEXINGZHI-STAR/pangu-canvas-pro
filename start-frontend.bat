@echo off
chcp 65001 >nul

:: 切换到项目目录（/d 参数用于跨驱动器）
cd /d "D:\study\近思录\小说\盘古AI\pangu_canvas_pro"

:: 检查 node_modules 是否存在
if not exist "node_modules\vite\package.json" (
  echo [错误] 找不到 vite，请先运行 npm install
  pause
  exit /b 1
)

echo 正在启动盘古AI前端...
echo 端口: 3003
echo 请稍候...
echo.

:: 使用 npx 启动 vite preview
npx vite preview --port 3003 --host

echo.
echo 服务已关闭
pause
