#!/usr/bin/env bash
set -euo pipefail

export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:$PATH"

echo "1/4 Export statis Next.js untuk Capacitor..."
rm -rf .next-capacitor out
NODE_ENV=production CAPACITOR_EXPORT=1 npx next build
mv .next-capacitor out
rm -rf out/downloads

echo "2/4 Sinkronisasi aset ke proyek Android..."
npx cap sync android

echo "3/4 Mengompilasi file APK Android..."
cd android
./gradlew assembleDebug --no-daemon

echo "4/4 Menyalin UnpicHe.apk ke public/downloads/UnpicHe.apk..."
mkdir -p ../public/downloads
cp app/build/outputs/apk/debug/app-debug.apk ../public/downloads/UnpicHe.apk
ls -lh ../public/downloads/UnpicHe.apk
