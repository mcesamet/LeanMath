@echo off
setlocal
call "%~dp0tools\studio-env.cmd"
docker.exe compose up -d --no-build engine
if errorlevel 1 echo Formal proof service unavailable. Studio can still run numerical checks.
cd studio
echo Open http://127.0.0.1:3210 when ready. Use Ctrl+C to stop this server.
if not exist node_modules (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd run dev -- --port 3210
if not errorlevel 1 exit /b 0
:failed
echo Check the output above. Stop the Docker service first if port 3210 is busy.
pause
exit /b 1
