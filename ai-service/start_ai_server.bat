@echo off
echo Starting AI Prediction Server...
cd /d "%~dp0"
call venv\Scripts\activate.bat
python complaintPredict.py --server
pause
