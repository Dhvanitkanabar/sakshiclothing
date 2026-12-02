# =========================================================================
# Sakshi Clothing - Automated Android Build Script (PowerShell)
# Builds Staging Debug and Production Release APKs and AABs for Customer & Admin
# =========================================================================

[CmdletBinding()]
param(
    [switch]$Clean = $false
)

$ErrorActionPreference = "Stop"

Write-Host "=========================================================" -ForegroundColor Cyan
Write-Host "  Sakshi Clothing - Android Binary Build Pipeline" -ForegroundColor Cyan
Write-Host "=========================================================" -ForegroundColor Cyan

# 1. Environment Detection & JDK Setup
$possibleJdks = @(
    "C:\Program Files\Microsoft\jdk-21.0.13.102-hotspot",
    $env:JAVA_HOME,
    "C:\Program Files\Java\jdk-21",
    "C:\Program Files\Android\Android Studio\jbr"
)

$detectedJdk = $null
foreach ($jdk in $possibleJdks) {
    if ($jdk -and (Test-Path "$jdk\bin\javac.exe")) {
        $detectedJdk = $jdk
        break
    }
}

if (-not $detectedJdk) {
    Write-Error "No valid JDK 17+ or JDK 21 installation found. Please ensure Microsoft OpenJDK 21 or Android Studio JBR is installed."
}

$env:JAVA_HOME = $detectedJdk
$env:Path = "$detectedJdk\bin;" + $env:Path
Write-Host "[OK] Using Java Home: $detectedJdk" -ForegroundColor Green

# 2. Check Android SDK
$androidSdk = "C:\Users\dhvan\AppData\Local\Android\Sdk"
if (-not (Test-Path $androidSdk)) {
    if ($env:ANDROID_HOME -and (Test-Path $env:ANDROID_HOME)) {
        $androidSdk = $env:ANDROID_HOME
    } else {
        Write-Error "Android SDK not found at $androidSdk or ANDROID_HOME."
    }
}
Write-Host "[OK] Using Android SDK: $androidSdk" -ForegroundColor Green

# 3. Build Web Frontends & Sync Metadata (Order: Web Build -> Sync -> Gradle)
$projectRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Write-Host "[INFO] Building Customer Web Frontend (Vite)..." -ForegroundColor Yellow
npm --prefix "$projectRoot\frontend\customer" run build
if ($LASTEXITCODE -ne 0) { Write-Error "Customer frontend build failed." }

Write-Host "[INFO] Building Admin Web Frontend (Vite)..." -ForegroundColor Yellow
npm --prefix "$projectRoot\frontend\admin" run build
if ($LASTEXITCODE -ne 0) { Write-Error "Admin frontend build failed." }

Write-Host "[INFO] Generating fresh build-info.json & version.json with SHA-256 bundle hashes..." -ForegroundColor Yellow
node "$projectRoot\scripts\generate-build-info.cjs"
if ($LASTEXITCODE -ne 0) { Write-Error "Failed to generate build metadata." }

# Verify Customer dist & matching bundle hash exist
$custDist = "$projectRoot\frontend\customer\dist"
if (-not (Test-Path "$custDist\index.html")) {
    Write-Error "Customer bundle verification failed: $custDist\index.html not found."
}
$srcInfo = Get-Content "$projectRoot\frontend\customer\src\build-info.json" -Raw | ConvertFrom-Json
$pubVersion = Get-Content "$projectRoot\frontend\customer\public\version.json" -Raw | ConvertFrom-Json
if ($srcInfo.bundleHash -ne $pubVersion.bundleHash) {
    Write-Error "Bundle hash mismatch between build-info.json and version.json."
}
Write-Host "[OK] Web bundles compiled and verified (Hash: $($srcInfo.bundleHash))." -ForegroundColor Green

# 4. Navigate to android root
$androidDir = $PSScriptRoot
Set-Location $androidDir

# 5. Clean if requested
if ($Clean) {
    Write-Host "[INFO] Cleaning prior Gradle builds..." -ForegroundColor Yellow
    .\gradlew.bat clean
}

# 6. Build all flavors and packages
Write-Host "[INFO] Compiling Customer Staging Debug APK (v1.0.3)..." -ForegroundColor Yellow
.\gradlew.bat :app-customer:assembleStagingDebug
if ($LASTEXITCODE -ne 0) { Write-Error "Customer Staging Debug build failed." }

Write-Host "[INFO] Compiling Customer Production Release APK (v1.0.3)..." -ForegroundColor Yellow
.\gradlew.bat :app-customer:assembleProductionRelease
if ($LASTEXITCODE -ne 0) { Write-Error "Customer Production Release build failed." }

