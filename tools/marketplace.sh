#!/bin/sh
# Writes a marketplace with one plugin, "mock" 9.0.0, for the development stack. It runs in
# the image of the gateway: tools/marketplace.sh <folder> <signing key>
set -eu
market=$1
key=$2

[ ! -f "$market/marketplace.json" ] || exit 0
mkdir -p "$market"
cp -r /opt/soaig/plugins/mock "$market/mock"
sed -i 's/^version: .*/version: 9.0.0/' "$market/mock/plugin.yaml"
sed -i 's/version = "[^"]*"/version = "9.0.0"/' "$market/mock/handler.lua"
package=$(soaigctl plugin pack --key "$key" --output "$market" --url https://example.com "$market/mock")
cat > "$market/marketplace.json" <<EOF
{"format": "soaig-marketplace/v1", "plugins": [{
  "name": "mock", "summary": "Answers itself, without the service.", "category": "traffic",
  "author": "Example", "license": "Apache-2.0", "repository": "https://github.com/example/mock",
  "versions": [
    {"version": "9.0.0", "soaig": ">=0.6.0", "packages": [$package]},
    {"version": "8.0.0", "soaig": ">=0.6.0", "withdrawn": "It is only an example.", "packages": [$package]}
  ]
}]}
EOF
