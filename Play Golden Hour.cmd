@echo off
rem Double-click this file. It starts the game "Golden Hour" in your browser. The game itself is in the folder game\play
rem It needs a small web server, because browsers do not let a page opened as a file load its data. If Node.js is not on this computer it is fetched once, into this folder. Nothing gets installed.
setlocal EnableExtensions DisableDelayedExpansion
title Golden Hour
cd /d "%~dp0"
if not exist "game\play\game.js" goto zipped

echo.
echo   Golden Hour
echo   The game opens in your browser. It needs an up-to-date Chrome or Edge.
echo   Leave this window open while you play. Close it to stop.
echo.

set "NODE=%CD%\tools\node\node.exe"
if exist "%NODE%" goto play
set "NODE=node"
call "%NODE%" "scripts\film.mjs" --check >nul 2>nul
if not errorlevel 1 goto play

echo   Getting ready, only the first time: fetching Node.js ...
set "VER=26.15.1"
set "SHA=d2547f11d5f9b9d227c73ae32ce7c47ea9acfdf1fe77421268909c5e0c37de1e"
set "SYS=%SystemRoot%\System32"
if not exist "tools" mkdir "tools"
"%SYS%\curl.exe" -L --fail --progress-bar -o "tools\node.zip" "https://nodejs.org/dist/v%VER%/node-v%VER%-win-x64.zip"
if errorlevel 1 goto nonode
"%SYS%\certutil.exe" -hashfile "tools\node.zip" SHA256 | "%SYS%\find.exe" /i "%SHA%" >nul
if errorlevel 1 goto nonode
"%SYS%\tar.exe" -xf "tools\node.zip" -C "tools"
if errorlevel 1 goto nonode
move "tools\node-v%VER%-win-x64" "tools\node" >nul
del "tools\node.zip"
set "NODE=%CD%\tools\node\node.exe"
if not exist "%NODE%" goto nonode

:play
call "%NODE%" "game\scripts\serve.mjs" --open
if errorlevel 1 goto failed
exit /b 0

:zipped
echo.
echo   Please unpack the zip first: right-click it, choose Extract All, and start this from the new folder.
echo.
pause
exit /b 1

:nonode
if exist "tools\node.zip" del "tools\node.zip"
echo.
echo   Node.js could not be fetched. Check the internet connection and start this again,
echo   or install Node.js from https://nodejs.org and then start this again.
echo.
pause
exit /b 1

:failed
echo.
echo   The game could not be started. Copy the text above and send it to Claude.
echo.
pause
exit /b 1
