#!/usr/bin/env python3
"""Block until a pull request needs attention, print what changed, and exit.

Babysit runs this where the client has no PR watch of its own. One call polls
GitHub every --interval seconds and returns on the first poll that has
something to act on: a failing check, new or edited review feedback, checks green on the
head, or a merge or close. A state file keeps what was already reported, so
the next call reports only new events.

Exit codes: 0 events printed, 3 nothing changed before --max-minutes (run it
again), 1 error.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import urlparse

EXIT_EVENTS = 0
EXIT_ERROR = 1
EXIT_NO_CHANGE = 3
MAX_CONSECUTIVE_GH_ERRORS = 3
FIRST_LINE_LENGTH = 160

# Each query reads one page of review threads or thread comments. fetch reads the
# later pages too, so a long review never looks complete when it is not.
COMMENT_PAGE = """
fragment CommentPage on PullRequestReviewCommentConnection {
  pageInfo { hasNextPage endCursor }
  nodes { id body url path line viewerDidAuthor author { __typename login } }
}
""".strip()

THREAD_PAGE = """
fragment ThreadPage on PullRequestReviewThreadConnection {
  pageInfo { hasNextPage endCursor }
  nodes { id isResolved comments(first: 100) { ...CommentPage } }
}
""".strip()

PR_QUERY = (
    """
query($owner: String!, $name: String!, $number: Int!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) {
      number title url state merged headRefOid
      commits(last: 1) { nodes { commit { statusCheckRollup { contexts(first: 100) {
        pageInfo { hasNextPage }
        nodes {
        __typename
        ... on CheckRun { name status conclusion detailsUrl isRequired(pullRequestNumber: $number)
          checkSuite { workflowRun { workflow { name } } } }
        ... on StatusContext { context state targetUrl isRequired(pullRequestNumber: $number) }
      } } } } } }
      reviews(last: 100) { nodes {
        id state body url viewerDidAuthor author { __typename login } } }
      comments(last: 100) { nodes {
        id body url viewerDidAuthor author { __typename login } } }
      reviewThreads(first: 100) { ...ThreadPage }
    }
  }
}
""".strip()
    + "\n"
    + THREAD_PAGE
    + "\n"
    + COMMENT_PAGE
)

THREADS_QUERY = (
    """
query($owner: String!, $name: String!, $number: Int!, $after: String!) {
  repository(owner: $owner, name: $name) {
    pullRequest(number: $number) { reviewThreads(first: 100, after: $after) { ...ThreadPage } }
  }
}
""".strip()
    + "\n"
    + THREAD_PAGE
    + "\n"
    + COMMENT_PAGE
)

THREAD_COMMENTS_QUERY = (
    """
query($id: ID!, $after: String!) {
  node(id: $id) { ... on PullRequestReviewThread { comments(first: 100, after: $after) { ...CommentPage } } }
}
""".strip()
    + "\n"
    + COMMENT_PAGE
)

# GitHub conclusions and status states, grouped by what babysit does next.
FAILING = {
    "FAILURE",
    "TIMED_OUT",
    "ACTION_REQUIRED",
    "STARTUP_FAILURE",
    "STALE",
    "CANCELLED",
    "ERROR",
}
PASSING = {"SUCCESS", "NEUTRAL", "SKIPPED"}


@dataclass(frozen=True)
class Check:
    key: str
    label: str
    url: str
    outcome: str  # "failing", "pending", or "passing"
    required: bool = False


@dataclass(frozen=True)
class Feedback:
    id: str
    author: str
    is_bot: bool
    where: str
    first_line: str
    url: str
    body: str
    # Review state only. A thread's line moves after a push, which is not an edit.
    review_state: str = ""

    @property
    def content_hash(self) -> str:
        return hashlib.sha256(json.dumps([self.body, self.review_state]).encode()).hexdigest()


@dataclass(frozen=True)
class Snapshot:
    number: int
    title: str
    url: str
    state: str  # OPEN, MERGED, or CLOSED
    head_sha: str
    checks: list[Check]
    feedback: list[Feedback]
    unresolved_threads: int


@dataclass
class WatchState:
    head_sha: str = ""
    seen_failures: set[str] = field(default_factory=set)
    seen_feedback: set[str] = field(default_factory=set)
    reported_green_sha: str = ""
    feedback_content: dict[str, str] = field(default_factory=dict)

    def to_json(self) -> str:
        return json.dumps(
            {
                "head_sha": self.head_sha,
                "seen_failures": sorted(self.seen_failures),
                "seen_feedback": sorted(self.seen_feedback),
                "reported_green_sha": self.reported_green_sha,
                "feedback_content": self.feedback_content,
            }
        )

    @classmethod
    def from_json(cls, text: str) -> WatchState:
        raw = json.loads(text)
        return cls(
            head_sha=raw["head_sha"],
            seen_failures=set(raw["seen_failures"]),
            seen_feedback=set(raw["seen_feedback"]),
            reported_green_sha=raw["reported_green_sha"],
            feedback_content=raw.get("feedback_content", {}),
        )


def parse_pr(value: str) -> tuple[str, str, int]:
    """Return (owner, name, number) from a PR URL or OWNER/REPO#NUMBER."""
    parsed = urlparse(value)
    if parsed.scheme:
        parts = [part for part in parsed.path.split("/") if part]
        if len(parts) != 4 or parts[2] != "pull" or not parts[3].isdigit():
            raise ValueError(f"not a pull request URL: {value}")
        return parts[0], parts[1], int(parts[3])
    repo, separator, number = value.rpartition("#")
    owner, slash, name = repo.partition("/")
    if not separator or not slash or not owner or not name or not number.isdigit():
        raise ValueError(f"use a PR URL or OWNER/REPO#NUMBER, got: {value}")
    return owner, name, int(number)


