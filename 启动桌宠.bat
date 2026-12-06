@echo off
chcp 65001 >nul
title 启动Claude桌宠
cd /d "%~dp0"
start "" "node_modules\electron\dist\electron.exe" "."
exit