Write-Host "[INFO] Compiling Customer Production Release AAB (Google Play v1.0.3)..." -ForegroundColor Yellow
.\gradlew.bat :app-customer:bundleProductionRelease
if ($LASTEXITCODE -ne 0) { Write-Error "Customer Production AAB build failed." }

Write-Host "[INFO] Compiling Admin Staging Debug APK (v1.0.3)..." -ForegroundColor Yellow
.\gradlew.bat :app-admin:assembleStagingDebug
if ($LASTEXITCODE -ne 0) { Write-Error "Admin Staging Debug build failed." }

Write-Host "[INFO] Compiling Admin Production Release APK (v1.0.3)..." -ForegroundColor Yellow
.\gradlew.bat :app-admin:assembleProductionRelease
if ($LASTEXITCODE -ne 0) { Write-Error "Admin Production Release build failed." }

# 7. Copy to dist-apks
$distDir = Join-Path $androidDir "dist-apks"
if (-not (Test-Path $distDir)) {
    New-Item -ItemType Directory -Force -Path $distDir | Out-Null
}

# Remove any older apk / aab in dist-apks to keep directory clean and latest-only
Remove-Item "$distDir\*.apk", "$distDir\*.aab" -Force -ErrorAction SilentlyContinue

Copy-Item "$androidDir\app-customer\build\outputs\apk\staging\debug\app-customer-staging-debug.apk" "$distDir\SakshiClothing-customer-v1.0.3-staging-debug.apk" -Force
Copy-Item "$androidDir\app-customer\build\outputs\apk\production\release\app-customer-production-release.apk" "$distDir\SakshiClothing-customer-v1.0.3-release.apk" -Force
Copy-Item "$androidDir\app-customer\build\outputs\bundle\productionRelease\app-customer-production-release.aab" "$distDir\SakshiClothing-customer-v1.0.3-release.aab" -Force
Copy-Item "$androidDir\app-admin\build\outputs\apk\staging\debug\app-admin-staging-debug.apk" "$distDir\SakshiAdmin-v1.0.3-staging-debug.apk" -Force
Copy-Item "$androidDir\app-admin\build\outputs\apk\production\release\app-admin-production-release.apk" "$distDir\SakshiAdmin-v1.0.3-release.apk" -Force

# 8. Extract Universal APK from AAB using bundletool (if present)
$bundletoolJar = Join-Path $androidDir "tools\bundletool.jar"
$keystorePropsPath = Join-Path $androidDir "keystore.properties"
$aabPath = "$distDir\SakshiClothing-customer-v1.0.3-release.aab"
$universalApkPath = "$distDir\SakshiClothing-customer-v1.0.3-universal-from-aab.apk"

if ((Test-Path $bundletoolJar) -and (Test-Path $keystorePropsPath) -and (Test-Path $aabPath)) {
    Write-Host "[INFO] Generating Universal APK from AAB using bundletool..." -ForegroundColor Yellow
    $ksProps = ConvertFrom-StringData (Get-Content $keystorePropsPath -Raw)
    $keystorePath = Join-Path $androidDir $ksProps.storeFile
    $ksPass = $ksProps.storePassword
    $keyAlias = $ksProps.keyAlias
    $keyPass = $ksProps.keyPassword

    $apksZip = "$distDir\customer-release.apks"
    if (Test-Path $apksZip) { Remove-Item $apksZip -Force }
    java -jar $bundletoolJar build-apks `
        --bundle=$aabPath `
        --output=$apksZip `
        --mode=universal `
        --ks=$keystorePath `
        --ks-pass="pass:$ksPass" `
        --ks-key-alias=$keyAlias `
        --key-pass="pass:$keyPass"

    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zipArchive = [System.IO.Compression.ZipFile]::OpenRead($apksZip)
    $entry = $zipArchive.Entries | Where-Object { $_.Name -eq "universal.apk" }
    if ($entry) {
        [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $universalApkPath, $true)
        Write-Host "[OK] Universal APK extracted successfully from AAB." -ForegroundColor Green
    }
    $zipArchive.Dispose()
    if (Test-Path $apksZip) { Remove-Item $apksZip -Force }
}

Write-Host ""
Write-Host "=========================================================" -ForegroundColor Green
Write-Host "  Build Complete! Binaries packaged in android/dist-apks:" -ForegroundColor Green
Write-Host "=========================================================" -ForegroundColor Green

Get-ChildItem -Path $distDir -File | Where-Object { $_.Name -like "Sakshi*" } | ForEach-Object {
    $hash = (Get-FileHash -Path $_.FullName -Algorithm SHA256).Hash
    [PSCustomObject]@{
        Binary    = $_.Name
        SizeBytes = $_.Length
        SizeMB    = [Math]::Round($_.Length / 1MB, 2)
        SHA256    = $hash
    }
} | Format-Table -AutoSize