def check_outcome(conclusion: str | None, status: str | None) -> str:
    # A check run reports status until it completes and its conclusion after.
    if status and status != "COMPLETED":
        return "pending"
    if conclusion in FAILING:
        return "failing"
    if conclusion in PASSING:
        return "passing"
    # EXPECTED, PENDING, REQUESTED, and anything new stay pending, never green.
    return "pending"


def first_line(text: str) -> str:
    line = next((part.strip() for part in text.splitlines() if part.strip()), "")
    return line if len(line) <= FIRST_LINE_LENGTH else line[: FIRST_LINE_LENGTH - 1] + "…"


def author_of(node: dict[str, Any]) -> tuple[str, bool]:
    author = node.get("author") or {}
    login = author.get("login") or "ghost"
    return login, author.get("__typename") == "Bot" or login.endswith("[bot]")


def snapshot_from_graphql(data: dict[str, Any]) -> Snapshot:
    pr = data["data"]["repository"]["pullRequest"]
    if pr is None:
        raise LookupError("pull request not found")
    head = pr["headRefOid"]

    checks: list[Check] = []
    for commit in pr["commits"]["nodes"]:
        rollup = commit["commit"]["statusCheckRollup"] or {"contexts": {"nodes": []}}
        contexts = rollup["contexts"]
        for node in contexts["nodes"]:
            if node["__typename"] == "CheckRun":
                suite = node.get("checkSuite") or {}
                workflow = ((suite.get("workflowRun") or {}).get("workflow") or {}).get("name")
                label = f"{workflow} / {node['name']}" if workflow else node["name"]
                outcome = check_outcome(node.get("conclusion"), node.get("status"))
                url = node.get("detailsUrl") or ""
            else:
                label = node["context"]
                outcome = check_outcome(node.get("state"), None)
                url = node.get("targetUrl") or ""
            required = bool(node.get("isRequired"))
            checks.append(Check(f"{label}@{head}", label, url, outcome, required))
        # Checks past the first page are unread, so they count as pending and never green.
        if (contexts.get("pageInfo") or {}).get("hasNextPage"):
            checks.append(Check(f"unread@{head}", "checks past the first 100", "", "pending", True))

    feedback: list[Feedback] = []
    for review in pr["reviews"]["nodes"]:
        # An empty COMMENTED review only wraps thread comments, which arrive below.
        if review["viewerDidAuthor"] or (
            review["state"] == "COMMENTED" and not review["body"].strip()
        ):
            continue
        login, is_bot = author_of(review)
        where = f"review {review['state'].lower()}"
        feedback.append(
            Feedback(
                review["id"],
                login,
                is_bot,
                where,
                first_line(review["body"]),
                review["url"],
                review["body"],
                review["state"],
            )
        )
    for comment in pr["comments"]["nodes"]:
        if comment["viewerDidAuthor"]:
            continue
        login, is_bot = author_of(comment)
        feedback.append(
            Feedback(
                comment["id"],
                login,
                is_bot,
                "conversation",
                first_line(comment["body"]),
                comment["url"],
                comment["body"],
            )
        )
    unresolved_threads = 0
    for thread in pr["reviewThreads"]["nodes"]:
        if thread["isResolved"]:
            continue
        unresolved_threads += 1
        for comment in thread["comments"]["nodes"]:
            if comment["viewerDidAuthor"]:
                continue
            login, is_bot = author_of(comment)
            where = (
                f"{comment['path']}:{comment['line']}" if comment.get("line") else comment["path"]
            )
            feedback.append(
                Feedback(
                    comment["id"],
                    login,
                    is_bot,
                    where,
                    first_line(comment["body"]),
                    comment["url"],
                    comment["body"],
                )
            )

    state = "MERGED" if pr["merged"] else pr["state"]
    return Snapshot(
        pr["number"], pr["title"], pr["url"], state, head, checks, feedback, unresolved_threads
    )


