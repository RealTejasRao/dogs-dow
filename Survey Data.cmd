@echo off
cd /d "%~dp0"
call npx --yes vercel@69.10.0 env run --project dogs-dow -e production -- node scripts/survey-data.mjs
if exist ".tools\survey-exports" start "" explorer.exe "%CD%\.tools\survey-exports"
pause
