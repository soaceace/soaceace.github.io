"""Write assets/latest-post.json from the Substack RSS feed.

Runs in GitHub Actions on a schedule. Standard library only, no installs.
The site's home page reads the JSON file, so the newest post shows up
without anyone editing the HTML.
"""
import html
import json
import re
import sys
import urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

FEED = "https://spaceacee.substack.com/feed"
SITE = "https://spaceacee.substack.com/"
OUT = "assets/latest-post.json"


def clean(text, limit=None):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = re.sub(r"\s+", " ", html.unescape(text)).strip()
    if limit and len(text) > limit:
        text = text[:limit].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return text


def main():
    req = urllib.request.Request(FEED, headers={"User-Agent": "portfolio-latest-post/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        root = ET.fromstring(r.read())

    item = root.find("./channel/item")
    data = {"feed": SITE}
    if item is not None:
        link = (item.findtext("link") or "").strip()
        if not link.startswith(SITE):
            sys.exit("Unexpected post link: " + link)
        pub = item.findtext("pubDate")
        enc = item.find("enclosure")
        img = enc.get("url", "") if enc is not None and (enc.get("type") or "").startswith("image/") else ""
        data.update({
            "title": clean(item.findtext("title"), 140),
            "url": link,
            "date": parsedate_to_datetime(pub).date().isoformat() if pub else "",
            "summary": clean(item.findtext("description"), 220),
            "image": img if img.startswith("https://") else "",
        })

    new = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    try:
        old = open(OUT, encoding="utf-8").read()
    except FileNotFoundError:
        old = ""
    if new != old:
        open(OUT, "w", encoding="utf-8").write(new)
        print("Updated", OUT, "->", data.get("title", "(no posts yet)"))
    else:
        print("No change")


if __name__ == "__main__":
    main()