def seed(snapshot: Snapshot) -> WatchState:
    """Mark what babysit step 1 already read, so only later changes report."""
    return WatchState(
        head_sha=snapshot.head_sha,
        seen_failures={check.key for check in snapshot.checks if check.outcome == "failing"},
        seen_feedback={item.id for item in snapshot.feedback},
        feedback_content={item.id: item.content_hash for item in snapshot.feedback},
    )


def evaluate(snapshot: Snapshot, state: WatchState) -> tuple[list[str], WatchState]:
    """Return the report lines for new events and the state after reporting them."""
    short = snapshot.head_sha[:7]
    header = f"PR #{snapshot.number} ({snapshot.title})"
    if snapshot.state in {"MERGED", "CLOSED"}:
        return [f"{header}: {snapshot.state.lower()}.", snapshot.url], state

    next_state = WatchState(
        head_sha=snapshot.head_sha,
        seen_failures=set(state.seen_failures),
        seen_feedback=set(state.seen_feedback),
        reported_green_sha=state.reported_green_sha,
        feedback_content=dict(state.feedback_content),
    )
    if snapshot.head_sha != state.head_sha:
        next_state.seen_failures = set()
        next_state.reported_green_sha = ""

    # A re-run clears its key, so failing again on the same head reports again.
    for check in snapshot.checks:
        if check.outcome != "failing":
            next_state.seen_failures.discard(check.key)
    new_failures = [
        c
        for c in snapshot.checks
        if c.outcome == "failing" and c.key not in next_state.seen_failures
    ]
    new_feedback = [
        item
        for item in snapshot.feedback
        if item.id not in next_state.seen_feedback
        or (
            item.id in next_state.feedback_content
            and next_state.feedback_content[item.id] != item.content_hash
        )
    ]
    # Old state files have IDs only. Baseline their current content without replaying feedback.
    next_state.feedback_content.update({item.id: item.content_hash for item in snapshot.feedback})
    # Branch protection decides what blocks a merge. Without required checks, every check counts.
    gating = [check for check in snapshot.checks if check.required] or snapshot.checks
    # A pending check of any kind still blocks green: it may fail, or a required job may depend on it.
    is_green = (
        bool(gating)
        and all(check.outcome == "passing" for check in gating)
        and not any(check.outcome == "pending" for check in snapshot.checks)
    )
    optional_open = [c for c in snapshot.checks if not c.required and c.outcome == "failing"]
    if not is_green:
        next_state.reported_green_sha = ""
    report_green = is_green and next_state.reported_green_sha != snapshot.head_sha

    summary: list[str] = []
    if new_failures:
        summary.append(
            f"{len(new_failures)} check{'s' if len(new_failures) != 1 else ''} failing on {short}"
        )
    if new_feedback:
        summary.append(f"{len(new_feedback)} new feedback")
    if report_green:
        summary.append(f"checks green on {short}")
    if not summary:
        return [], next_state

    lines = [f"{header}: {', '.join(summary)}."]
    if new_failures:
        lines.append(f"Checks failing on {short}:")
        lines += [f"- {check.label}: {check.url}" for check in new_failures]
    if new_feedback:
        lines.append("New feedback:")
        for item in new_feedback:
            bot = " [bot]" if item.is_bot and not item.author.endswith("[bot]") else ""
            lines.append(f"- {item.author}{bot} on {item.where}: {item.first_line} ({item.url})")
    if report_green:
        threads = snapshot.unresolved_threads
        lines.append(
            f"Checks green on {short}. Check Ready to Merge: {threads} unresolved review thread{'s' if threads != 1 else ''}."
        )
        if gating is not snapshot.checks and optional_open:
            lines.append(
                f"Required checks pass. Not passing and not required: {', '.join(c.label for c in optional_open)}."
            )
    lines.append(snapshot.url)

    next_state.seen_failures |= {check.key for check in new_failures}
    next_state.seen_feedback |= {item.id for item in new_feedback}
    if report_green:
        next_state.reported_green_sha = snapshot.head_sha
    return lines, next_state


