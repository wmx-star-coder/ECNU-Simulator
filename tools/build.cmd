@echo off
setlocal
cd /d "%~dp0.."
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
set "OUT=build\classes-%RANDOM%-%RANDOM%"
mkdir "%OUT%" || exit /b 1
javac --release 17 -encoding UTF-8 -d "%OUT%" src\ecnu\game\*.java src\ecnu\net\*.java || exit /b 1
jar --create --file build\ECNU.jar --main-class ecnu.net.Server -C "%OUT%" . web || exit /b 1
javac --release 17 -encoding UTF-8 -cp build\ECNU.jar -d "%OUT%" tests\Checks.java || exit /b 1
java -cp "%OUT%;build\ECNU.jar" ecnu.net.Checks || exit /b 1
echo Passed. Run java -jar build/ECNU.jar
