@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo 预览服务器启动中(本机图片视频,即时加载)...
echo.
echo   本电脑:  http://localhost:4181/
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /r /c:"IPv4.*192\.168\."') do set LANIP=%%a
set LANIP=%LANIP: =%
if not "%LANIP%"=="" echo   手机/平板(同一WiFi):  http://%LANIP%:4181/
echo.
echo   代码改动后请先运行 npm run build 再重启本文件
echo   关闭本窗口即停止服务器
echo.
start "" cmd /c "timeout /t 2 >nul & start http://localhost:4181/"
npx vite preview --port 4181 --host --strictPort
pause
