"""List every file title in some Wikimedia Commons categories (titles only, no downloads).
Usage: python -I tools/list_commons_category.py out.txt "Category:A" "Category:B" ...
Polite: 500 titles per request, a pause between requests, long waits on 'too many requests'."""
import json, sys, time, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "magana-language-app/1.0 (personal study app)"}

def get(url, tries=6):
    for attempt in range(tries):
        try:
            return json.loads(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == tries - 1:
                raise
            wait = 60 * (attempt + 1)
            print(f"  slow down — waiting {wait}s", flush=True); time.sleep(wait)

out, cats = sys.argv[1], sys.argv[2:]
titles = []
for cat in cats:
    cont = {}
    while True:
        q = {"action": "query", "list": "categorymembers", "cmtitle": cat, "cmtype": "file",
             "cmlimit": "500", "format": "json", **cont}
        d = get("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(q))
        titles += [m["title"] for m in d["query"]["categorymembers"]]
        print(f"{cat}: {len(titles)} so far", flush=True)
        time.sleep(4)
        if "continue" not in d:
            break
        cont = {"cmcontinue": d["continue"]["cmcontinue"]}
uniq = sorted(set(titles))
open(out, "w", encoding="utf-8").write("\n".join(uniq))
print(f"{len(uniq)} distinct titles written to {out}")
