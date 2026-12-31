"""Validate and index bilingual passages from media/topics.txt. Run in the project root."""
import json
from pathlib import Path

assets = Path("assets")
books = json.loads((assets/"catalog/books.json").read_text())
numbers = {row["code"]: n for n, row in enumerate(books)}
rows = []
bad = []
for line in Path("media/topics.txt").read_text().splitlines():
    if not line.strip() or line.startswith("#"):
        continue
    te, en, refs, key, tags = line.split("|")
    folder = "covers" if key in numbers else ("art" if key.isdigit() else "stories")
    image = folder + "/" + key + ".webp"
    assert (assets / image).is_file(), image
    passages = []
    for ref in refs.split():
        code = ref[:3]
        chapter, verse = map(int, ref[3:].split(":"))
        text = json.loads((assets / f"text/{code}/{chapter}.json").read_text())
        for field in ["telugu", "verses"]:
            if not dict(text[field]).get(verse):
                bad.append((en, ref, field))
        passages.append([numbers[code], chapter, verse])
    assert len(passages)>=3
    rows.append(dict(te=te,en=en,tags=tags,poster=image,refs=passages))
assert not bad, bad
for lang in ("te","en"):
    assert len(set(t[lang] for t in rows))==len(rows)
(assets / "catalog/topics.json").write_text(json.dumps(rows,ensure_ascii=False,indent=1)+"\n")
print(len(rows),"topics,",sum(len(t["refs"]) for t in rows),"references in each language")
