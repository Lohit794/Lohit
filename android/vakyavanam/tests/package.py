"""Check the local build against the data and video files in this project."""
import json, sys, zipfile, re, hashlib
from pathlib import Path

root = Path(__file__).resolve().parents[1]
apk = Path(sys.argv[1]) if len(sys.argv)>1 else root / "out/Vakyavanam.apk"
with zipfile.ZipFile(apk) as archive:
    assert archive.testzip() is None
    files = set(archive.namelist())
    assert { "AndroidManifest.xml", "classes.dex", "resources.arsc" } <= files
    assert not any(p.endswith((".p12",".jks",".keystore")) or ".sign/" in p for p in files)
    def read(p):
        return json.loads(archive.read("assets/" + p))
    books = read("catalog/books.json")
    assert len(books)==66
    count=eng=tel=0
    art=set()
    for b in books:
        for i in range(1,b["count"]+1):
            path=f'text/{b["code"]}/{i}.json'
            ch=read(path)
            count+=1
            assert ch["art"]["id"] == b["code"] + "." + str(i)
            assert "assets/" + ch["art"]["image_url"].lstrip("/") in files
            if b["code"]=="GEN":
                art.add(ch["art"]["image_url"])
                assert ch["art"]["spots"]
            for entries in (ch["verses"],ch["telugu"]):
                assert entries and all(t.strip() and "#NAME?" not in t for _,t in entries)
            assert all(re.search("[\u0c00-\u0c7f]",t) for _,t in ch["telugu"])
            eng+=len(ch["verses"])
            tel+=len(ch["telugu"])
    assert (count,eng,tel,len(art))==(1189,31098,31102,50)
    topics = read("catalog/topics.json")
    assert len(topics)==74 and sum(len(x["refs"]) for x in topics)==242
    for t in topics:
        assert "assets/"+t["poster"] in files
        for index,chapter,verse in t["refs"]:
            record=read(f'text/{books[index]["code"]}/{chapter}.json')
            assert all(verse in dict(record[field]) for field in ("telugu","verses"))
    videos = [s for s in files if s.endswith(".mp4")]
    assert len(videos)==88 and len(read("catalog/stories.json"))==88
    assert set(row["book"] for row in read("catalog/stories.json"))==set(range(66))
    for graph in read("telugu/onnx/onnx_manifest.json")["graphs"].values():
        asset="assets/telugu/"+graph["file"]
        assert archive.getinfo(asset).compress_type==zipfile.ZIP_STORED
        assert hashlib.sha256(archive.read(asset)).hexdigest()==graph["sha256"]
    for lib in ("libonnxruntime.so","libonnxruntime4j_jni.so"):
        assert archive.read("lib/arm64-v8a/"+lib)==(root/"lib"/"arm64-v8a"/lib).read_bytes()
    for f in videos:
        assert archive.getinfo(f).compress_type == zipfile.ZIP_STORED
    for local in (root/"assets").rglob("*"):
        if local.is_file():
            key=local.relative_to(root).as_posix()
            assert archive.read(key)==local.read_bytes(),key
print(count,"chapters",eng,"English verses",tel,"Telugu verses",len(videos),"videos",len(topics),"topics")
print("Package verified",hashlib.sha256(apk.read_bytes()).hexdigest())
