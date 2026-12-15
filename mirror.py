"""Mirror one verified archive version into an immutable GitHub Release (Actions)."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

repo = os.environ["GITHUB_REPOSITORY"]
version = os.environ["VERSION"]
catalog = json.loads(Path("catalog.json").read_text())
release = catalog["versions"][version]
tag = "v" + version
prerelease = release.get("prerelease")


def gh(*args):
    return subprocess.check_output(["gh", "release", *args, "-R", repo], text=True)


def assets():
    result = json.loads(gh("view", tag, "--json", "assets"))
    return {asset["name"]: asset for asset in result["assets"]}


# Listing includes drafts for the authenticated repository workflow.
known = json.loads(gh("list", "--limit", "1000", "--json", "tagName,isDraft"))
existing = next((item for item in known if item["tagName"] == tag), None)
with tempfile.TemporaryDirectory() as tmp:
    notes = Path(tmp, "notes.md")
    notes.write_text("\n".join("- " + line for line in release["notes"]), encoding="utf8")
    if existing is None:
        gh("create", tag, "--draft", "--title", "Audimate " + (prerelease or version),
           "--notes-file", str(notes), *(["--prerelease"] if prerelease else []))
    uploaded = assets()
    for name, digest in release["assets"].items():
        if name in uploaded:
            if uploaded[name]["digest"] != "sha256:" + digest:
                raise ValueError("Existing release asset differs: " + name)
            continue
        if existing and not existing["isDraft"]:
            raise ValueError("Published release is incomplete: " + tag)
        target = Path(tmp, name)
        url = os.environ["RELEASE_ORIGIN"].rstrip("/") + "/archive/" + version + "/" + name
        subprocess.run(["curl", "--proto", "=https", "-fsS", "--retry", "4", "--max-time", "1800",
                        url, "-o", str(target)], check=True)
        with target.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != digest:
                raise ValueError("Archive digest mismatch: " + name)
        gh("upload", tag, str(target))
        target.unlink()
    actual = assets()
    for name, digest in release["assets"].items():
        if actual[name]["digest"] != "sha256:" + digest:
            raise ValueError("Uploaded asset failed verification: " + name)
    if existing is None or existing["isDraft"]:
        if prerelease:
            gh("edit", tag, "--draft=false", "--prerelease")
        else:
            gh("edit", tag, "--draft=false", "--latest=" + str(version == catalog["stable"]).lower())
    elif json.loads(gh("view", tag, "--json", "body"))["body"].strip() != notes.read_text(encoding="utf8").strip():
        gh("edit", tag, "--notes-file", str(notes))
