# License

Repboard, Copyright (C) 2026 the Repboard authors.

Repboard is free software: you can redistribute it and/or modify it under the terms of the [GNU General Public License, version 3](LICENSE), as published by the Free Software Foundation, with the additional permission below. It is distributed in the hope that it will be useful, but WITHOUT ANY WARRANTY, without even the implied warranty of MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.

SPDX-License-Identifier: GPL-3.0-only, with the additional permission below

## Additional permission under GNU GPL version 3, section 7

If you modify Repboard, or any covered work, by linking or combining it with any of the libraries below (or a modified version of them), containing parts covered by the terms of their licenses, the Repboard authors grant you additional permission to convey the resulting work. Corresponding Source for a non-source form of such a combination shall not include the source code for the parts of these libraries.

- The Google Cast SDK and the Google Play services libraries it depends on, for sending to a Chromecast.
- The Google Cast web receiver framework, for a page that runs on a Chromecast.
- The ANT+ Android plugin library (`android/app/libs/antpluginlib_3-9-0.aar`), under the [ANT+ Shared Source License](android/app/libs/antpluginlib-LICENSE.txt), for ANT+ heart rate sensors.

You may remove this permission from your own copy, as section 7 allows. To build without these libraries, remove `CastLink.kt` and `Ant.kt` with their uses in `Bridge.kt` and `Pulse.kt`, and the matching lines in `android/app/build.gradle.kts`. The phone's own link to a TV that runs Repboard does not use them.

## What is not under this license

Libraries, fonts and data made by others keep their own terms, which all allow use in a GPL 3 work or are covered above. See [third-party notices](THIRD-PARTY-NOTICES.md) and [assets](docs/assets.md).
