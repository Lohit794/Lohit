from pathlib import Path
import json,sys
def load(n):return json.loads(Path('assets/catalog/'+n+'.json').read_text())
books=load("books");codes=[b["code"] for b in books]
rows=[]
def pic(k):
    if k in codes:return "covers/"+k+".webp"
    if str(k).isdigit():return "art/"+str(k)+".webp"
    return "stories/"+k+".webp"
for f,te in zip(load("films"),load("films-te")):
    frames=[(pic(k),te[j+1].replace("\n"," "),line.replace("\n"," ")) for j,(k,line) in enumerate(f["frames"])]
    rows.append(dict(id=f["id"],book=0,chapter=f['from'],end=f['to'],te=te[0],en=f['title'],poster=pic(f['cover']),frames=frames,ms=5000))
for line in Path("media/stories.txt").read_text().splitlines():
    if not line or line.startswith("#"):continue
    key,imgs,te,en,t1,t2,t3,e1,e2,e3=line.split("|")
    code=key[:3];ch=int(key[3:]);i=codes.index(code);assert 1<=ch<=books[i]['count']
    keys=imgs.split();assert len(keys)==3
    frames=list(zip(map(pic,keys),(t1,t2,t3),(e1,e2,e3)))
    rows.append(dict(id=key.lower(),book=i,chapter=ch,end=ch,te=te,en=en,poster=pic(keys[1]),frames=frames,ms=6000))
vocab={c[2:] for c in json.load(open('assets/telugu/config.json'))['vocab']['symbols']}|set('“”‘’!?.,;:-—\u200c\u200d')
for r in rows:
 for k,t,e in r["frames"]:
    assert (Path('assets')/k).exists(),k
    assert not set(t)-vocab,(r['id'],set(t)-vocab,t)
assert len({f['id'] for f in rows})==len(rows)
Path('assets/catalog/stories.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1))
print(len(rows),'films in',len({r['book'] for r in rows}),'books')
