#!/usr/bin/env bash
# Checks the access rules of the migration against a throwaway local Postgres.
# Needs the Postgres server programs (initdb, pg_ctl) and, when run as root, a "postgres" system user.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
bin="$(dirname "$(command -v initdb || ls -d /usr/lib/postgresql/*/bin/initdb | tail -1)")"
work="$(mktemp -d)"
port="${RM_TEST_PORT:-54329}"
cp "$here/stubs.sql" "$here/rules.test.sql" "$here"/../migrations/*.sql "$work/"
chmod -R a+rX "$work"

as_pg() { if [ "$(id -u)" = 0 ]; then chown -R postgres "$work"; su postgres -c "$1"; else bash -c "$1"; fi; }
stop() { as_pg "'$bin/pg_ctl' -D '$work/data' -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$work"; }
trap stop EXIT

as_pg "'$bin/initdb' -D '$work/data' -A trust -U postgres >/dev/null"
as_pg "'$bin/pg_ctl' -D '$work/data' -o '-p $port -c listen_addresses= -k $work' -w start >/dev/null"
run() { as_pg "'$bin/psql' -h '$work' -p $port -U postgres -v ON_ERROR_STOP=1 -q -f '$1' postgres"; }
run "$work/stubs.sql"
for f in "$work"/2*.sql; do run "$f"; done
run "$work/rules.test.sql" 2>&1 | grep -E "ok   |TEST FAILED|ERROR|ALL RULES HOLD" || true
