@echo off
setlocal
call "%~dp0tools\studio-env.cmd"
docker.exe compose stop studio engine
if errorlevel 1 pause
