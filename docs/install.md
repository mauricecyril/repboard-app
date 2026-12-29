# Install

| Device | File |
| --- | --- |
| Android phone or tablet, Android 7 or newer | `repboard.apk` |
| Google TV, Android TV, Chromecast with Google TV | `repboard.apk`, the same file |
| Roku TV, stick or box | `repboard-roku.zip`, see [Roku](roku.md) |
| Windows 10 or 11, 64-bit | `Repboard-Setup-<version>.exe`, or `Repboard-Portable-<version>.exe` to run without installing |
| Mac with an Apple chip (M1 or newer), macOS 12 or newer | `Repboard-<version>-mac-arm64.zip` |
| Mac with an Intel chip, macOS 12 or newer | `Repboard-<version>-mac-x64.zip` |
| Ubuntu, Debian, Mint | `Repboard-<version>-amd64.deb` |
| Other Linux | `Repboard-<version>-x86_64.AppImage` |
| Linux phone, 64-bit ARM: PinePhone, PinePhone Pro, Librem 5, Raspberry Pi 4 and 5 | `Repboard-<version>-arm64.deb` or `Repboard-<version>-arm64.AppImage` |
| 32-bit ARM Linux: older Raspberry Pi and other small boards with ARMv7 | `Repboard-<version>-armv7l.deb` or `Repboard-<version>-armv7l.AppImage` |
| GrapheneOS, LineageOS, /e/OS and other Android systems, 32-bit or 64-bit | `repboard.apk` |
| First Pixel Watch and other Wear OS 3 watches | `repboard-watch.apk`, see [Heart rate](heart-rate.md#install-the-watch-app) |
| iPhone and iPad | [Build it yourself](build.md#5-iphone-and-ipad), or use a browser |
| Anything else | A browser, see [below](#in-a-browser) |

## Android phone or tablet

Open `repboard.apk` and allow the install when Android asks. To update, open the newer file. Your records stay. Tablets use the same file, in portrait or landscape.

## Google TV

Send the APK to the TV with a file-transfer or sideloading app from the TV's Play Store and open it there. Or turn on developer options on the TV and run:

```sh
adb connect <tv-ip>
adb install repboard.apk
```

## Windows

Run the setup file. It installs for your user account and needs no administrator password.

- The file is not signed with a paid certificate, so Windows may show **Windows protected your PC**. Choose **More info**, then **Run anyway**.
- Windows Firewall may ask about network access the first time you use TV mode or sync. Allow it on **private networks**.
- Uninstalling keeps your workouts, so installing again brings them back.

## Mac

1. Open the zip and drag **Repboard** to **Applications**.
2. Open it once. macOS says that it cannot check the app, because it is not signed with a paid Apple certificate.
3. Go to **System Settings, Privacy & Security**, scroll down and choose **Open Anyway**.

Allow access to devices on your local network when macOS asks. TV mode, sending to a TV and sync need it. Heart rate sensors need Bluetooth.

The Mac version is built and signed on another system and has not been run on a real Mac yet, so please report anything odd.

## Linux

```sh
sudo apt install ./Repboard-<version>-amd64.deb        # Ubuntu, Debian, Mint
chmod +x Repboard-<version>-x86_64.AppImage && ./Repboard-<version>-x86_64.AppImage   # others
```

- On Mobian, Debian, PureOS and Raspberry Pi OS, use the `.deb` for your processor. `dpkg --print-architecture` prints `arm64` or `armhf`, and `armhf` needs the `armv7l` file.
- postmarketOS uses a different system library that the app cannot run on. Use [a browser](#in-a-browser) there.
- The first PinePhone's graphics chip cannot draw the 3D coach, so its processor does, slowly. Lower **Picture quality** in Advanced settings.
- On Ubuntu 24.04 and newer, use the `.deb`. Those versions block the sandbox that an AppImage needs.
- Spoken words need speech-dispatcher: `sudo apt install speech-dispatcher espeak-ng`.
- If a firewall is on, allow incoming connections on your home network for TV mode and sync.

## In a browser

Unpack `repboard-selfhost.zip` on your server and start it with Docker, or put its `site` folder on any web server. See [Host Repboard yourself](selfhost.md). Use HTTPS, so that the screen stays on and Bluetooth heart rate works in Chrome. On an iPhone, open the site in Safari and choose **Add to Home Screen**.

## What works where

| | Android | Google TV | Windows, Mac, Linux | Browser |
| --- | --- | --- | --- | --- |
| Workouts, plans, log, summaries | Yes | Yes | Yes | Yes |
| Send to a TV or Roku running Repboard | Yes | | Yes | |
| Be the TV | | Yes | Yes, in TV mode | With a hosted receiver |
| Bluetooth heart rate | Yes | Yes | Yes, one sensor at a time | Chrome |
| ANT+ | Yes | Yes | | |
| Sync | Yes | Yes | Yes | |
| Reminders | Always | | While open | While open, where the browser allows |
| openScale and Health Connect | Yes | | CSV files | CSV files |
| Recording your own sounds | Yes | | Yes | Yes |
