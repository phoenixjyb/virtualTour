"""Inspect or fast-forward explicitly named remotes. Never copy private commits to GitHub."""
import argparse
import json
import re
import shlex
import subprocess
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = "phoenixjyb/virtualTour"
ALLOWED = re.compile(r"(?:[A-Z_]+\.md|\.gitignore|verify\.cjs|(?:dist|docs|tools|configs|\.github/workflows)/[\w./-]+\.(?:js|css|html|cjs|py|md|sh|json|yml|txt))$")
SENSITIVE = re.compile(rb"(?i)(?:-----BEGIN [A-Z ]*PRIVATE KEY|(?:gh[pousr]_|github_pat_|glpat-)[\w-]{14,}|https?://[^\s/]+:[^\s/]+@|(?:/(?:Users|home)/)[\w.-]+/|(?:192\.168|172\.(?:1[6-9]|2\d|3[01])|10\.\d+)\.\d+\.\d+|(?:token|password|api_key)\s*[:=]\s*['\"][^'\"\s]{8,})")


def git(*args, cwd=None):
    return subprocess.check_output(["git", *args], cwd=cwd or ROOT, text=True).rstrip('\n')


def check(base, tip="HEAD"):
    # Inspect every intermediate commit, including files deleted later.
    if not ancestor(base, tip):
        raise SystemExit("No fast-forward. Integrate divergent changes in a separate worktree.")
    for rev in git("rev-list", f"{base}..{tip}").splitlines():
        if len(git("rev-list", "--parents", "-n1", rev).split()) != 2:
            raise SystemExit("Publish a reviewed linear patch, never a merge of private history")
        if SENSITIVE.search(git("log", "-1", "--format=%B", rev).encode()):
            raise SystemExit("Sensitive commit message")
        names = git("diff", "--no-renames", "--name-only", "--diff-filter=ACMT", "-z", rev+"^", rev)
        for path in filter(None, names.split("\0")):
            if not ALLOWED.fullmatch(path) or path.startswith(("dist/p/", "private/")):
                raise SystemExit("Non-source path blocked: "+path)
            if not git("ls-tree", rev, "--", path).startswith(("100644 blob ", "100755 blob ")):
                raise SystemExit("Unsupported file type")
            blob = subprocess.check_output(["git", "show", rev+":"+path], cwd=ROOT)
            if len(blob)>500000 or b"\0" in blob or SENSITIVE.search(blob):
                raise SystemExit("Review private or binary content: "+path)
            if path == "dist/data.js" and not re.search(rb"\bconst\s+hasPhotos\s*=\s*false\s*;",blob):
                raise SystemExit("Keep photo mode disabled on the public site")
            blob.decode("utf8")
    print("Checked", base, "..", tip)


def ancestor(a, b):
    return subprocess.run(["git", "merge-base", "--is-ancestor", a, b], cwd=ROOT, check=False).returncode == 0


def endpoint(remote, push=False):
    url = git("remote", "get-url", *(["--push"] if push else []), "--all", remote)
    url = re.sub(r"^git@([^:]+):", r"ssh://git@\1/", url)
    parts = urlsplit(url)
    if ("\n" in url or not parts.hostname or parts.scheme not in ("ssh", "https")
            or parts.password or parts.query or parts.fragment or parts.username not in (None, "git")):
        raise SystemExit("Use one credential-free SSH or HTTPS remote")
    path = parts.path.lstrip("/").removesuffix(".git")
    if remote == "github" and (parts.hostname != "github.com" or path != PUBLIC):
        raise SystemExit("Unexpected GitHub repository")
    if remote == "gitlab" and (parts.hostname=="github.com" or
                               not re.fullmatch(r"[\w-]+/virtualTour", path)):
        raise SystemExit("Check private destination")
    return parts.hostname, path


def private(create=False):
    host, path = endpoint("gitlab")
    if endpoint("gitlab", True) != (host, path):
        raise SystemExit("Fetch and push destinations differ")
    def api(*args):
        return json.loads(subprocess.check_output(["glab", "api", "--hostname", host, *args]))
    if create:
        user = api("user")
        if path != user["username"]+"/virtualTour":
            raise SystemExit("Only bootstrap the authenticated user's personal namespace")
        item = api("projects", "-X", "POST", "-f", "name=virtualTour", "-f", "visibility=private",
                   "-f", "path=virtualTour", "-F", "initialize_with_readme=false")
    else:
        item = api("projects/"+path.replace("/", "%2F"))
    if item["path_with_namespace"] != path or item["visibility"] != "private":
        raise SystemExit("GitLab destination is not the expected private repository")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["check","create-private","fetch","integrate","private-push",
                                          "public-worktree","publish"])
    parser.add_argument("--tip", default="HEAD")
    parser.add_argument("--base", default="github/main")
    parser.add_argument("--branch", default="review/route-segments")
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    if args.action == "check":
        return check(args.base, args.tip)
    if not re.fullmatch(r"review/[a-zA-Z0-9_-]+", args.branch):
        parser.error("Use a fresh review/ branch")
    apply = args.apply and not args.dry_run
    def run(*cmd):
        print(shlex.join(cmd))
        if apply:
            subprocess.run(cmd, cwd=ROOT, check=True)
    action = args.action
    if action == "create-private":
        endpoint("gitlab")
        print("Create empty private project in the authenticated GitLab namespace")
        if apply:
            private(create=True)
        return
    endpoint("github")
    if action == "fetch":
        run("git", "fetch", "--no-tags", "github", "main:refs/remotes/github/main")
        endpoint("gitlab")
        if apply:
            private()
        run("git", "fetch", "--no-tags", "gitlab")
        if apply and git("branch", "-r", "--list", "gitlab/main"):
            print("GitHub only / GitLab only", git("rev-list","--left-right","--count","github/main...gitlab/main"))
        return
    if git("status","--porcelain"):
        raise SystemExit("Preserve current edits before integration")
    if action == "public-worktree":
        dest = ROOT.parent/("public-"+args.branch.split("/")[1])
        return run("git","worktree","add","--no-track","-b",args.branch,str(dest),"github/main")
    if action == "integrate":
        if git("branch","--show-current") != "main":
            raise SystemExit("Switch to main in the private development checkout")
        return run("git","merge","--ff-only","github/main")
    if action == "private-push":
        endpoint("gitlab")
        if git("branch","--show-current") != "main":
            raise SystemExit("Push only an integrated main")
        if apply:
            private()
            run("git","fetch","--no-tags","gitlab")
        base = "gitlab/main" if git("branch","-r","--list","gitlab/main") else "github/main"
        check(base)
        return run("git","push","--no-follow-tags","gitlab","HEAD:refs/heads/main")
    endpoint("github", True)
    if git("branch","--show-current") != args.branch:
        raise SystemExit("Publish only from the reviewed public branch")
    if apply:
        run("git","fetch","--no-tags","github","main:refs/remotes/github/main")
    if git("rev-list","--count","github/main..HEAD") != "1":
        raise SystemExit("Apply one reviewed source patch on current github/main, without private ancestry")
    check("github/main")
    run("node","verify.cjs")
    run("node","tools/test_sections.cjs")
    run("python3","-B","tools/test_splats.py")
    if apply and git("ls-remote","--heads","github","refs/heads/"+args.branch):
        raise SystemExit("Use a fresh review branch")
    run("git","push","--no-follow-tags","github","HEAD:refs/heads/"+args.branch)


if __name__ == "__main__":
    main()
