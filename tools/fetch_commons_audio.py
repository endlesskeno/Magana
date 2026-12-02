"""Download the free Wikimedia Commons Hausa recordings Magana uses, and write a credits file.
Usage: python -I tools/fetch_commons_audio.py app/audio/ha/commons [commons_title_list.txt]
Licences: Lingua Libre / Goethe-Institut Cameroon recordings are CC BY-SA 4.0 (credit required);
'Gida Pronouncing.wav' is CC0.
Polite to Wikimedia: one API request for all files, files already on disk are skipped, and
'too many requests' answers are met with a long pause."""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "magana-language-app/1.0 (personal study app)"}
FILES = {
    "sannu.wav": "File:LL-Q12068060(hau)-Mndetatsin-sannu(Salut).wav",
    "barka-dai-ina-kwana.wav": "File:LL-Q12068060(hau)-Mndetatsin-barka dai ina kwana(Bonjour).wav",
    "sai-gobe.wav": "File:LL-Q65219927(hau)-Mndetatsin-sai gobe(Aurevoir).wav",
    "gida.wav": "File:Gida Pronouncing.wav",
}
SEARCH = {"na-gode.wav": "Mndetatsin-na gode(", "ruwa.wav": "Mndetatsin-ruwa(", "litini.wav": "Mndetatsin-litini(",
          "jummaa.wav": "Mndetatsin-jumma'a(", "yaya-dai.wav": "Mndetatsin-yaya dai("}
# Unit 7 — numbers and money (same Goethe-Institut Cameroon speaker)
NUMBERS = ["daya", "biyu", "uku", "hudu", "biyar", "shida", "bokwai", "takwais", "tara", "goma", "goma sha daya",
           "goma sha biyu", "goma sha biyar", "ashirin", "ashirin da daya", "talatin", "arabain", "hamsin", "sittin",
           "sabain", "tamanin", "casain", "dari", "dari biyu", "dubu", "lissafin don allah"]
for n in NUMBERS:
    SEARCH["num-" + n.replace(" ", "-") + ".wav"] = f"Mndetatsin-{n}("
# Unit 8 — at the market (same speaker), plus one Commons file
FOOD = ["kifi", "naman sa", "kwai", "wake", "dooya", "rogo", "dankalii", "ayaba", "kayan lambu", "ruwan lemo"]
for n in FOOD:
    SEARCH["food-" + n.replace(" ", "-") + ".wav"] = f"Mndetatsin-{n}("
FILES["food-kosai.wav"] = "File:Kosai pronouncing.wav"
# Unit 9 — getting around (same speaker)
for n in ["hanu n hagu", "hanu n dama"]:
    SEARCH["dir-" + n.replace(" ", "-") + ".wav"] = f"Mndetatsin-{n}("
# Unit 10 — family and people (Hausa Wikipedia community uploads)
FILES.update({"fam-inna.wav": "File:Inna (mahaifiya).wav", "fam-goggo.ogg": "File:Goggo.ogg",
              "fam-saurayi.ogg": "File:Saurayi.ogg", "fam-budurwa.ogg": "File:Budurwa.ogg",
              "fam-malami.ogg": "File:Malami.ogg", "fam-dalibi.ogg": "File:Dalibi.ogg"})
# Unit 11 — food (Hausa Wikipedia community uploads + the Goethe-Institut speaker)
FILES.update({"food-kaza.ogg": "File:Ha Kaza.ogg", "food-shinkafa.ogg": "File:Ha Shinkafa.ogg",
              "food-masara.ogg": "File:Ha Masara.ogg", "food-mangwaro.ogg": "File:Ha Mangwaro.ogg",
              "food-lemu.ogg": "File:Ha Lemu.ogg", "food-kubewa.ogg": "File:Ha Kubewa.ogg",
              "food-tattasai.ogg": "File:Tattasai.ogg", "food-awara.wav": "File:Awara.wav",
              "food-gero.wav": "File:Gero Pronouncing.wav", "food-kuka.ogg": "File:Ha Kuka.ogg",
              "food-koshi.ogg": "File:Ha Koshi.ogg"})
SEARCH["food-ruwan-yayan-itace.wav"] = "Mndetatsin-ruwan' ya'yan itace("
# Unit 12 — describing (Hausa Wikipedia community uploads)
FILES.update({"desc-bakin-biro.ogg": "File:Bakin biro.ogg", "desc-jan-biro.ogg": "File:Jan biro.ogg",
              "desc-sababbin-dalibai.ogg": "File:Sababbin dalibai.ogg", "desc-sauri.ogg": "File:Sauri.ogg",
              "desc-taushi.ogg": "File:Taushi.ogg"})
# Unit 13 — time and routine (days, months, "at night" from the Goethe-Institut speaker; the rest from Hausa Wikipedia volunteers)
for n in ["talata", "laraba", "alhamis", "asabar", "lahadi", "da dare", "janairu", "afril", "augusta", "disamba"]:
    SEARCH["time-" + n.replace(" ", "-") + ".wav"] = f"Mndetatsin-{n}("
