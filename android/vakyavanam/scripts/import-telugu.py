"""Import Beblia's Telugu BSI 1880 XML with the three documented transcription repairs."""
import hashlib, json, re, sys
from pathlib import Path
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1] / "assets"
books = json.loads((root / "catalog/books.json").read_text(encoding="utf8"))
data = Path(sys.argv[1]).read_bytes()
blob = hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()
if blob != "8983ac5fd172501ba225db043a3a738c0b2f5a32":
    raise ValueError("Use the version of TeluguBible.xml listed in README.md")
patch = {
    ("2CH",35,27): "అతడు చేసిన సమస్త క్రియలను గూర్చియు ఇశ్రాయేలు యూదారాజుల గ్రంథమందు వ్రాయబడి యున్నది.",
    ("PSA",77,13): "దేవా, నీమార్గము పరిశుద్ధమైనది. దేవునివంటి మహా దేవుడు ఎక్కడనున్నాడు?",
    ("HEB",13,25): "కృప మీ అందరికి తోడైయుండును గాక. ఆమేన్‌."
}
xml = ET.fromstring(data)
records = xml.findall(".//book")
assert len(records) == len(books) == 66 and "1880" in xml.attrib["translation"]
changes = {}
recovered = []
cleaned = []
for i, (b, book) in enumerate(zip(books, records), 1):
    assert int(book.attrib["number"]) == i and len(book) == b["count"]
    for n, chapter in enumerate(book, 1):
        assert int(chapter.attrib["number"]) == n
        path = root / "text" / b["code"] / f"{n}.json"
        record = json.loads(path.read_text(encoding="utf8"))
        verses = []
        for k, verse in enumerate(chapter,1):
            assert int(verse.attrib["number"]) == k
            key = (b["code"], n, k)
            words = " ".join("".join(verse.itertext()).split())
            if words in ("", "#NAME?"):
                words = patch[key]
                recovered.append(key)
            if re.search("[nd]", words):
                words = words.replace("నిరాక nరించి", "నిరాకరించి").replace("n", "").replace("d", "")
                cleaned.append(key)
            assert re.search("[\u0c00-\u0c7f]", words) and not re.search("[A-Za-z]", words), key
            verses.append([k,words])
        assert len(verses)
        record["telugu"] = verses
        changes[path] = record
assert len(changes) == 1189 and sum(len(r["telugu"]) for r in changes.values()) == 31102
assert len(cleaned) == 7 and set(recovered) == set(patch)
for key, repaired in json.loads((root.parent/"scripts/reading-repairs.json").read_text(encoding="utf8")).items():
    code, number, verse = key.split(".")
    entry = changes[root/"text"/code/(number+".json")]["telugu"][int(verse)-1]
    assert entry[0] == int(verse)
    entry[1] = repaired
for path, record in changes.items():
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(record,ensure_ascii=False,separators=(",", ":")) + "\n",encoding="utf8")
    temp.replace(path)
print("Imported", len(changes), "chapters from", xml.attrib["translation"])
print("Recovered",recovered)
print("Removed stray Latin characters",cleaned)
