---
title: "15 Useful Bash Script Examples (and How to Write and Run Your Own)"
description: "What a bash script is, how to write and run one, and fifteen copy-paste bash script examples drawn from GitHub's script collections, plus the production scripts those collections almost never include and how to schedule them with retries and alerts."
metaTitle: "15 Useful Bash Script Examples + How to Write and Run One"
metaDescription: "Copy-paste bash script examples for disk checks, backups, URL monitoring, and cleanup, a cheat sheet, and how to run bash scripts on a schedule with alerts."
tag: "infrastructure"
date: 2026-12-01
slug: "bash-script-examples"
faq:
  - question: "What is a bash script?"
    answer: "A bash script is a plain text file of shell commands that the bash shell runs from top to bottom, as if you had typed them in a terminal. It usually starts with a shebang line such as #!/usr/bin/env bash, ends in .sh by convention, and is used to automate system tasks like backups, health checks, file cleanup, and deployments."
  - question: "How do I run a bash script?"
    answer: "Make the file executable with chmod +x script.sh, then run it with ./script.sh from its directory. You can also run it without the execute bit by passing it to the interpreter: bash script.sh. Arguments go after the script name and are available inside it as $1, $2, and so on."
  - question: "What are the most common bash scripts?"
    answer: "In the 11 most-starred general-purpose collections of bash scripts on GitHub, the use cases that appear in the most repositories are file cleanup and renaming, network and port checks, backups, website and URL checks, disk space checks, server health reports (CPU, memory, processes), media conversion, and API lookups such as weather or exchange rates."
  - question: "Should I use bash or Python for automation?"
    answer: "Use bash when the job is mostly running other commands: moving files, calling CLIs like tar, rsync, git, or pg_dump, and checking exit codes. Use Python when the job needs data structures, JSON or CSV processing beyond a few fields, error handling with many branches, or a library such as an API client. Many teams use both, with bash gluing together tools and Python handling the logic."
  - question: "How do I run a bash script automatically every day?"
    answer: "On a single Linux machine, add a line to your crontab with crontab -e, for example 0 2 * * * /opt/scripts/backup.sh. Cron gives you no retries, no alerts, and no central log, so for scripts that matter, run them from an orchestrator such as Kestra, which adds schedules, event triggers, retries, logs for every run, and alerts on failure."
  - question: "Can Kestra run my existing bash scripts?"
    answer: "Yes. Kestra runs bash inline in a flow or from .sh files stored as namespace files or synced from Git, inside a container with the tools the script needs. For scripts that must run on a specific server, the SSH Command task runs them in place over SSH. In both cases Kestra adds scheduling, retries, logs, and failure alerts without changing the script."
---

> **TL;DR** — Fifteen bash script examples you can copy and run unattended. Ten cover the jobs that GitHub's bash script collections automate most often: disk and server checks, backups, URL checks, file cleanup. Five cover what those collections almost never do: alert on failure, retry, prevent overlapping runs, back up a database, and run a command on many servers. The page starts with what a bash script is and how to write one, includes a cheat sheet, and ends with how to run any of these scripts on a schedule with retries and alerts.

Bash is usually the first automation on a server. Someone runs the same five commands every Monday, pastes them into a file, adds a crontab line, and the file becomes part of production without anyone deciding it should.

Every script on this page is written for that second life: it takes arguments instead of prompting, prints what it did, and exits with a non-zero status when something is wrong, so whatever runs it can tell success from failure. Each one was run on Linux before publication. Commands beyond the standard GNU tools are noted per script.

## What is a bash script?

A bash script is a plain text file of shell commands that the bash shell runs from top to bottom, exactly as if you had typed them in a terminal. Bash (the Bourne Again SHell) is the default shell on most Linux distributions and is available on macOS, where the default interactive shell is now zsh, and on Windows through WSL.

A minimal script looks like this:

```bash
#!/usr/bin/env bash
# Stop on errors, unset variables, and failed pipes
set -euo pipefail

name="${1:-world}"
echo "Hello, ${name}!"
```

- The first line, the **shebang**, tells the system which interpreter runs the file. `#!/usr/bin/env bash` finds bash wherever it is installed, which is more portable than hard-coding `/bin/bash`.
- `set -euo pipefail` makes the script stop on the first failed command (`-e`), on any unset variable (`-u`), and when any command in a pipeline fails rather than only the last one (`pipefail`). Without it, bash keeps going after errors, which is how a backup script reports success after `tar` failed.
- `${1:-world}` is the first argument, with `world` as the default when none is given.

The `.sh` extension is only a convention. What decides the interpreter is the shebang, or the command you use to run the file. A `.sh` file with `#!/bin/sh` runs in a POSIX shell, which on Debian and Ubuntu is dash rather than bash, so bash-only syntax such as `[[ ]]` or arrays fails there.