FILES.update({"time-minti.ogg": "File:Minti.ogg", "time-awa.wav": "File:Awa (lokaci).wav",
              "time-lokacin-tashi.ogg": "File:Lokacin tashi.ogg", "time-da-wuri.wav": "File:Da wuri.wav",
              "time-jira.ogg": "File:Jira01.ogg"})
# Unit 14 — questions (+ kira, kept for Unit 16)
SEARCH["q-wane-ne.wav"] = "Mndetatsin-wane ne("
FILES.update({"q-gaskiya.ogg": "File:Gaskiya.ogg", "q-kira.ogg": "File:Kiraa.ogg"})
# Unit 15 — health and feelings (Goethe-Institut speaker + Hausa Wikipedia / Lingua Libre volunteers)
SEARCH["hl-zazzabi.wav"] = "Mndetatsin-zazzabi("
SEARCH["hl-wuyansa-zafi.wav"] = "Mndetatsin-wuyansa zafi("
FILES.update({"hl-kai.wav": "File:LL-Q56475 (hau)-HausaDictionary-kai.wav", "hl-kunne.ogg": "File:Ha Kunne.ogg",
              "hl-kafada.ogg": "File:Ha Kafada.ogg"})
# Unit 16 — phone and messages (kira is q-kira.ogg above)
SEARCH["ph-sifili.wav"] = "Mndetatsin-sifili("
FILES.update({"ph-bayani.wav": "File:Bayani.wav", "ph-kuskure.ogg": "File:Kuskure.ogg",
              "ph-sauraro.ogg": "File:Sauraro.ogg", "ph-magana-jari-ce.wav": "File:Ha-Magana Jari Ce.wav"})
# Gap filling (Dec 2026): single words for New cards that had no recording, from the Hausa Wikipedia /
# Wiktionary volunteers' categories (Hausa word, Hausa audio, Hausa Words by NCPUG). Homographs whose
# recording is for the other meaning were left out (tana = earthworm, makara = bier, wuya = difficulty), and so were
# files cut off mid-word (Girma, Taro01, Fari white, Keke bicycle) or mostly noise (Ha-Hausa4, Ha - Hausa2).
FILES.update({"gap-gajiya.ogg": "File:Gajiya.ogg", "gap-mako.ogg": "File:Mako01.ogg",
              "gap-mai-zuwa.ogg": "File:Mai-zuwa.ogg", "gap-wannan.wav": "File:LL-Q56475 (hau)-HausaDictionary-wannan.wav",
              "gap-tsada.ogg": "File:Tsada.ogg", "gap-albasa.ogg": "File:Albasa.ogg",
              "gap-babba.ogg": "File:Babba.ogg", "gap-riga.ogg": "File:Riga01.ogg", "gap-rabi.ogg": "File:Rabi01.ogg",
              "gap-hannu.ogg": "File:Hannu.ogg", "gap-hakori.ogg": "File:Hakori.ogg", "gap-mura.ogg": "File:Mura001.ogg",
              "gap-waya.ogg": "File:Waya01.ogg", "gap-kati.ogg": "File:Ha Kati.ogg",
              "gap-mota.ogg": "File:Mota moto.ogg", "gap-ido.ogg": "File:Ido eye.ogg"})

out = sys.argv[1]
os.makedirs(out, exist_ok=True)
if len(sys.argv) > 2:
    titles = open(sys.argv[2], encoding="utf-8").read().splitlines()
    for k, needle in SEARCH.items():
        FILES[k] = next((t for t in titles if needle in t), None)

def get(url, tries=6):
    for attempt in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120).read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == tries - 1:
                raise
            wait = 60 * (attempt + 1)
            print(f"  Wikimedia says slow down — waiting {wait}s"); time.sleep(wait)

# one API request for all files (Commons accepts up to 50 titles at once)
wanted = {k: t for k, t in FILES.items() if t}
info = {}
names = list(wanted.items())
for i in range(0, len(names), 50):
    chunk = names[i:i + 50]
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "prop": "imageinfo", "iiprop": "url|extmetadata|size", "format": "json",
        "titles": "|".join(t for _, t in chunk)})
    d = json.loads(get(url))
    norm = {n["to"]: n["from"] for n in d["query"].get("normalized", [])}
    for p in d["query"]["pages"].values():
        if "imageinfo" in p:
            info[norm.get(p["title"], p["title"])] = p["imageinfo"][0]

credits = []
try:
    for name, title in wanted.items():
        ii = info.get(title)
        if not ii:
            print("not found on Commons:", name); continue
        md = ii.get("extmetadata", {})
        path = os.path.join(out, name)
        if not (os.path.exists(path) and os.path.getsize(path) == ii.get("size")):
            time.sleep(5)
            open(path, "wb").write(get(ii["url"]))
            print(f"downloaded {name} ({ii.get('size')} bytes)")
        credits.append({"file": name, "source": ii.get("descriptionurl") or "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_")),
                        "license": md.get("LicenseShortName", {}).get("value", ""), "author": md.get("Artist", {}).get("value", "")})
finally:
    json.dump(credits, open(os.path.join(out, "CREDITS.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{len(credits)} files credited in CREDITS.json")
