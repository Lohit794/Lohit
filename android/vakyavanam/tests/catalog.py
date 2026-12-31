"""Fast catalogue checks for the GitHub source tree, without Android tools or media."""
from pathlib import Path
from collections import Counter
import json, re

folder = Path(__file__).resolve().parents[1] / "assets/catalog"
def read(file):
    return json.loads((folder / (file + ".json")).read_text(encoding="utf-8"))
books = read("books")
assert len(books)==len(read("books-te"))==66
assert len({row["code"] for row in books})==66
assert sum(row["count"] for row in books)==1189
assert len(read("genesis-te"))==50
films = read("stories")
assert len({f["id"] for f in films})==len(films)==88
assert set(f["book"] for f in films)==set(range(len(books)))
assert Counter(f["ms"] * len(f["frames"]) for f in films)=={30000:8,18000:80}
for movie in films:
    assert 1<=movie["chapter"]<=movie["end"]<=books[movie["book"]]["count"]
    assert re.search("[ఀ-౿]", movie["te"]) and movie["en"].strip()
    assert all(path.endswith(".webp") and te.strip() and en.strip() for path,te,en in movie["frames"])
topics=read("topics")
assert len({t["en"] for t in topics})==len({t["te"] for t in topics})==len(topics)==74
assert sum(len(t["refs"]) for t in topics)==242
for topic in topics:
    assert len(topic["refs"])>=3
    for b,ch,v in topic["refs"]:
        assert 0<=b<len(books) and 1<=ch<=books[b]["count"] and v>0
        path = folder.parent / "text" / books[b]["code"] / (str(ch)+".json")
        if path.is_file():
            chapter=json.loads(path.read_text(encoding="utf-8"))
            assert all(dict(chapter[key]).get(v) for key in ("telugu","verses"))
print("Vakyavanam · 66 books, 1,189 chapters, 88 films and 74 topics checked")
