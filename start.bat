@echo off
rem Starts the API and the website, each in its own window.
cd /d "%~dp0"
start "Student Software API" /d "%~dp0Backend" cmd /k .venv\Scripts\python run.py
start "Student Software Website" /d "%~dp0Frontend" cmd /k npm run dev -- --open
