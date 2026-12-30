#!/usr/bin/env bash
# Installs dist/ThunderShift.apk on the connected phone or emulator, starts it and takes pictures.
set -euo pipefail
dist=$(cd "$(dirname "$0")/../dist" && pwd)
app=com.thundershift.game
shot() { adb exec-out screencap -p > "$dist/$1.png"; }
front() { adb shell dumpsys activity activities | grep -E 'ResumedActivity' | grep -q "$app"; }
adb install -r "$dist/ThunderShift.apk"
adb logcat -c
adb shell am start -W -n "$app/.MainActivity"
sleep "${WAIT:-60}"
shot home
adb logcat -d | grep -E "chromium|AndroidRuntime|WebView.*[Vv]ersion|$app" | tail -40
front || { echo "the game is not on the screen"; exit 1; }
if adb logcat -d | grep -E "FATAL EXCEPTION|INFO:CONSOLE.*(Uncaught|Error)"; then exit 1; fi
