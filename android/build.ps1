# Builds android\BrainRush.apk. Needs -Tools: a folder holding jdk\ and sdk\ (build-tools 34.0.0, platform android-34).
param([string]$Tools = 'E:\Studio77\AndroidTools')
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot; $game = Split-Path $here; $out = Join-Path $here 'build'
$env:JAVA_HOME = Join-Path $Tools 'jdk'; $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$bt = Join-Path $Tools 'sdk\build-tools\34.0.0'; $jar = Join-Path $Tools 'sdk\platforms\android-34\android.jar'
function Invoke-Step([string]$exe, [string[]]$a) { & $exe @a; if ($LASTEXITCODE) { throw "$exe failed ($LASTEXITCODE)" } }
if (Test-Path $out) { Remove-Item -Recurse -Force $out }
New-Item -ItemType Directory -Force "$out\assets\js", "$out\classes", "$out\dex" | Out-Null
Copy-Item "$game\index.html", "$game\style.css", "$game\CREDITS.txt" "$out\assets"; Copy-Item "$game\js\*.js" "$out\assets\js"; Copy-Item -Recurse "$game\icons" "$out\assets\icons"; Copy-Item -Recurse "$game\music" "$out\assets\music"
Invoke-Step "$bt\aapt2.exe" @('compile', '--dir', "$here\res", '-o', "$out\res.zip")
Invoke-Step "$bt\aapt2.exe" @('link', '-o', "$out\base.apk", '-I', $jar, '--manifest', "$here\AndroidManifest.xml", '-A', "$out\assets", "$out\res.zip")
Invoke-Step "javac" @('--release', '11', '-classpath', $jar, '-d', "$out\classes", "$here\src\com\studio77\brainrush\MainActivity.java")
$classes = Get-ChildItem -Recurse "$out\classes" -Filter *.class | ForEach-Object FullName
Invoke-Step "$bt\d8.bat" (@('--release', '--min-api', '26', '--lib', $jar, '--output', "$out\dex") + $classes)
Invoke-Step "jar" @('uf', "$out\base.apk", '-C', "$out\dex", 'classes.dex')
Invoke-Step "$bt\zipalign.exe" @('-f', '4', "$out\base.apk", "$out\aligned.apk")
# Test signing key, made once and kept: phones only accept updates signed with the same key.
$key = Join-Path $here 'test.keystore'
if (-not (Test-Path $key)) { Invoke-Step "keytool" @('-genkeypair', '-keystore', $key, '-storepass', 'android', '-alias', 'test', '-keyalg', 'RSA', '-keysize', '2048', '-validity', '10000', '-dname', 'CN=Brain Rush Test') }
Invoke-Step "$bt\apksigner.bat" @('sign', '--ks', $key, '--ks-pass', 'pass:android', '--out', "$here\BrainRush.apk", "$out\aligned.apk")
Invoke-Step "$bt\apksigner.bat" @('verify', "$here\BrainRush.apk")
Write-Output "Built $here\BrainRush.apk"
