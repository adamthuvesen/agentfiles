#!/usr/bin/env bash
# Kill processes whose cwd is inside a worktree, such as dev servers, watchers and test runners.
# The chat's own process chain and its direct children (the harness and its MCP servers) are
# spared, because the harness keeps the worktree as its cwd even after the shell changes directory.
set -euo pipefail

if [ $# -ne 1 ] || [ ! -d "$1" ]; then
  echo "usage: kill_worktree_processes.sh <worktree-dir>" >&2
  exit 2
fi
worktree="$(cd "$1" && pwd -P)"

spared=" $$ "
pid=$$
while :; do
  pid="$(ps -o ppid= -p "$pid" | tr -d ' ')"
  [ -n "$pid" ] && [ "$pid" -gt 1 ] || break
  spared="$spared$pid "
done

descends_from_self() {
  local ancestor="$1"
  while [ -n "$ancestor" ] && [ "$ancestor" -gt 1 ]; do
    [ "$ancestor" = "$$" ] && return 0
    ancestor="$(ps -o ppid= -p "$ancestor" 2>/dev/null | tr -d ' ')"
  done
  return 1
}

worktree_pids() {
  lsof -a -d cwd -Fpn 2>/dev/null \
    | awk -v wt="$worktree" '/^p/ {pid = substr($0, 2)} /^n/ {path = substr($0, 2); if (path == wt || index(path, wt "/") == 1) print pid}' \
    | sort -u \
    | while read -r candidate; do
        parent="$(ps -o ppid= -p "$candidate" 2>/dev/null | tr -d ' ')" || continue
        case "$spared" in *" $candidate "* | *" $parent "*) continue ;; esac
        tty="$(ps -o tty= -p "$candidate" 2>/dev/null | tr -d ' ')" || continue
        # No controlling terminal: macOS ps prints "??", Linux ps prints "?".
        case "$tty" in "?" | "??") ;; *) continue ;; esac
        command="$(ps -o comm= -p "$candidate" 2>/dev/null)" || continue
        case "$command" in *".app/Contents/"*) continue ;; esac
        descends_from_self "$candidate" || echo "$candidate"
      done
}

targets="$(worktree_pids)"
[ -z "$targets" ] && { echo "No processes inside $worktree."; exit 0; }
echo "Stopping: $(echo "$targets" | tr '\n' ' ')"
echo "$targets" | xargs kill 2>/dev/null || true
sleep 3
survivors="$(worktree_pids)"
[ -n "$survivors" ] && { echo "Force-killing: $(echo "$survivors" | tr '\n' ' ')"; echo "$survivors" | xargs kill -9 2>/dev/null || true; }
exit 0
