# Heart rate

Add a sensor for each person under **Settings, Heart rate**. Each ring fills with effort and changes color at 60, 70, 80 and 90 percent of that person's maximum. The maximum is 208 minus 0.7 times age unless you type your own.

Repboard listens for the standard Bluetooth heart rate service, in the Android app, on Windows, Mac and Linux, or in Chrome. A computer connects to one sensor at a time and asks again after a restart. The Android app, on a phone or a Google TV, also listens for ANT+.

| Device | During the workout | How |
| --- | --- | --- |
| Pixel Watch, first generation | Yes, with the Repboard watch app | Install `repboard-watch.apk` as below, open it and press Start |
| Pixel Watch 2 and newer | [Yes](https://support.google.com/googlehealth/answer/14236705) | Swipe down on the watch, Connected Fitness, Connect |
| Fitbit Charge 6 | [Yes](https://support.google.com/googlehealth/answer/14236705) | Swipe down on the band, Broadcast HR |
| Fitbit Sense 2 | No. It [takes no third-party apps](https://gadgetsandwearables.com/2022/10/04/fitbit-sense-2-versa-4-third-party-apps/) and is not on Google's list of devices that share live | Added to your log afterwards, through Google Health and Health Connect |
| Garmin vívosmart 5 | Yes on paper, over ANT+: [its manual](https://www8.garmin.com/manuals-apac/webhelp/vivosmart5/EN-SG/GUID-373F10EB-E0AC-4807-998D-52E1C19F60A0-3401.html) says it broadcasts heart rate to ANT+ devices. A [spec listing](https://the5krunner.com/specs/garmin/vivosmart-5/) adds Bluetooth | Turn on heart rate broadcasting on the band. If it does not appear, set up [ANT+](#ant) |
| PineTime | Yes, with InfiniTime 1.16. No special firmware | See [PineTime](#pinetime) |
| Other Garmin watches | Many | Broadcast Heart Rate over [ANT+](#ant), or Virtual Run over Bluetooth on models that have it |
| Apple Watch | With an iPhone app that shares it over Bluetooth, such as HeartCast | Start that app's broadcast |
| Chest straps and armbands | Any with Bluetooth or ANT+ heart rate | Put it on, then look for sensors. One with both may be listed twice, so add either |

## ANT+

Repboard uses Garmin's own [ANT+ library and services](https://github.com/ant-wireless/ANT-Android-SDKs), which hold the ANT+ network key. You need:

1. **A radio.** Some phones have one inside. Any other phone, and any Google TV with a USB port, needs an ANT+ USB stick, plus a USB-C (OTG) adapter if the stick does not fit.
2. **Garmin's free apps.** [ANT Radio Service](https://raw.githubusercontent.com/ant-wireless/ANT-Android-SDKs/master/ANT_Android_SDK/Services/Android_ANTRadioService_4-18-0.apk), [ANT+ Plugins Service](https://raw.githubusercontent.com/ant-wireless/ANT-Android-SDKs/master/ANT%2B_Android_SDK/Services/Android_AntPlusPlugins_3-9-0.apk) (Android 10 or newer) and, for a stick, [ANT USB Service](https://raw.githubusercontent.com/ant-wireless/ANT-Android-SDKs/master/ANT_Android_SDK/Services/Android_ANTUSBService_1-6-2.apk). **Settings, Heart rate, ANT+ sensors** shows which are missing and links to them. On a TV, install them the same way as Repboard.

Then tap **Add a heart rate sensor**. ANT+ and Bluetooth sensors share one list, and people can mix them. One radio usually follows up to eight sensors. Browsers cannot receive ANT+.

## PineTime

[InfiniTime](https://github.com/InfiniTimeOrg/InfiniTime) already shares heart rate over Bluetooth, so the watch needs no extra app or firmware.

1. Update the watch to InfiniTime 1.16, which added background heart rate.
2. On the watch open Settings, **Heartrate**, and choose **Cont**. Without it, heart rate stops when the screen turns off.
3. Open the **Heart rate** app on the watch and press **Start**.
4. In Repboard tap **Add a heart rate sensor**. Two watches appear as PineTime and the last four characters of their BLE MAC, which each watch shows under Settings, About.

A PineTime takes one connection at a time. Gadgetbridge on the same phone can stay connected, but disconnect the watch from any other phone or computer. If you press Stop on the watch, the ring keeps the last number for up to a minute.

## Install the watch app

It is for the first Pixel Watch and other Wear OS 3 or newer watches. You need a computer with [adb](https://developer.android.com/tools/adb), on the same Wi-Fi as the watch.

1. On the watch open Settings, System, About, Versions, and tap **Build number** seven times.
2. In Settings, Developer options, turn on **Wireless debugging** and choose **Pair new device**.
3. On the computer run `adb pair <address shown while pairing>` and type the code. Then run `adb connect <address on the Wireless debugging screen>` and `adb install repboard-watch.apk`.
4. Open Repboard on the watch and press **Start**. Four letters and digits at the top name the watch in the phone's list.

It reads the sensor directly, so a workout being recorded on the watch keeps going. It stops by itself after four hours.
