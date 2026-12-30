# Thunder Shift apps

Two small apps around the one game file, `../index.html`. Both work without internet.

| | Android | Windows |
|---|---|---|
| File | `dist/ThunderShift.apk` | `dist/ThunderShift.exe` |
| Runs on | Android 7 or later, with an up-to-date Android System WebView (83 or later) | Windows 10 or 11, 64-bit |
| Shows the game with | Android's WebView | Edge WebView2, part of Windows 11 and current Windows 10 |
| Save | in the app; removing the app removes it | `%LocalAppData%\Thunder Shift\save` |
| Photos | `Pictures/Thunder Shift` | the Downloads folder |

## Build

```sh
THUNDER_KEYSTORE=/safe/place/thunder-shift.keystore THUNDER_KEYPASS=... ./build.sh   # or: ./build.sh android|windows
```

The needed tools are listed in `build.sh`. Raise `version` and `code` there for every new APK.

**The signing key is not in this repository and must not be.** Android installs an update only when it is signed with
the same key as the installed app. With a lost key, players have to remove the app first and lose their save.

The EXE has no paid code-signing certificate, so Windows SmartScreen warns on the first start.

## Page and apps

The page looks for `window.ThunderShell` (`isFull`, `toggleFull`, and on Android `savePhoto`). Android's back button
calls `window.thunderBack()`, which returns `false` on the home screen, where the app closes.

`node icons.mjs` draws the icons again from the page's own icon.

## Tests

`.github/workflows/thunder-shift-apps.yml` builds both apps on every change, starts the EXE on Windows and the APK on
Android 11 and 14 emulators, plays with keys and taps, and prints small pictures of the screen into the log.
