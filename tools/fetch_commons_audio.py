"""Download the free Wikimedia Commons Hausa recordings Magana uses, and write a credits file.
Usage: python -I tools/fetch_commons_audio.py app/audio/ha/commons
Licences: Lingua Libre / Goethe-Institut Cameroon recordings are CC BY-SA 4.0 (credit required);
'Gida Pronouncing.wav' is CC0."""
import json, os, sys, urllib.parse, urllib.request

UA = {"User-Agent": "magana-language-app/1.0 (personal study app)"}
FILES = {
    "sannu.wav": "File:LL-Q12068060(hau)-Mndetatsin-sannu(Salut).wav",
    "barka-dai-ina-kwana.wav": "File:LL-Q12068060(hau)-Mndetatsin-barka dai ina kwana(Bonjour).wav",
    "na-gode.wav": None,  # resolved by search below
    "sai-gobe.wav": "File:LL-Q65219927(hau)-Mndetatsin-sai gobe(Aurevoir).wav",
    "ruwa.wav": None,
    "litini.wav": None,
    "jummaa.wav": None,
    "yaya-dai.wav": None,
    "gida.wav": "File:Gida Pronouncing.wav",
}
SEARCH = {"na-gode.wav": "Mndetatsin-na gode(", "ruwa.wav": "Mndetatsin-ruwa(", "litini.wav": "Mndetatsin-litini(",
          "jummaa.wav": "Mndetatsin-jumma'a(", "yaya-dai.wav": "Mndetatsin-yaya dai("}
out = sys.argv[1]
listing = sys.argv[2] if len(sys.argv) > 2 else None
os.makedirs(out, exist_ok=True)
if listing:
    titles = open(listing, encoding="utf-8").read().splitlines()
    for k, needle in SEARCH.items():
        FILES[k] = next((t for t in titles if needle in t), None)

def api(params):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    return json.load(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60))

import time, urllib.error

def fetch(url):
    for attempt in range(5):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 4:
                raise
            time.sleep(20 * (attempt + 1))  # polite back-off when Wikimedia says "too many requests"

credits = []
for name, title in FILES.items():
    if not title:
        print("not found:", name); continue
    d = api({"action": "query", "prop": "imageinfo", "iiprop": "url|extmetadata|size", "titles": title, "format": "json"})
    page = next(iter(d["query"]["pages"].values()))
    ii = page["imageinfo"][0]
    md = ii.get("extmetadata", {})
    lic = md.get("LicenseShortName", {}).get("value", "")
    artist = md.get("Artist", {}).get("value", "")
    path = os.path.join(out, name)
    if os.path.exists(path) and os.path.getsize(path) == ii.get("size"):
        data = open(path, "rb").read()
    else:
        time.sleep(4)
        data = fetch(ii["url"])
        open(path, "wb").write(data)
    credits.append({"file": name, "source": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")), "license": lic, "author": artist})
    print(f"{name}: {len(data)} bytes, {lic}")
json.dump(credits, open(os.path.join(out, "CREDITS.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
