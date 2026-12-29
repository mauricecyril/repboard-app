# On the TV

## On the TV alone

Open Repboard on your Google TV and use the remote. OK pauses, left and right move between intervals, down skips the warm-up, and Back ends the workout.

## With a phone or computer as the remote

1. Open Repboard on the TV and on the phone or computer, on the same Wi-Fi.
2. Tap **TV** and choose your TV.
3. Start a workout. It plays on the TV.

The TV keeps the clock, so the phone can sleep. Keep the phone's screen on if it is also passing heart rates to the TV. Your own sounds are sent along.

## A computer as the TV

On Windows, Mac or Linux, open **TV** and choose **Turn on TV mode**, or press Ctrl+T. The screen goes full screen and your phone can find the computer. Ctrl+T comes back. To start in this mode, run Repboard with `--tv`.

With two displays, **Open the TV screen on a second display** shows the class there while the first one stays the remote.

## Roku

Roku has its own small channel. Add it once, then your phone or computer finds the Roku like any other TV. See [Roku](roku.md).

## Older Chromecast without apps

Google requires a registered receiver page:

1. Run `npm run build` and host the `dist` folder on any HTTPS site.
2. Register at the [Google Cast SDK Developer Console](https://cast.google.com/publish) (Google charges a one-time $5 fee) and add a **Custom Receiver** with the address `https://your-site/?tv=1`.
3. While the app is unpublished, add your Chromecast's serial number as a test device and restart it.
4. On the phone, tap **TV**, open **Older Chromecast** and enter the app ID.

## Anything else

Use **Mirror this phone** on Android, or AirPlay mirroring from an iPhone. In desktop Chrome, the hosted site can cast without an app ID.

## If the TV does not appear

- Check that both devices are on the same Wi-Fi, not a guest network. Guest networks and some mesh routers keep devices apart.
- Keep Repboard open on the TV.
- On a computer, allow Repboard through the firewall on private networks.
