@echo off
setlocal
call "%~dp0tools\studio-env.cmd"
docker.exe image inspect leanmath-engine:latest leanmath-studio:latest >nul 2>&1
if errorlevel 1 (
  call "%~dp0Build Studio.cmd"
  if errorlevel 1 exit /b 1
) else (
  docker.exe compose up -d --no-build --wait
  if errorlevel 1 (
    echo Check Docker Desktop, or use Studio Local.cmd to run without Docker.
    pause
    exit /b 1
  )
)
start "" "http://127.0.0.1:3210"
