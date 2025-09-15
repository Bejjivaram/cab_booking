@echo off
echo Cleaning up ports 3000 and 5001...

REM Kill all Node.js processes
taskkill /IM node.exe /F >nul 2>&1

echo Ports cleaned up successfully!
