@echo off
setlocal
call "%~dp0tools\studio-env.cmd"
call "%~dp0Build Engine.cmd"
if errorlevel 1 goto failed
rem Stream a source-only context so Docker never needs to traverse the OneDrive parent.
tar.exe -cf - -C studio Dockerfile .dockerignore app components lib tests next.config.mjs tsconfig.json package.json package-lock.json | docker.exe build -t leanmath-studio:latest -
if errorlevel 1 goto failed
docker.exe compose up -d --no-build --wait
if errorlevel 1 goto failed
echo Studio is running at http://127.0.0.1:3210
exit /b 0
:failed
echo Build failed. Check that Docker Desktop is running with Linux containers.
pause
exit /b 1
