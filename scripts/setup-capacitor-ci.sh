#!/bin/bash
# Setup script for CI: generates Capacitor files that are gitignored
# Called by GitHub Actions before building the Android APK

set -e

echo "=== Setting up Capacitor cordova plugins ==="

# Create directory structure
mkdir -p android/capacitor-cordova-android-plugins/src/main/java
mkdir -p android/capacitor-cordova-android-plugins/src/main/res

# AndroidManifest.xml
cat > android/capacitor-cordova-android-plugins/src/main/AndroidManifest.xml << 'EOF'
<?xml version='1.0' encoding='utf-8'?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
xmlns:amazon="http://schemas.amazon.com/apk/res/android">
<application>
</application>
</manifest>
EOF

# cordova.variables.gradle
cat > android/capacitor-cordova-android-plugins/cordova.variables.gradle << 'EOF'
ext {
  cdvMinSdkVersion = project.hasProperty('minSdkVersion') ? rootProject.ext.minSdkVersion : 23
  cdvPluginPostBuildExtras = []
  cordovaConfig = [:]
}
EOF

# build.gradle
cat > android/capacitor-cordova-android-plugins/build.gradle << 'EOF'
ext {
    androidxAppCompatVersion = project.hasProperty('androidxAppCompatVersion') ? rootProject.ext.androidxAppCompatVersion : '1.7.0'
    cordovaAndroidVersion = project.hasProperty('cordovaAndroidVersion') ? rootProject.ext.cordovaAndroidVersion : '10.1.1'
}

buildscript {
    repositories {
        google()
        mavenCentral()
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:8.7.2'
    }
}

apply plugin: 'com.android.library'

android {
    namespace "capacitor.cordova.android.plugins"
    compileSdk project.hasProperty('compileSdkVersion') ? rootProject.ext.compileSdkVersion : 35
    defaultConfig {
        minSdkVersion project.hasProperty('minSdkVersion') ? rootProject.ext.minSdkVersion : 23
        targetSdkVersion project.hasProperty('targetSdkVersion') ? rootProject.ext.targetSdkVersion : 35
        versionCode 1
        versionName "1.0"
    }
    lintOptions {
        abortOnError false
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_21
        targetCompatibility JavaVersion.VERSION_21
    }
}

repositories {
    google()
    mavenCentral()
    flatDir{
        dirs 'src/main/libs', 'libs'
    }
}

dependencies {
    implementation fileTree(dir: 'src/main/libs', include: ['*.jar'])
    implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"
    implementation "org.apache.cordova:framework:$cordovaAndroidVersion"
}

apply from: "cordova.variables.gradle"

for (def func : cdvPluginPostBuildExtras) {
    func()
}
EOF

echo "=== Setting up Capacitor config assets ==="

mkdir -p android/app/src/main/assets

cat > android/app/src/main/assets/capacitor.config.json << 'EOF'
{
  "appId": "com.securescanner.app",
  "appName": "SecureScanner",
  "webDir": "dist/public",
  "server": {
    "url": "https://kaos-kaos-forge.replit.app",
    "cleartext": true
  }
}
EOF

cat > android/app/src/main/assets/capacitor.plugins.json << 'EOF'
[]
EOF

echo "=== Verifying generated files ==="
ls -la android/capacitor-cordova-android-plugins/
ls -la android/capacitor-cordova-android-plugins/cordova.variables.gradle
ls -la android/app/src/main/assets/capacitor.config.json
ls -la android/app/src/main/assets/capacitor.plugins.json

echo "=== Capacitor CI setup complete ==="
