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
docker compose up --detach --wait
echo "The control plane runs. Token of the administrator: SOAIG_ADMIN_TOKEN in .env"
