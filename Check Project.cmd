@echo off
setlocal
call "%~dp0tools\environment.cmd"
lake build && lake env lean Playground.lean && lake env lean --run Tests.lean && lake env lean --run Main.lean
set "result=%errorlevel%"
if "%result%"=="0" (echo Project checks passed.) else (echo Project check failed. See messages above.)
if /i not "%~1"=="--quiet" pause
exit /b %result%
