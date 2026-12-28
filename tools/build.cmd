@echo off
setlocal
cd /d "%~dp0.."
if defined JAVA_HOME set "PATH=%JAVA_HOME%\bin;%PATH%"
if not exist lib\h2.jar (
  echo Missing lib\h2.jar - download h2-2.3.232.jar from https://maven.aliyun.com/repository/central/com/h2database/h2/2.3.232/h2-2.3.232.jar
  exit /b 1
)
set "OUT=build\classes-%RANDOM%-%RANDOM%"
mkdir "%OUT%" || exit /b 1
javac --release 17 -encoding UTF-8 -d "%OUT%" src\ecnu\game\*.java src\ecnu\net\*.java || exit /b 1
rem Bundle the H2 driver into ECNU.jar so `java -jar build\ECNU.jar` stays self-contained.
set "ROOT=%CD%"
pushd "%OUT%"
jar --extract --file "%ROOT%\lib\h2.jar" || exit /b 1
if exist META-INF\MANIFEST.MF del "META-INF\MANIFEST.MF"
popd
jar --create --file build\ECNU.jar --main-class ecnu.net.Server -C "%OUT%" . web || exit /b 1
javac --release 17 -encoding UTF-8 -cp build\ECNU.jar -d "%OUT%" tests\Checks.java || exit /b 1
java -cp "%OUT%;build\ECNU.jar" ecnu.net.Checks || exit /b 1
if exist tests\GameChecks.java (
  javac --release 17 -encoding UTF-8 -cp build\ECNU.jar -d "%OUT%" tests\GameChecks.java || exit /b 1
  java -ea -cp "%OUT%;build\ECNU.jar" ecnu.game.GameChecks || exit /b 1
) else echo Skipped ecnu.game.GameChecks - tests\GameChecks.java not found
if exist tests\RoomChecks.java (
  javac --release 17 -encoding UTF-8 -cp build\ECNU.jar -d "%OUT%" tests\RoomChecks.java || exit /b 1
  java -ea -cp "%OUT%;build\ECNU.jar" ecnu.net.RoomChecks || exit /b 1
) else echo Skipped ecnu.net.RoomChecks - tests\RoomChecks.java not found
if exist tests\ReportChecks.java (
  javac --release 17 -encoding UTF-8 -cp build\ECNU.jar -d "%OUT%" tests\ReportChecks.java || exit /b 1
  java -ea -cp "%OUT%;build\ECNU.jar" ecnu.game.ReportChecks || exit /b 1
) else echo Skipped ecnu.game.ReportChecks - tests\ReportChecks.java not found
echo Passed. Run java -jar build/ECNU.jar
