@echo off
rem Double-click this file. It renders "Nara Comes Out", the scene with all three dogs, on this computer into the folder out, once for each of her three instruments
rem The first time it fetches what is still missing, all of it into this folder. Nothing gets installed on the computer.
setlocal EnableExtensions DisableDelayedExpansion
title Nara Comes Out
cd /d "%~dp0"
if not exist "scripts\film.mjs" goto zipped

echo.
echo   Nara Comes Out
echo   Rendering the scene with all three dogs on this computer. You can keep using it meanwhile.
echo   To stop, close this window. Start it again later and it carries on where it was.
echo.

echo   1 = quick look, smaller picture     2 = the full film, 1080p
echo.
set "HOW=--quick"
"%SystemRoot%\System32\choice.exe" /c 12 /n /m "  Press 1 or 2: "
if errorlevel 2 set "HOW="
echo.

set "NODE=%CD%\tools\node\node.exe"
if exist "%NODE%" goto render
set "NODE=node"
call "%NODE%" "scripts\film.mjs" --check >nul 2>nul
if not errorlevel 1 goto render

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

:render
call "%NODE%" "scripts\film.mjs" --film nara %HOW% %*
if errorlevel 1 goto failed
echo.
echo   Finished. The films are in the folder out, one for each instrument: Cello, Horn, Trumpet
echo.
pause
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
echo   It stopped before the film was finished. What is already done is kept, so you can simply start it again.
echo   If it stops at the same place, copy the text above and send it to Claude.
echo.
pause
exit /b 1
