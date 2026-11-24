#!/usr/bin/env bash
# Claude Code status line:  dir · branch · model · context%
#
# Colors are dual-safe on purpose. A terminal can switch between dark and light
# backgrounds, and a status line tuned for one goes muddy on the other, so every
# tone here clears 3.5:1 contrast on both (measured against #141413 and #FEFEFE,
# not eyeballed). The directory uses no color at all, which makes it the
# brightest element in either theme for free.
#
# Restraint is the point: only the model accent and a context window that is
# actually filling up get color. The separator matches the `·` Claude Code uses
# in its own mode line directly below this one.

command -v jq >/dev/null || { printf 'statusline: install jq\n'; exit 0; }

input=$(cat)

# One jq pass. This runs on every render, so three process spawns is three too
# many. The unit separator keeps empty fields: read collapses runs of a
# whitespace IFS such as tab, which shifts later fields left. jq also rounds the
# percentage, because printf '%.0f' rejects "42.4" under a comma-decimal locale.
IFS=$'\x1f' read -r dir_full model used < <(
  jq -r '[
    (.workspace.current_dir // .cwd // ""),
    (.model.display_name // ""),
    (.context_window.used_percentage | if type == "number" then round | tostring else "" end)
  ] | join("\u001f")' <<<"$input"
)

esc=$'\033'
reset="${esc}[0m"
dim="${esc}[38;2;138;134;129m"    # warm gray, secondary text
accent="${esc}[38;2;224;95;51m"   # Anthropic orange
amber="${esc}[38;2;162;118;44m"   # context filling
alert="${esc}[38;2;207;75;75m"    # context nearly full

parts=()

# Directory — deliberately uncolored so it inherits the theme foreground.
[ -n "$dir_full" ] && parts+=("$(basename "$dir_full")")

# Branch, with * for a dirty tree. -uno skips untracked files and head -1 stops
# the scan at the first hit, which keeps this cheap in a large repo.
if [ -n "$dir_full" ] && git -C "$dir_full" rev-parse --git-dir >/dev/null 2>&1; then
  branch=$(git -C "$dir_full" rev-parse --abbrev-ref HEAD 2>/dev/null)
  [ "$branch" = "HEAD" ] && branch=$(git -C "$dir_full" rev-parse --short HEAD 2>/dev/null)
  if [ -n "$branch" ]; then
    [ -n "$(git -C "$dir_full" status --porcelain -uno 2>/dev/null | head -1)" ] && branch="${branch}*"
    parts+=("${dim}${branch}${reset}")
  fi
fi

# Model — the name carries the accent, the "(1M context)" tail recedes.
if [ -n "$model" ]; then
  name="${model%% (*}"
  tail="${model#"$name"}"
  if [ -n "$tail" ]; then
    parts+=("${accent}${name}${reset}${dim}${tail}${reset}")
  else
    parts+=("${accent}${name}${reset}")
  fi
fi

# Context — stays quiet until it is worth reacting to.
if [ -n "$used" ]; then
  if [ "$used" -ge 80 ]; then
    ctx="$alert"
  elif [ "$used" -ge 50 ]; then
    ctx="$amber"
  else
    ctx="$dim"
  fi
  parts+=("${ctx}${used}%${reset}")
fi

# Join on " · ". Building the separator into a string and using ${parts[*]}
# with a multi-character IFS does not work: the join uses only IFS's first
# character, which is how this line used to collapse to bare spaces.
printf '%s' "${parts[0]}"
for part in "${parts[@]:1}"; do
  printf '%s%s' "${dim} · ${reset}" "$part"
done
printf '\n'