Bash is the right tool when the job is mostly running other programs: `tar`, `rsync`, `curl`, `git`, `pg_dump`, `ssh`. Once a script needs real data structures, JSON beyond a few fields, or many error branches, Python is easier to maintain. The [Python automation scripts](/resources/data/python-automation-scripts) page covers that side.

## How to write a bash script

1. Create a file and open it in any editor: `nano backup.sh`.
2. Start with the shebang and `set -euo pipefail`, as above.
3. Read inputs from arguments (`$1`, `$2`) or environment variables instead of interactive `read` prompts, so the script can run unattended.
4. Quote every variable (`"$dir"`, not `$dir`), so paths with spaces do not split into several arguments.
5. Exit with `exit 1` (or any non-zero code) when the script fails, and `exit 0` when it succeeds.
6. Check it with [ShellCheck](https://www.shellcheck.net/), a linter that catches unquoted variables, typos in conditions, and most of the classic bash traps before they reach a server.

Running the script is covered at the end of this page, from the terminal to cron to an orchestrator.

## What people automate with bash, according to GitHub

To pick the scripts, we looked at what the 11 most-starred general-purpose collections of bash scripts on GitHub ([listed at the end of this page](#the-best-github-repositories-of-bash-scripts)) actually contain: about 2,270 scripts, sorted by use case from their file and folder names. General-purpose means a collection of independent scripts, not a single tool, a tutorial, or a set of scripts for one product. One repository, DevOps-Bash-tools, holds 1,498 of the scripts, so the table counts how many repositories cover each use case, not only how many scripts.

| Use case | Found in (of 11 repos) | Scripts |
|---|---|---|
| File cleanup, renaming, and organizing | 9 | 118 |
| Network and port checks | 9 | 73 |
| Backups and archives | 7 | 50 |
| Website and URL checks | 7 | 42 |
| Image, audio, and video conversion | 6 | 81 |
| CPU, memory, and process reports | 6 | 39 |
| Disk space and large files | 6 | 38 |
| Weather, currency, and stock lookups | 6 | 13 |
| Package installs and system updates | 5 | 280 |
| Docker and Kubernetes | 5 | 141 |
| Git and GitHub helpers | 4 | 252 |
| Encryption and passwords | 4 | 57 |
| Logs (search, rotate, parse) | 4 | 28 |
| SSL certificates | 4 | 20 |
| Remote servers (SSH, SFTP, FTP) | 3 | 45 |
| Email and chat notifications | 2 | 5 |
| Databases and SQL | 1 | 48 |

The counts are approximate, since a file name does not always say what a script does, but the pattern is clear: bash collections are about running machines. Network checks, cleanup, backups, and disk and server health each appear in six to nine of the eleven repositories.

Names only tell half the story, so we also read the code. The scripts are written for someone watching the terminal:

- Of the 206 scripts that check something (disk space, CPU, URLs, ports, certificates), **7 send an email** when the check fails, and none posts to Slack or another chat tool. The rest print a warning that nobody sees when the script runs at 3 a.m.
- Across all 2,267 scripts, **one** uses `flock` to stop two runs from overlapping, and **none** calls `pg_dump` or `mysqldump`: the only database backups go through Google Cloud SQL's export command.
- DevOps-Bash-tools turns on `set -e` in 99% of its scripts. In the other ten repositories, **8%** do, so most of their scripts keep going after a command fails.

The most-starred single-script repositories on GitHub point the same way. Among projects that describe themselves as a bash or shell script, the leaders are installers ([nvm](https://github.com/nvm-sh/nvm), 96k stars), certificate renewal ([acme.sh](https://github.com/acmesh-official/acme.sh), 48k), waiting for a service to come up ([wait-for-it](https://github.com/vishnubob/wait-for-it), 9.8k), and server benchmarks and audits ([yabs](https://github.com/masonr/yet-another-bench-script), 6.9k; [vps-audit](https://github.com/nuver-labs/vps-audit), 3.3k).

So this page has two parts: the ten most common use cases, written to run unattended, then five scripts that close the gaps above. Learning exercises (factorials, prime numbers, menus) and one-off desktop tools are left out.

## 10 useful bash script examples

### 1. Warn when a disk is almost full

Disk space checks appear in 6 of the 11 collections, and a full disk is still one of the most common causes of a failed nightly job. This script checks every real filesystem and exits with status 1 if any is above the threshold.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./disk-usage-alert.sh [threshold_percent]
threshold="${1:-80}"
status=0

# -P keeps one line per filesystem; skip the header and pseudo filesystems
while read -r fs size used avail pct mount; do
  usage="${pct%\%}"
  if (( usage >= threshold )); then
    echo "WARNING: ${mount} is ${usage}% full (${avail} free on ${fs})"
    status=1
  else
    echo "OK: ${mount} is ${usage}% full"
  fi
done < <(df -P -h -x tmpfs -x devtmpfs -x overlay -x squashfs | tail -n +2)

exit "$status"
```

`df -P` keeps each filesystem on one line, so the output is safe to parse, and `-x` skips the pseudo filesystems that are always 100% full. Run it hourly and alert on a non-zero exit: the scheduling section below runs it across several servers over SSH.

### 2. Print a server health snapshot

Six collections have a CPU, memory, or process report. This one reads load and memory from `/proc`, which every Linux kernel exposes, so it needs no extra tools.

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "Host:    $(hostname)"
echo "Uptime: $(uptime -p 2>/dev/null || uptime)"
echo "Load:    $(cut -d ' ' -f 1-3 /proc/loadavg) (1, 5, 15 min) on $(nproc) CPUs"

# Memory in MiB from /proc/meminfo, which every Linux kernel exposes
total=$(awk '/^MemTotal/ {print int($2/1024)}' /proc/meminfo)
available=$(awk '/^MemAvailable/ {print int($2/1024)}' /proc/meminfo)
echo "Memory:  $(( total - available )) MiB used of ${total} MiB"

echo
echo "Top 5 processes by CPU:"
ps -eo pid,comm,%cpu,%mem --sort=-%cpu | awk 'NR <= 6'

echo
echo "Top 5 processes by memory:"
ps -eo pid,comm,%cpu,%mem --sort=-%mem | awk 'NR <= 6'
```

`MemAvailable` is the number to watch, not free memory: Linux uses spare RAM for disk cache and releases it when programs need it, so "free" is low on a healthy server.

### 3. Back up a directory to a dated archive

Backups appear in 7 of the 11 collections, but most stop at `tar`. This version names each archive with a timestamp and deletes archives older than the retention window, so the backup folder does not fill the disk that script 1 is watching.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./backup-dir.sh <source_dir> <backup_dir> [days_to_keep]
src="${1:?source directory required}"
dest="${2:?backup directory required}"
keep_days="${3:-14}"

mkdir -p "$dest"
archive="${dest}/$(basename "$src")-$(date +%Y%m%d-%H%M%S).tar.gz"

# -C keeps paths relative, so the archive restores anywhere
tar -czf "$archive" -C "$(dirname "$src")" "$(basename "$src")"
echo "Created ${archive} ($(du -h "$archive" | cut -f1))"

# Delete archives of this directory older than the retention window
find "$dest" -maxdepth 1 -name "$(basename "$src")-*.tar.gz" -mtime +"$keep_days" -print -delete
```

`-C` stores paths relative to the parent directory, so the archive restores to any location. Copy the archives to another machine or to object storage: a backup on the same disk as the data does not survive the disk.

### 4. Check that websites respond

URL checks appear in 7 of the 11 collections. This one reports the HTTP status and response time of each URL and exits with status 1 if any is down.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./check-urls.sh https://example.com https://kestra.io
urls=("${@:-https://kestra.io}")
failed=0

for url in "${urls[@]}"; do
  # -w prints the status code and total time; a network error yields 000
  result=$(curl -s -o /dev/null -L --max-time 10 \
    -w '%{http_code} %{time_total}' "$url" || true)
  code="${result%% *}"
  seconds="${result##* }"
  if [[ "$code" =~ ^2|^3 ]]; then
    echo "UP    ${code} ${seconds}s ${url}"
  else
    echo "DOWN  ${code} ${seconds}s ${url}"
    failed=$((failed + 1))
  fi
done

(( failed == 0 )) || { echo "${failed} URL(s) down"; exit 1; }
```

`curl -w` prints the status code and total time without parsing the page. A DNS failure or timeout returns `000`, which the check counts as down. This is the script that the scheduling section turns into a monitored job.

### 5. Wait for a host and port to accept connections

Network checks are in 9 of the 11 collections, and waiting for a dependency is the most useful of them: start a service, then wait until its port is open before running migrations or tests.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./wait-for-port.sh <host> <port> [timeout_seconds]
host="${1:?host required}"
port="${2:?port required}"
timeout="${3:-60}"

start=$SECONDS
# /dev/tcp is a bash built-in: no netcat needed
until (exec 3<>"/dev/tcp/${host}/${port}") 2>/dev/null; do
  if (( SECONDS - start >= timeout )); then
    echo "Timed out after ${timeout}s waiting for ${host}:${port}"
    exit 1
  fi
  sleep 2
done
echo "${host}:${port} is accepting connections after $(( SECONDS - start ))s"
```

`/dev/tcp/host/port` is a bash feature, not a real file: opening it makes a TCP connection, so the script needs neither `nc` nor `telnet`. The single-script tool [wait-for-it](https://github.com/vishnubob/wait-for-it) does the same thing with more options.

### 6. Delete files older than N days

Cleanup is the most widespread category, in 9 of the 11 collections. This script lists what it would delete by default and only deletes with an explicit `--delete` flag.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./clean-old-files.sh <directory> [days] [--delete]
dir="${1:?directory required}"
days="${2:-30}"
mode="${3:-}"

# Dry run by default: list what would go before deleting anything
if [[ "$mode" == "--delete" ]]; then
  count=$(find "$dir" -type f -mtime +"$days" -print -delete | wc -l)
  echo "Deleted ${count} file(s) older than ${days} days from ${dir}"
else
  find "$dir" -type f -mtime +"$days" -print
  echo "Dry run: pass --delete to remove the files above"
fi
```

The dry run is the point. A typo in the directory argument of a cleanup script deletes the wrong files, so run it once without `--delete` and check the list before scheduling it.

### 7. Find the largest files and directories

When script 1 fires, this is the next step: what is using the space.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./find-large-files.sh [directory] [count]
dir="${1:-.}"
count="${2:-10}"
[[ -d "$dir" ]] || { echo "No such directory: ${dir}" >&2; exit 1; }

# awk 'NR <= n' instead of head: head exits early, and with pipefail
# the SIGPIPE it sends to sort would fail the whole script (exit 141).
# find and du exit 1 on any unreadable entry: || true keeps their output.
echo "Largest files in ${dir}:"
{ find "$dir" -xdev -type f -printf '%s\t%p\n' 2>/dev/null || true; } \
  | sort -rn | awk -v n="$count" 'NR <= n' \
  | numfmt --field=1 --to=iec --suffix=B

echo
echo "Largest directories in ${dir}:"
{ du -xh --max-depth=1 "$dir" 2>/dev/null || true; } \
  | sort -rh | awk -v n="$count" 'NR <= n'
```

`-xdev` stays on one filesystem, so a check of `/` does not wander into mounted network drives. The comment about `awk` matters in any script with `pipefail`: `head` closes the pipe as soon as it has enough lines, the command before it is killed by SIGPIPE, and the whole script exits with status 141 even though the output was correct. The same goes for `find` and `du`: run as a normal user on `/`, they hit directories they cannot read and exit with status 1, so without `|| true` the script would stop before the directory list.

### 8. Resize images in bulk

Media conversion appears in 6 of the 11 collections, mostly as wrappers around ImageMagick and FFmpeg. This one shrinks every image in a folder to a maximum width.

Requires: ImageMagick.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./resize-images.sh <input_dir> <output_dir> [max_width]
# Requires ImageMagick (the magick or convert command)
in_dir="${1:?input directory required}"
out_dir="${2:?output directory required}"
max_width="${3:-1200}"

if command -v magick >/dev/null; then im=(magick); else im=(convert); fi
mkdir -p "$out_dir"
shopt -s nullglob nocaseglob

for img in "$in_dir"/*.{jpg,jpeg,png,webp}; do
  # The ">" flag only shrinks images wider than max_width
  "${im[@]}" "$img" -resize "${max_width}x>" -strip -quality 85 \
    "$out_dir/$(basename "$img")"
  echo "Resized $(basename "$img")"
done
```

`-resize 1200x>` only shrinks images wider than 1,200 pixels and leaves smaller ones alone, and `-strip` removes metadata such as GPS coordinates from photos. `nocaseglob` matches `.JPG` as well as `.jpg`.

### 9. Fetch exchange rates from an API

Six collections call a public API for weather, currency, or stock prices. The pattern is the same for any JSON API: `curl` fetches, `jq` extracts. This one reads European Central Bank reference rates from the free [Frankfurter API](https://frankfurter.dev/).

Requires: `curl`, `jq`.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./exchange-rates.sh [base] [symbols]
# Requires curl and jq. Rates come from the European Central Bank via Frankfurter.
base="${1:-USD}"
symbols="${2:-EUR,GBP,JPY}"

curl -sf --max-time 10 \
  "https://api.frankfurter.dev/v1/latest?base=${base}&symbols=${symbols}" \
  | jq -r '"Rates on \(.date) for 1 \(.base):",
           (.rates | to_entries[] | "  \(.key): \(.value)")'
```

`curl -f` turns HTTP errors into a non-zero exit, so with `pipefail` a failed request fails the script instead of passing an error page to `jq`.

### 10. Pull every Git repository in a folder

Git helpers appear in 4 of the 11 collections and account for 252 scripts. This one updates every repository under a folder and reports the ones that could not be updated.

Requires: `git`.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./git-pull-all.sh [parent_dir]
parent="${1:-.}"
failed=()

for repo in "$parent"/*/; do
  [[ -d "$repo/.git" ]] || continue
  name=$(basename "$repo")
  # --ff-only never creates merge commits or touches local changes
  if output=$(git -C "$repo" pull --ff-only --quiet 2>&1); then
    echo "OK      ${name} ($(git -C "$repo" rev-parse --abbrev-ref HEAD))"
  else
    echo "FAILED  ${name}: ${output}"
    failed+=("$name")
  fi
done

(( ${#failed[@]} == 0 )) || exit 1
```

`--ff-only` refuses to create merge commits, so a repository with local changes or a diverged branch is reported as failed rather than silently merged.

## 5 production scripts the collections rarely include

The ten scripts above detect problems. The five below handle what happens next: telling someone, retrying, not running twice, and covering the database and the other servers.

### 11. Alert Slack when any command fails

Only 7 of the 206 check scripts in the collections send an alert, all by email. This wrapper runs any command and posts to a Slack incoming webhook only when the command fails, with the last lines of its output.

Requires: `curl`, `jq`.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: SLACK_WEBHOOK_URL=... ./notify-slack.sh <command> [args...]
# Runs any command and posts to Slack only if it fails.
: "${SLACK_WEBHOOK_URL:?set SLACK_WEBHOOK_URL}"

notify() {
  # jq builds valid JSON even when the message has quotes or newlines
  jq -n --arg text "$1" '{text: $text}' \
    | curl -sf --max-time 10 -H 'Content-Type: application/json' \
        -d @- "$SLACK_WEBHOOK_URL" >/dev/null
}

if output=$("$@" 2>&1); then
  echo "$output"
else
  status=$?
  echo "$output"
  notify ":rotating_light: \`$*\` failed on $(hostname) (exit ${status})
$(tail -n 5 <<< "$output")"
  exit "$status"
fi
```

Use it in front of any other script: `./notify-slack.sh ./disk-usage-alert.sh 85`. Building the JSON with `jq` instead of string concatenation keeps the message valid when the output contains quotes or newlines. Keep the webhook URL in an environment variable or a secret store, never in the script.

### 12. Retry a command with exponential backoff

A network blip should not fail a nightly job. This wrapper retries a command with a growing delay between attempts.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./retry.sh <max_attempts> <command> [args...]
max_attempts="${1:?max attempts required}"
shift

attempt=1
delay=2
until "$@"; do
  if (( attempt >= max_attempts )); then
    echo "Failed after ${attempt} attempts: $*" >&2
    exit 1
  fi
  echo "Attempt ${attempt} failed, retrying in ${delay}s..." >&2
  sleep "$delay"
  attempt=$((attempt + 1))
  delay=$((delay * 2))   # exponential backoff: 2, 4, 8, 16s...
done
```

`./retry.sh 5 curl -sf https://api.example.com/health` waits 2, 4, 8, then 16 seconds between attempts. Only retry commands that are safe to repeat: a download or a health check, not a script that sends invoices.

### 13. Prevent overlapping runs with flock

One of the 2,267 scripts uses `flock`. Without it, a cron job that runs every 10 minutes and occasionally takes 15 starts a second copy of itself, and two backups write to the same file.

Requires: `flock` (in util-linux, installed on most Linux distributions).

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./single-instance.sh <command> [args...]
# Skips the run if the previous one is still going.
# Any user can create files in /tmp, and in /run/lock on Debian/Ubuntu.
# On a shared server, or if your user cannot write to /run/lock (RHEL,
# Fedora), set LOCK_DIR to a directory only your user can write
lock_file="${LOCK_DIR:-/run/lock}/$(basename "$1").lock"

exec 9>"$lock_file"
if ! flock -n 9; then
  echo "Another run of $1 is still in progress, skipping"
  exit 0
fi

"$@"
# The lock is released automatically when the script exits
```

The lock is tied to the open file descriptor, so it is released even if the script is killed, and a crash never leaves a stale lock behind.

### 14. Back up a PostgreSQL database

No script in the collections calls `pg_dump` or `mysqldump` directly, although a database is usually the thing most worth backing up. This script writes a compressed dump, checks that it is readable, and applies a retention window.

Requires: `pg_dump` and `pg_restore` (the postgresql-client package), at the same major version as the server or newer.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: PGPASSWORD=... ./pg-backup.sh <host> <database> <user> <backup_dir> [days_to_keep]
# Requires pg_dump (postgresql-client) with a major version >= the server's
host="${1:?host required}"
db="${2:?database required}"
user="${3:?user required}"
dest="${4:?backup directory required}"
keep_days="${5:-7}"

mkdir -p "$dest"
file="${dest}/${db}-$(date +%Y%m%d-%H%M%S).dump"

# Custom format (-Fc) is compressed and restores selectively with pg_restore
pg_dump -h "$host" -U "$user" -Fc -f "$file" "$db"
pg_restore --list "$file" >/dev/null   # fails if the dump is unreadable
echo "Backed up ${db} to ${file} ($(du -h "$file" | cut -f1))"

find "$dest" -maxdepth 1 -name "${db}-*.dump" -mtime +"$keep_days" -print -delete
```

`pg_restore --list` reads the dump's table of contents, so a truncated or corrupt file fails the script immediately instead of on the day you need to restore it. A full restore test on a scratch database is the only complete check. The [Postgres backup blueprint](/blueprints/postgres-backup-s3-restore-verify) runs that restore check as part of the flow.

### 15. Run a command on several servers over SSH

Remote server scripts appear in 3 of the 11 collections. This one runs the same command on every host in a file and reports the hosts where it failed.

Requires: SSH key-based access to each host.

```bash
#!/usr/bin/env bash
set -euo pipefail

# Usage: ./run-on-servers.sh <hosts_file> <command>
# hosts_file has one user@host per line; key-based SSH auth assumed.
hosts_file="${1:?hosts file required}"
command="${2:?command required}"
failed=0

# || [[ -n "$host" ]] keeps the last line when the file has no final newline
while read -r host || [[ -n "$host" ]]; do
  [[ -z "$host" || "$host" == \#* ]] && continue
  echo "=== ${host}"
  # -n stops ssh from eating the rest of the hosts file on stdin
  if ! ssh -n -o BatchMode=yes -o ConnectTimeout=10 "$host" "$command"; then
    echo "FAILED on ${host}"
    failed=$((failed + 1))
  fi
done < "$hosts_file"

(( failed == 0 )) || { echo "${failed} host(s) failed"; exit 1; }
```

`-n` is the detail that breaks most versions of this script: without it, `ssh` reads the rest of the hosts file from standard input and the loop stops after the first host. `BatchMode=yes` makes ssh fail instead of waiting for a password prompt. The guide to [SSH scripts](/resources/infrastructure/ssh-script) covers where this approach stops scaling.

## Bash script cheat sheet

The syntax used in the scripts above, in one place.

| Task | Syntax |
|---|---|
| Choose the interpreter | `#!/usr/bin/env bash` on the first line |
| Fail fast | `set -euo pipefail` |
| Assign and read a variable | `name="value"`, then `"$name"` or `"${name}"` |
| First argument, with a default | `"${1:-default}"` |
| First argument, required | `"${1:?message if missing}"` |
| All arguments | `"$@"` |
| Command output into a variable | `today=$(date +%F)` |
| Arithmetic | `count=$((count + 1))`, `(( count > 5 ))` |
| Test a file or directory | `[[ -f "$file" ]]`, `[[ -d "$dir" ]]` |
| Test a string | `[[ -z "$var" ]]` (empty), `[[ "$a" == "$b" ]]` |
| Match a regular expression | `[[ "$code" =~ ^2 ]]` |
| If / else | `if [[ ... ]]; then ...; else ...; fi` |
| Loop over files | `for f in /data/*.csv; do ...; done` |
| Read a file line by line | `while read -r line; do ...; done < file.txt` |
| Array | `hosts=(web-1 web-2)`, `"${hosts[@]}"` |
| Function | `notify() { echo "$1"; }` |
| Exit status of the last command | `$?` |
| Hide output and errors | `command > /dev/null 2>&1` |
| Strip a file extension | `"${file%.*}"` |
| Check that a command exists | `command -v jq > /dev/null` |
| Run cleanup on exit | `trap 'rm -f "$tmp"' EXIT` |

## How to run a bash script: terminal, cron, and Kestra

### From the terminal

Make the file executable once, then run it from its directory:

```bash
chmod +x disk-usage-alert.sh
./disk-usage-alert.sh 85
```

Without the execute bit, pass the file to bash directly: `bash disk-usage-alert.sh 85`. Avoid `sh disk-usage-alert.sh`, which ignores the shebang and runs the file in a POSIX shell. `echo $?` right after a run shows its exit status.

### With cron

To run a script on a schedule on one machine, add a line to your crontab with `crontab -e`:

```bash
# Every hour, at minute 0
0 * * * * /opt/scripts/disk-usage-alert.sh 85 >> /var/log/disk-check.log 2>&1
```

This works until the script matters, and then the gaps show up:

- cron runs with a minimal `PATH` and no shell profile, so a script that works in your terminal fails under cron because it cannot find `jq` or `pg_dump`;
- a failed run writes to a log file on the same server, or to local mail nobody reads;
- there is no retry, and nothing stops two runs from overlapping;
- each server has its own crontab, so nobody has a full list of what runs where.

Scripts 11, 12, and 13 patch some of these gaps, at the cost of more bash in every script. The guide to [replacing cron](/resources/infrastructure/cron-replacement) covers the trade-off in depth.

### With Kestra

An orchestrator moves scheduling, retries, alerts, and logs out of the script. In [Kestra](/), the bash stays plain bash and the flow around it declares when it runs, how it retries, and who hears about failures. There are two ways to run it.

**In a container.** The [Shell Script task](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.script) runs bash in a fresh container, so the tools a script needs never depend on what is installed on one server. Here is script 4, the URL check, every 15 minutes with a retry and a Slack alert:

```yaml
id: website-uptime-check
namespace: company.ops

inputs:
  - id: urls
    type: ARRAY
    itemType: STRING
    defaults:
      - https://kestra.io
      - https://github.com

tasks:
  - id: check-urls
    type: io.kestra.plugin.scripts.shell.Script
    containerImage: ubuntu:24.04
    interpreter: ["/bin/bash", "-c"]
    beforeCommands:
      - apt-get update -qq && apt-get install -y -qq curl > /dev/null
    retry:
      type: constant
      maxAttempts: 2
      interval: PT1M
    script: |
      set -euo pipefail
      failed=0
      for url in {{ inputs.urls | join(' ') }}; do
        result=$(curl -s -o /dev/null -L --max-time 10 \
          -w '%{http_code} %{time_total}' "$url" || true)
        code="${result%% *}"
        if [[ "$code" =~ ^2|^3 ]]; then
          echo "UP    ${result}s ${url}"
        else
          echo "DOWN  ${result}s ${url}"
          failed=$((failed + 1))
        fi
      done
      (( failed == 0 )) || { echo "${failed} URL(s) down"; exit 1; }

errors:
  - id: alert-slack
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK_URL') }}"
    messageText: "Uptime check failed in {{ flow.namespace }}.{{ flow.id }}: see execution {{ execution.id }}"

triggers:
  - id: every-15-minutes
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/15 * * * *"
```

The default interpreter is `/bin/sh`, so `interpreter` switches the task to bash. For a script you run often, build an image with `curl` already installed instead of installing it on every run.

**On your servers, over SSH.** Disk checks, log rotation, and local backups have to run on the machine itself. The [SSH Command task](/plugins/plugin-fs/ssh-secure-shell/io.kestra.plugin.fs.ssh.command) runs the script in place, and a `Loop` runs it on each host. Here is script 1, the disk check, every hour on three servers:

```yaml
id: disk-usage-on-servers
namespace: company.ops

inputs:
  - id: hosts
    type: ARRAY
    itemType: STRING
    defaults:
      - web-1.internal
      - web-2.internal
      - db-1.internal

tasks:
  - id: each-host
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ inputs.hosts }}"
    concurrencyLimit: 5
    tasks:
      - id: check-disk
        type: io.kestra.plugin.fs.ssh.Command
        host: "{{ item.value }}"
        authMethod: PUBLIC_KEY
        username: ops
        privateKey: "{{ secret('SSH_PRIVATE_KEY') }}"
        retry:
          type: constant
          maxAttempts: 3
          interval: PT30S
        commands:
          - bash /opt/scripts/disk-usage-alert.sh 85

errors:
  - id: alert-slack
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK_URL') }}"
    messageText: "Disk check failed on at least one server: see execution {{ execution.id }}"

triggers:
  - id: hourly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 * * * *"
```

What the two flows add without changing the bash:

- **Alerts on failure**: the `errors` branch runs only when a task fails. The webhook URL and the SSH key come from [secrets](/docs/concepts/secret), not from the code.
- **Retries**: a transient network error retries after a delay instead of paging someone, with no retry loop in the script.
- **No overlapping runs, no cron drift**: the schedule lives in the flow, and Kestra knows whether the previous run is still going.
- **One place for every run**: each execution keeps the script's output and exit code in the UI, for every server, so you can see what the disk check found last Tuesday without logging in to three machines.

**Scripts you already have.** You do not need to paste existing `.sh` files into YAML. Store them as [namespace files](/docs/concepts/namespace-files), or sync them from a Git repository with the [SyncNamespaceFiles task](/plugins/plugin-git/io.kestra.plugin.git.syncnamespacefiles), and call them with the [Shell Commands task](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.commands). Here is script 14, the Postgres backup, in a `postgres` image that already has `pg_dump`. Each run starts in an empty container with no older dumps to delete, so the retention argument is left out. `outputFiles` saves the dump to Kestra's storage, so it outlives the container:

```yaml
  - id: pg-backup
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: postgres:16
    namespaceFiles:
      enabled: true
      include:
        - scripts/pg-backup.sh
    env:
      PGPASSWORD: "{{ secret('PG_PASSWORD') }}"
    commands:
      - bash scripts/pg-backup.sh db.internal appdb backup_user backups
    outputFiles:
      - backups/*.dump
```

For a step-by-step walkthrough of shell tasks, see [how to run shell scripts in Kestra](/docs/how-to-guides/shell). The [disk cleanup over SSH blueprint](/blueprints/ssh-disk-cleanup-maintenance) is a ready-made version of scripts 6 and 15 together.

## The best GitHub repositories of bash scripts

These are the 11 repositories analyzed above, ranked by stars. Star counts and last-push dates were checked on December 1, 2026.

| Repository | Stars | Last push | What you will find |
|---|---|---|---|
| [alexanderepstein/Bash-Snippets](https://github.com/alexanderepstein/Bash-Snippets) | 10k | May 2024 | About 25 small terminal tools (weather, currency, stocks, file transfer, QR codes), most with tests. |
| [HariSekhon/DevOps-Bash-tools](https://github.com/HariSekhon/DevOps-Bash-tools) | 8.4k | Nov 2026 | The largest collection by far: about 1,500 scripts for AWS, GCP, Kubernetes, Docker, Git, CI/CD, databases, and APIs, nearly all in strict mode. |
| [oldratlee/useful-scripts](https://github.com/oldratlee/useful-scripts) | 7.5k | Jun 2026 | Developer utilities, including Java troubleshooting (busiest threads, duplicate classes) and TCP connection stats. |
| [ruanyf/simple-bash-scripts](https://github.com/ruanyf/simple-bash-scripts) | 2k | Jan 2025 | 50 short scripts, half of them learning examples, plus server health, disk space, and remote backup. |
| [HarshCasper/Rotten-Scripts](https://github.com/HarshCasper/Rotten-Scripts) | 1.5k | May 2024 | A multi-language collection with a small Bash folder: port scanning, URL scraping, downloaders. |
| [epety/100-shell-script-examples](https://github.com/epety/100-shell-script-examples) | 572 | May 2021 | The scripts from the book *Wicked Cool Shell Scripts*: user management, disk quotas, log analysis, backups. Old, but still the best-explained set. |
| [aviaryan/utility-bash-scripts](https://github.com/aviaryan/utility-bash-scripts) | 476 | Sep 2020 | About 20 single-command utilities: extract any archive, convert media, show a site's certificate. |
| [djeada/Bash-Scripts](https://github.com/djeada/Bash-Scripts) | 392 | Oct 2026 | 118 scripts from text processing and Git cleanup to server health, SSL expiry, and a retry helper. |
| [kneutron/ansitest](https://github.com/kneutron/ansitest) | 371 | Nov 2026 | One administrator's working scripts for Proxmox, ZFS, disk health (SMART), and fresh installs. |
| [sepsoh/awesome-bash-scripts](https://github.com/sepsoh/awesome-bash-scripts) | 72 | Apr 2025 | Desktop Linux helpers: internet connectivity checks, DNS switching, package installs. |
| [Nikoo-Asadnejad/Practical_BashScripts](https://github.com/Nikoo-Asadnejad/Practical_BashScripts) | 65 | Jun 2025 | 19 sysadmin scripts, and one of the few with alerts: CPU and disk usage emails, SSL expiry, service checks. |

Two of the most-starred bash repositories are reference material rather than scripts: [pure-bash-bible](https://github.com/dylanaraps/pure-bash-bible) (41.7k stars), a collection of bash-only replacements for external commands, and [awesome-bash](https://github.com/awesome-lists/awesome-bash) (10.2k), a curated list of bash tools and guides.

Before you run anything from these repositories:

- **Read the script.** Check what it deletes, which hosts it contacts, and whether it needs root. Many scripts were written for one person's machine.
- **Run it through ShellCheck.** Most of these scripts predate strict mode and quote variables inconsistently.
- **Test it on a copy.** Cleanup and backup scripts are the ones that do damage when an argument is wrong.
- **Move credentials out.** Replace hard-coded passwords and tokens with environment variables or a secret store before the script runs anywhere shared.

## Related concepts

- [Cron Replacement](/resources/infrastructure/cron-replacement)
- [Migrate from Cron](/resources/infrastructure/migrate-from-cron)
- [SSH Script](/resources/infrastructure/ssh-script)
- [Server Automation Tools](/resources/infrastructure/server-automation-tools)
- [Python Automation Scripts](/resources/data/python-automation-scripts)
- [Run Shell Scripts in Kestra](/docs/how-to-guides/shell)
