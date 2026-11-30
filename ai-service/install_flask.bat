@echo off
echo Installing Flask dependencies...
cd /d "%~dp0"
call venv\Scripts\activate.bat
pip install flask flask-cors
echo Done!
pause
