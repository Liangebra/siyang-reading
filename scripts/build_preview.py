"""Export the actual Flask templates, stylesheet and UI script as an offline preview."""
import os, tempfile, pathlib, base64, re, json
root=pathlib.Path(__file__).resolve().parents[1]
os.chdir(root)
import sys
sys.path.insert(0,str(root))
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(SESSION_SECRET="preview-"+"x"*40,HOST_PASSWORD="preview-only-password",ROOM_CODE="preview",HTTPS_ONLY="0",DB_PATH=tmp+"/db.sqlite")
    from app import app
    with app.test_client() as client:
        pages={mode:client.get("/host" if mode=="host" else "/").get_data(as_text=True) for mode in ("reader","host")}
assets={}
for p in (root/"static/art").glob("*"):
    if p.suffix not in (".svg",".webp"): continue
    if p.stem in assets and p.suffix==".svg": continue
    mime="image/svg+xml" if p.suffix==".svg" else "image/webp"
    assets[p.stem]="data:"+mime+";base64,"+base64.b64encode(p.read_bytes()).decode()
css=(root/"static/style.css").read_text()
for key,val in sorted(assets.items(),key=lambda x:-len(x[0])):
    css=re.sub(r"/art/"+re.escape(key)+r"(?=[\x27\x22)])",lambda _:val,css)
js=(root/"static/app.js").read_text().replace('i.src="/art/"+name','i.src=window.previewArt[name]||""')
mock=(root/"scripts/preview_mock.js").read_text()
out=root/"preview-dist"
out.mkdir(exist_ok=True)
for mode, page in pages.items():
    for key,val in sorted(assets.items(),key=lambda x:-len(x[0])):
        page=page.replace('src="/art/'+key+'"','src="'+val+'"')
    page=page.replace('<link rel="stylesheet" href="/static/style.css">','<style>'+css+'</style>')
    page=page.replace('href="/host"','href="host.html"').replace('href="/"','href="index.html"')
    page=page.replace('<script src="/static/app.js" defer></script>','<script>window.previewArt='+json.dumps(assets,ensure_ascii=False)+';'+mock+'</script><script>'+js+'</script>')
    (out/("host.html" if mode=="host" else "index.html")).write_text(page,encoding="utf-8")
(out/".nojekyll").touch()
(out/"README.txt").write_text("Offline preview of actual UI. Open index.html (reader) or host.html (host). No network or real participant data. The small demo toolbar allows switching event stages. All state is simulated.\n",encoding="utf-8")
