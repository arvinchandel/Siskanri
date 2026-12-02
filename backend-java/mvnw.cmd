@echo off
@REM Apache Maven Wrapper (only-script PowerShell launcher for Windows)
setlocal
set "WRAPPER_DIR=%~dp0.mvn\wrapper"
set "MVN_HOME=%USERPROFILE%\.m2\wrapper\dists\apache-maven-3.9.9"
if not exist "%MVN_HOME%\bin\mvn.cmd" (
  echo Downloading Apache Maven 3.9.9 into %MVN_HOME%...
  powershell -NoProfile -ExecutionPolicy Bypass -Command "New-Item -ItemType Directory -Force -Path '%MVN_HOME%' | Out-Null; $zip = '%TEMP%\apache-maven-3.9.9-bin.zip'; Invoke-WebRequest -Uri 'https://repo.maven.apache.org/maven2/org/apache/maven/apache-maven/3.9.9/apache-maven-3.9.9-bin.zip' -OutFile $zip; Expand-Archive -Path $zip -DestinationPath '%TEMP%\mvn-extract' -Force; Copy-Item -Path '%TEMP%\mvn-extract\apache-maven-3.9.9\*' -Destination '%MVN_HOME%' -Recurse -Force; Remove-Item $zip, '%TEMP%\mvn-extract' -Recurse -Force"
)
call "%MVN_HOME%\bin\mvn.cmd" %*
exit /b %ERRORLEVEL%
