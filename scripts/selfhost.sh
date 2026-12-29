#!/bin/sh
# Makes dist-selfhost/repboard-selfhost.zip: the built site with a Docker setup and a guide. Run "npm run build" first.
set -e
out=dist-selfhost/repboard-selfhost
rm -rf dist-selfhost; mkdir -p "$out"
cp -r dist "$out/site"
cp selfhost/compose.yaml selfhost/Caddyfile selfhost/nginx.conf selfhost/env.example "$out/"
cp docs/selfhost.md "$out/README.md"
cp LICENSE LICENSE-EXCEPTION.md THIRD-PARTY-NOTICES.md DISCLAIMER.md "$out/"
cd dist-selfhost && zip -qr repboard-selfhost.zip repboard-selfhost