def run_graphql(query: str, variables: dict[str, str | int]) -> dict[str, Any]:
    command = ["gh", "api", "graphql", "-f", f"query={query}"]
    for key, value in variables.items():
        command += ["-F", f"{key}={value}"] if isinstance(value, int) else ["-f", f"{key}={value}"]
    result = subprocess.run(command, capture_output=True, text=True, timeout=60)
    if result.returncode != 0:
        raise RuntimeError((result.stderr or result.stdout).strip() or "gh api graphql failed")
    return json.loads(result.stdout)


def read_remaining_pages(pr: dict[str, Any], owner: str, name: str, number: int) -> None:
    """Append every later page of review threads and thread comments to pr in place."""
    threads = pr["reviewThreads"]
    while threads["pageInfo"]["hasNextPage"]:
        variables = {
            "owner": owner,
            "name": name,
            "number": number,
            "after": threads["pageInfo"]["endCursor"],
        }
        page = run_graphql(THREADS_QUERY, variables)["data"]["repository"]["pullRequest"][
            "reviewThreads"
        ]
        threads["nodes"] += page["nodes"]
        threads["pageInfo"] = page["pageInfo"]
    for thread in threads["nodes"]:
        comments = thread["comments"]
        while comments["pageInfo"]["hasNextPage"]:
            variables = {"id": thread["id"], "after": comments["pageInfo"]["endCursor"]}
            page = run_graphql(THREAD_COMMENTS_QUERY, variables)["data"]["node"]["comments"]
            comments["nodes"] += page["nodes"]
            comments["pageInfo"] = page["pageInfo"]


def fetch(owner: str, name: str, number: int) -> Snapshot:
    data = run_graphql(PR_QUERY, {"owner": owner, "name": name, "number": number})
    pr = data["data"]["repository"]["pullRequest"]
    if pr is not None:
        read_remaining_pages(pr, owner, name, number)
    return snapshot_from_graphql(data)


def default_state_path(owner: str, name: str, number: int) -> Path:
    digest = hashlib.sha256(f"{owner}/{name}#{number}".encode()).hexdigest()[:12]
    return Path(tempfile.gettempdir()) / f"babysit-watch-{name}-{number}-{digest}.json"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").splitlines()[0])
    parser.add_argument("pr", help="PR URL or OWNER/REPO#NUMBER")
    parser.add_argument(
        "--interval", type=int, default=30, help="seconds between polls (default 30)"
    )
    parser.add_argument(
        "--max-minutes",
        type=float,
        default=9,
        help="return with exit 3 after this long (default 9)",
    )
    parser.add_argument(
        "--state", type=Path, help="state file (default: one per PR in the temp dir)"
    )
    args = parser.parse_args(argv)
    if args.interval < 10:
        parser.error(
            "--interval below 10 seconds shares one token across watchers and hits rate limits"
        )

    try:
        owner, name, number = parse_pr(args.pr)
    except ValueError as error:
        print(f"watch_pr: {error}", file=sys.stderr)
        return EXIT_ERROR
    state_path = args.state or default_state_path(owner, name, number)
    deadline = time.monotonic() + args.max_minutes * 60
    errors = 0

    while True:
        try:
            snapshot = fetch(owner, name, number)
            errors = 0
        except (
            RuntimeError,
            LookupError,
            subprocess.TimeoutExpired,
            json.JSONDecodeError,
            KeyError,
        ) as error:
            errors += 1
            if errors >= MAX_CONSECUTIVE_GH_ERRORS:
                print(
                    f"watch_pr: GitHub read failed {errors} times in a row: {error}",
                    file=sys.stderr,
                )
                return EXIT_ERROR
        else:
            if not state_path.exists():
                state_path.write_text(seed(snapshot).to_json())
            lines, next_state = evaluate(snapshot, WatchState.from_json(state_path.read_text()))
            if snapshot.state in {"MERGED", "CLOSED"}:
                state_path.unlink(missing_ok=True)
            else:
                state_path.write_text(next_state.to_json())
            if lines:
                print("\n".join(lines))
                return EXIT_EVENTS
        if time.monotonic() + args.interval > deadline:
            print(
                f"No change on PR #{number} in {args.max_minutes:g} minutes. Run the same command again."
            )
            return EXIT_NO_CHANGE
        time.sleep(args.interval)


if __name__ == "__main__":
    sys.exit(main())
