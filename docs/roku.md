# Roku

Repboard has a small channel for Roku TVs, sticks and boxes. The class plays on the TV with the coach, the clock, the pace bar and the buzzers, and your phone or computer chooses the workout.

![A lift in the Roku channel](screens/roku.png)

The channel is not in the Roku store yet, so you add it yourself, once. It takes about ten minutes.

## Which Rokus work

Every Roku that Roku still updates: all Roku TVs (TCL, Hisense, Philips, Sharp, onn. and others), Streaming Sticks, Express, Premiere, Ultra and Streambar, on 720p, 1080p and 4K screens. Models with 512 MB of memory get smaller and fewer pictures of the coach, so the clock keeps running smoothly.

| Roku | Repboard |
| --- | --- |
| Models that Roku still updates | Made for these |
| 2400X, 2450X, 2500X, 2700X, 2710X, 2720X, 3000X, 3050X, 3100X, 3400X, 3420X, 3500X, 4400X and the 8K TV E000X | May work. Roku no longer updates them, and Repboard is not tested on their old software |
| N1000, N1050, N1100, N1101, 2000C, 2050X, 2050N, 2100X, 2100N | Cannot run it. Their software stopped at version 3.1, which lacks what the channel is built with |

The model number is under **Settings, System, About** on the Roku. The list follows [Roku's hardware page](https://developer.roku.com/dev/docs/hardware). So far the channel has run in a Roku simulator, as a 720p TV with 512 MB and as a 1080p player, and not on a real Roku.

## Add the channel

1. On the Roku remote press **Home three times, Up twice, Right, Left, Right, Left, Right**. The developer settings open.
2. Choose **Enable installer and restart**, accept the agreement and set a password. Write down the address that starts with `http://`, for example `http://192.0.2.25`. The Roku restarts.
3. Download `repboard-roku.zip` to a computer or phone on the same Wi-Fi. Do not unpack it.
4. Open the Roku's address in a browser. The user name is `rokudev` and the password is the one you set.
5. Choose **Upload**, pick the zip file, then **Install**. Repboard opens on the TV.

A Roku holds one channel that was added this way. Adding another replaces it. To update Repboard, upload the newer zip.

Source: [Roku's developer setup guide](https://developer.roku.com/dev/docs/developer-setup).

## Start a workout

1. Put the Roku and the phone or computer on the same Wi-Fi.
2. In the Repboard app for Android, Windows, Mac or Linux, tap **TV** and choose your Roku. The channel opens by itself.
3. Start a workout.

| Roku remote | Does |
| --- | --- |
| OK or play | Pause and go on |
| Right or left | Next or previous part |
| Down | Skips the warm-up or cool-down |
| Back | Ends the workout |

Keep Repboard open on the phone for the first minute, while the coach pictures move to the Roku. The clock runs on the Roku after that.

## What is different from Google TV

- The coach is a series of pictures instead of live 3D, because Roku apps cannot draw the 3D coach.
- Heart rates show as numbers instead of rings.
- Buzzers are the built-in ones. Your own sounds and spoken tips stay on the phone.
- The Roku cannot build a workout alone. It needs the phone or computer.

## If the Roku does not appear or open

- Check that both are on the same Wi-Fi, not a guest network.
- If the app says it cannot open the channel, open Repboard on the Roku first, then choose it again in the app.
- On the Roku, look under **Settings, System, Advanced system settings, Control by mobile apps**, and allow access.

## Without the channel

Most Rokus can show an Android phone or Windows screen with [screen mirroring](https://support.roku.com/en-au/article/208754928), and many show an iPhone with AirPlay.
