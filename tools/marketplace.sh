#!/bin/sh
# Writes the marketplace of the development stack: the official plugins that tools/stack.sh
# built, and "mock" 9.0.0, that somebody else publishes. It runs in the image of the
# gateway: tools/marketplace.sh <folder> <signing key> <folder of the official plugins>
set -eu
market=$1
key=$2
official=$3

rm -rf "$market"
mkdir -p "$market"

pack() { # FOLDER [PLATFORM]
  soaigctl plugin pack --key "$key" --output "$market" --url https://example.com --platform "${2:-any}" "$1"
}

packages() { # FOLDER: a program needs a package for each platform, and only the one of this computer runs
  if [ ! -d "$1/bin" ]; then
    pack "$1"
    return
  fi
  case $(uname -m) in
    x86_64) here=amd64 other=arm64 ;;
    *) here=arm64 other=amd64 ;;
  esac
  name=$(field "$1" name)
  cp -r "$1" "$market/$name"
  # Another content: the control plane finds a package by its hash.
  echo "another platform" > "$market/$name/licenses.txt"
  echo "$(pack "$1" linux/$here), $(pack "$market/$name" linux/$other)"
}

field() { # FOLDER KEY
  sed -n "s/^$2: *//p" "$1/plugin.yaml"
}

entry() { # FOLDER
  cat <<EOF
{ "name": "$(field "$1" name)", "summary": "$(field "$1" summary)", "category": "$(field "$1" category)",
  "author": "Soaig", "license": "Apache-2.0", "repository": "https://github.com/soaig-org/soaig-marketplace",
  "versions": [{"version": "$(field "$1" version)", "soaig": ">=0.6.0",
    "commit": "$(cat "$official/.commit")", "path": "plugins/$(field "$1" name)", "packages": [$(packages "$1")]}] },
EOF
}

cp -r /opt/soaig/plugins/mock "$market/mock"
sed -i 's/^version: .*/version: 9.0.0/' "$market/mock/plugin.yaml"
sed -i 's/version = "[^"]*"/version = "9.0.0"/' "$market/mock/handler.lua"
package=$(pack "$market/mock")
{
  echo '{"format": "soaig-marketplace/v1", "plugins": ['
  for folder in "$official"/*; do entry "$folder"; done
  cat <<EOF
{
  "name": "mock", "summary": "Answers itself, without the service.",
  "description": "It is only an example, for the development of the portal.", "issues": "https://example.com/issues",
  "logo": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M4 4h16v16H4z' fill='#ff9f45'/></svg>",
  "category": "traffic",
  "author": "Example", "license": "Apache-2.0", "repository": "https://github.com/example/mock",
  "versions": [
    {"version": "9.0.0", "soaig": ">=0.6.0", "packages": [$package]},
    {"version": "8.0.0", "soaig": ">=0.6.0", "withdrawn": "It is only an example.", "packages": [$package]}
  ]
}]}
EOF
} > "$market/marketplace.json"
