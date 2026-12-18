@echo off
cd /d "%~dp0"
".venv\Scripts\python.exe" -X utf8 news.py
if errorlevel 1 (
    pause
    exit /b 1
)
start "" "output\news.html"
