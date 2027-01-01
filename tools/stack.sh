#!/bin/sh
# Starts a control plane and a gateway to develop and test the portal, or runs
# another command of Docker Compose on them: tools/stack.sh down --volumes
set -eu
cd "$(dirname "$0")/.."

random() { od -An -tx1 -N24 /dev/urandom | tr -d ' \n'; }

# Local secrets, never committed.
if [ ! -f .env ]; then
  (
    umask 077
    printf 'SOAIG_ADMIN_TOKEN=%s\nSOAIG_POSTGRES_PASSWORD=%s\n' "$(random)" "$(random)" > .env
  )
fi

if [ $# -gt 0 ]; then
  exec docker compose "$@"
fi

# The official plugins that the image of the gateway does not hold. Four of them have a
# program, a library or a database, that their repository builds.
commit=bd7228b78f4aa0dc2e5e55b20bd64095439d5fd6
marketplace="https://github.com/soaig-org/soaig-marketplace.git#$commit"
if [ "$(cat .plugins/.commit 2> /dev/null)" != "$commit" ]; then
  rm -rf .plugins
  printf 'FROM scratch\nCOPY plugins /\n' | docker build --quiet --file - --output .plugins "$marketplace"
  for plugin in compression data-mapper geoip waf; do
    rm -r ".plugins/$plugin"
    docker build --quiet --file docker/packages.Dockerfile --target "package-$plugin" --output ".plugins/$plugin" "$marketplace"
  done
  echo "$commit" > .plugins/.commit
fi

docker compose up --detach --wait
token=$(sed -n 's/^SOAIG_ADMIN_TOKEN=//p' .env)
# The tests sign in with a password alone, and choose a second factor when they need one.
curl --silent --show-error --fail-with-body --output /dev/null --request PUT --header "Authorization: Bearer $token" \
  --data '{"methods":[]}' http://127.0.0.1:8001/v1/second-factor
for folder in .plugins/*; do
  curl --silent --show-error --fail-with-body --output /dev/null --request PUT --header "Authorization: Bearer $token" \
    --data '{}' "http://127.0.0.1:8001/v1/installed-plugins/${folder#.plugins/}"
done
echo "The control plane runs. Token of the administrator: SOAIG_ADMIN_TOKEN in .env"
