# Host Repboard yourself

Repboard runs in any browser from a folder of files. There is no database, no account system and nothing to configure inside it. `repboard-selfhost.zip` holds the finished site, so you don't need to build anything.

Repboard is unsupported, made with AI help, and comes with no warranty. See `DISCLAIMER.md`.

## Start it with Docker

You need Docker with Compose. Unpack the zip, open a terminal in the folder and run:

```sh
cp env.example .env
docker compose up -d
```

Open `http://your-server:8080`. That is enough to try it, but use HTTPS for real workouts.

## Turn on HTTPS

Browsers switch some features off on plain HTTP, except on the server itself at `localhost`:

| | HTTPS | Plain HTTP |
| --- | --- | --- |
| Workouts, plans, journal, food, summaries, PDF | Yes | Yes |
| Screen stays on during a workout | Yes | No |
| Works offline after the first visit | Yes | No |
| Bluetooth heart rate (Chrome and Edge, not iPhone or iPad) | Yes | No |
| Reminders while the page is open | Yes | No |
| Recording your own sounds | Yes | No |
| Casting from desktop Chrome | Yes | No |

**With your own domain.** Point the domain at your server, let ports 80 and 443 through, and put this in `.env`:

```sh
REPBOARD_ADDRESS=repboard.example.com
HTTP_PORT=80
HTTPS_PORT=443
```

Run `docker compose up -d` again. The certificate is made and renewed for you.

**Only on your home network.** Use a name ending in `.local`, `.home.arpa` or `.internal` that your devices can already find:

```sh
REPBOARD_ADDRESS=https://myserver.local
HTTP_PORT=80
HTTPS_PORT=443
```

The server makes its own certificate, which each phone and computer must trust once. Copy it out with the command below, then install `root.crt` as a trusted certificate on each device.

```sh
docker compose cp repboard:/data/caddy/pki/authorities/local/root.crt .
```

**Behind a proxy you already have.** Keep `REPBOARD_ADDRESS=:80` and point your proxy or tunnel at port 8080. It works on its own domain or in a subfolder, as long as the proxy removes the subfolder from the path and the address ends in `/`.

## Without Docker

Put the contents of `site` on any web server or static hosting service. All paths are relative, so a subfolder works. `nginx.conf` is a ready example for nginx. For a quick look on one computer:

```sh
cd site
python3 -m http.server 8080
```

## Where your data is

- **In each person's browser, on their own device.** The server only hands out the app's files. Workouts, health records and settings are never sent to it, so whoever runs the server can't see them.
- **Phones and computers don't share data with each other here.** Automatic sync needs the Android or desktop app. To move, use **Settings, Your data, Back up everything** and restore the file on the other device. The same file opens in every version of Repboard.
- **Clearing the browser's data deletes your records.** So does private browsing. On an iPhone or iPad, choose **Add to Home Screen** first, because Safari can remove the data of a site you haven't opened for a while. Make a backup now and then.
- **A new address starts empty.** Data belongs to the exact address, including `http` or `https` and the port. Turn on HTTPS before you start logging, or make a backup before you change the address.

The one outside request is a barcode lookup, which sends the number to Open Food Facts when you ask for it. On the page used for older Chromecasts, Google's Cast code also loads.

There is no login. Anyone who can open the address can use the app, but they start with their own empty copy. If you want only certain people to open it, add a login in your proxy.

## What a browser can't do

These need the [Android or desktop app](install.md):

- Finding and controlling a TV or Roku that runs Repboard
- Automatic sync between devices
- ANT+ sensors, and Bluetooth sensors on iPhone and iPad
- openScale and Health Connect directly (import CSV files instead)
- Reminders while the page is closed

To use a bigger screen from a computer, tap **TV** and choose **Open the TV screen in a new window**, then move that window to the second display. A TV with its own browser, or a computer connected to one, can open the address with `?tvapp=1` at the end for the large-screen layout. That screen keeps its own profiles and journal.

## Update

Make a backup first. Then replace the `site` folder with the one from the new zip. Open pages pick it up the next time they load. Your records stay, as long as the address is the same.

## Build the package from source

```sh
npm ci
npm run selfhost
```

The zip is in `dist-selfhost`. To build and run your own image instead, use `docker build -f selfhost/Dockerfile -t repboard .` from the top folder of the source.

The app is under GPL 3 with an exception. If you give copies to others, or let them download it from your server, offer them the source too. The licenses are also at `/licenses.txt` on your site.
