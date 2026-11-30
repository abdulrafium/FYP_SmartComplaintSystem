@echo off
cd /d "%~dp0"
venv\Scripts\python.exe complaintPredict.py "%~1"
