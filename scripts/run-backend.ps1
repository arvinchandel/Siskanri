$ErrorActionPreference = "Stop"

$javac = "C:\Program Files\Java\jdk-21.0.12.1\bin\javac.exe"
$java = "C:\Program Files\Java\jdk-21.0.12.1\bin\java.exe"

New-Item -ItemType Directory -Force -Path backend\out | Out-Null
$sources = Get-ChildItem -Path backend\src -Recurse -Filter *.java | ForEach-Object { $_.FullName }

& $javac -cp "backend\lib\mysql-connector-j.jar" -d backend\out @sources
& $java -cp "backend\out;backend\lib\mysql-connector-j.jar" com.siskanri.Main
