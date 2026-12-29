# Build from source

This project was made with AI-assisted coding. It is unsupported, has no warranty, and you use it at your own risk. See the [disclaimer](../DISCLAIMER.md).

Everything in Repboard can be built from this repository with free tools. You use your own signing key, so your builds are separate from anyone else's.

| Target | Build it on | Tools |
| --- | --- | --- |
| Web app | Any computer | Node 22 |
| Android phone, tablet, TV and watch | Any computer | Node 22, Java 17, Android SDK 36 |
| Linux: x64, ARM64, ARMv7 | Linux | Node 22 |
| Windows | Windows, or Linux without Wine | Node 22, `nsis` on Linux |
| Mac | Mac, or Linux with `rcodesign` | Node 22 |
| iPhone and iPad | Mac, or GitHub's | Xcode 16, XcodeGen |
| Roku | Any computer | `zip` |

## 1. Get the code and check it

```sh
git clone <this repository> repboard && cd repboard
npm ci
npm test
npm run dev          # opens on http://localhost:5173
```

Every other build packs the web app, so run `npm run build` first and again after each change.

## 2. Web app

`npm run build` writes `dist/`, plain files for any HTTPS host. `npm run build:single` writes one HTML file to `dist-single/`. `npm run selfhost` packs the finished site with a Docker setup, see [Host Repboard yourself](selfhost.md).

## 3. Android

Install the [Android command line tools](https://developer.android.com/studio#command-line-tools-only), then:

```sh
export ANDROID_HOME=~/android-sdk
sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0"
```

### Make your own signing key

Do this once. Android only accepts an update that has the same key as the installed app, so keep the file and its password somewhere safe and backed up. Never commit them.

```sh
keytool -genkeypair -v -keystore ~/keys/repboard.jks -alias repboard \
  -keyalg RSA -keysize 4096 -validity 10000
```

Tell the build where it is, in `android/keystore.properties`. Git ignores this file.

```properties
storeFile=/home/you/keys/repboard.jks
storePassword=your password
keyAlias=repboard
keyPassword=your password
```

Without this file, the build uses Android's debug key. That is fine for trying things out.

### Build

```sh
npm run build
cd android
./gradlew assembleRelease testReleaseUnitTest
```

- Phone, tablet and TV: `app/build/outputs/apk/release/app-release.apk`
- Watch: `watch/build/outputs/apk/release/watch-release.apk`

Check the signature with `apksigner verify --print-certs <file>`, and install with `adb install -r <file>`. The app has no native code, so one APK runs on 32-bit and 64-bit ARM and on x86.

If you publish your own version, change `applicationId` in `android/app/build.gradle.kts` and `android/watch/build.gradle.kts` so that it can be installed beside the original.

## 4. Linux, Windows and Mac

```sh
npm run build
cd desktop && npm ci
npm start            # try it without packing
npm run linux        # AppImage and .deb for x64 and ARM64
npm run linux32      # the same for ARMv7
npm run win          # setup and portable .exe
npm run mac          # zips for Apple and Intel chips
```

Files land in `desktop/out`.

- **ARMv7** uses Electron 43, the last version made for it. The others use the version in `desktop/package.json`.
- **Windows:** the files are not signed. To sign them, set `CSC_LINK` and `CSC_KEY_PASSWORD` for [electron-builder](https://www.electron.build/code-signing).
- **Mac:** the build gets an ad-hoc signature, so macOS asks before it opens the first time. On Linux this step needs `cargo install apple-codesign` and `RCODESIGN` set to its path. To avoid the question for other people, sign and notarize with your own Apple Developer account.

## 5. iPhone and iPad

The app in `ios/` shows the same web app and adds TV control, reminders, calendar, printing and sharing files. **It is new and has not been compiled or run on a device yet**, so expect to fix small things.

On a Mac:

```sh
npm ci && npm run build
brew install xcodegen
cd ios && xcodegen && open Repboard.xcodeproj
```

In Xcode, choose your team under **Signing & Capabilities**, change the bundle identifier to one of your own, plug in the device and press **Run**. A free Apple account works, and the app then runs for seven days before you install it again. A paid account lasts a year and allows TestFlight and the App Store.

Without a Mac, start the **iPhone and iPad** workflow under **Actions** on GitHub. It makes `Repboard-unsigned.ipa`, which tools such as AltStore or Sideloadly sign with your Apple account and install. In a private repository, Mac time uses about ten times as much of your monthly allowance as Linux.

Syncing between devices, Bluetooth heart rate and Apple Health are not in the iPhone version.

## 6. Roku

`npm run roku` writes `dist-roku/repboard-roku.zip`. [Add it to a Roku](roku.md) in developer mode.

## When something fails

| Message | What to do |
| --- | --- |
| `SDK location not found` | Set `ANDROID_HOME`, or write `sdk.dir=/path/to/sdk` in `android/local.properties` |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` | The installed app has another key. Back up in the app, uninstall, install, restore |
| A blank window or app | Run `npm run build` first |
| `rcodesign: not found` | Set `RCODESIGN` to the full path |
| The coach is slow on Linux ARM | Lower **Picture quality** in Advanced settings |
