import os, secrets, sqlite3, time, random, hmac
from contextlib import contextmanager
from flask import Flask, request, jsonify, session, render_template
from werkzeug.middleware.proxy_fix import ProxyFix

app=Flask(__name__)
app.config.update(SECRET_KEY=os.environ["SESSION_SECRET"], SESSION_COOKIE_HTTPONLY=True, SESSION_COOKIE_SAMESITE="Strict", SESSION_COOKIE_SECURE=os.getenv("HTTPS_ONLY","1")=="1", MAX_CONTENT_LENGTH=8192)
app.wsgi_app=ProxyFix(app.wsgi_app,x_proto=1)
DB=os.getenv("DB_PATH","data/event.sqlite3")
HOST=os.environ["HOST_PASSWORD"]
ROOM=os.environ["ROOM_CODE"]
if len(HOST)<12 or len(ROOM)<6 or len(app.secret_key)<32: raise RuntimeError("Set strong HOST_PASSWORD, ROOM_CODE and SESSION_SECRET")
ROLES=["提问者","质疑者","联想者","阐释者","记录者"]
STAGES=[("序幕",8),("第一幕 · 等待戈多",25),("第二幕 · 红与黑",25),("幕间",5),("帷幕之间",22),("余韵",5),("落幕",0)]
@contextmanager
def db(write=False):
    os.makedirs(os.path.dirname(os.path.abspath(DB)),exist_ok=True)
    c=sqlite3.connect(DB,timeout=10)
    c.row_factory=sqlite3.Row
    try:
        if write: c.execute("BEGIN IMMEDIATE")
        yield c
        c.commit()
    except Exception:
        c.rollback()
        raise
    finally: c.close()
def init():
    with db(True) as c:
        c.execute("CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, stage INTEGER, round INTEGER, drawing INTEGER, exchange TEXT, deadline INTEGER)")
        c.execute("INSERT OR IGNORE INTO state(id,stage,round,drawing,exchange,deadline) VALUES (1,0,1,0,'closed',0)")
        columns = {r[1] for r in c.execute("PRAGMA table_info(state)")}
        for column in ("revision", "generation"):
            if column not in columns:
                c.execute(f"ALTER TABLE state ADD COLUMN {column} INTEGER NOT NULL DEFAULT 0")
        c.execute("CREATE TABLE IF NOT EXISTS members (id TEXT PRIMARY KEY, name TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS draws (round INTEGER, member TEXT, role INTEGER, PRIMARY KEY(round,member))")
        c.execute("CREATE TABLE IF NOT EXISTS thoughts (member TEXT PRIMARY KEY, body TEXT)")
        c.execute("CREATE TABLE IF NOT EXISTS assignments (member TEXT PRIMARY KEY, source TEXT UNIQUE)")
init()
def state(c): return dict(c.execute("SELECT * FROM state WHERE id=1").fetchone())
def error(message,status=400): return jsonify(error=message),status
def payload(): return request.get_json(silent=True) or {}
@app.after_request
def headers(r):
    r.headers["X-Content-Type-Options"]="nosniff"
    r.headers["Referrer-Policy"]="no-referrer"
    r.headers["X-Frame-Options"]="DENY"
    if request.path.startswith("/api/"): r.headers["Cache-Control"]="no-store"
    return r
@app.before_request
def same_origin():
    if request.method=="POST":
        origin=request.headers.get("Origin")
        if origin and origin.rstrip("/")!=request.host_url.rstrip("/"): return error("请求来源无效",403)
        if not request.is_json: return error("需要 JSON",415)
@app.get("/")
@app.get("/reader")
def reader(): return render_template("index.html",host=False)
@app.get("/host")
def host(): return render_template("index.html",host=True)
@app.get("/health")
def health(): return jsonify(ok=True)
@app.post("/api/join")
def join():
    p=payload()
    if not hmac.compare_digest(str(p.get("code","")).encode(),ROOM.encode()): return error("房间码不正确",403)
    name=str(p.get("name","")).strip()
    if not 1<=len(name)<=20: return error("请输入1至20字昵称")
    mid=session.get("member") or secrets.token_urlsafe(20)
    with db(True) as c:
        if state(c)["stage"]==6: return error("活动已结束",409)
        if not c.execute("SELECT 1 FROM members WHERE id=?",(mid,)).fetchone() and c.execute("SELECT count(*) FROM members").fetchone()[0]>=30: return error("房间人数已满",409)
        c.execute("INSERT INTO members VALUES (?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name",(mid,name))
    session["member"]=mid
    return jsonify(ok=True)
@app.post("/api/login")
def login():
    if not hmac.compare_digest(str(payload().get("password","")).encode(),HOST.encode()): return error("主持人密码错误",403)
    session["host"]=True
    return jsonify(ok=True)
@app.get("/api/state")
def view():
    with db() as c:
        c.execute("BEGIN")
        s=state(c); mid=session.get("member")
        member=c.execute("SELECT name FROM members WHERE id=?",(mid,)).fetchone()
        role=c.execute("SELECT role FROM draws WHERE round=? AND member=?",(s["round"],mid)).fetchone()
        own=c.execute("SELECT body FROM thoughts WHERE member=?",(mid,)).fetchone()
        assigned=c.execute("SELECT t.body FROM assignments a JOIN thoughts t ON a.source=t.member WHERE a.member=?",(mid,)).fetchone()
        result=dict(revision=s["revision"],generation=s["generation"],stage=s["stage"],round=s["round"],drawing=bool(s["drawing"]),exchange=s["exchange"],deadline=s["deadline"],serverTime=int(time.time()),joined=bool(member),name=member["name"] if member else None,role=role["role"] if role else None,submitted=bool(own),ownThought=own["body"] if own and member else None,received=assigned["body"] if assigned and member else None,host=bool(session.get("host")))
        if session.get("host"):
            result.update(members=[dict(x) for x in c.execute("SELECT m.name,d.role FROM members m LEFT JOIN draws d ON d.member=m.id AND d.round=?",(s["round"],))],thoughtCount=c.execute("SELECT count(*) FROM thoughts").fetchone()[0])
        return jsonify(result)
@app.post("/api/draw")
def draw():
    with db(True) as c:
        s=state(c); mid=session.get("member")
        if not c.execute("SELECT 1 FROM members WHERE id=?",(mid,)).fetchone(): return error("请先加入",403)
        p=payload()
        if p.get("round",s["round"]) != s["round"] or p.get("generation",s["generation"]) != s["generation"]:
            return error("轮次已改变，请重新抽取",409)
        old=c.execute("SELECT role FROM draws WHERE round=? AND member=?",(s["round"],mid)).fetchone()
        if old: return jsonify(role=old["role"])
        if not s["drawing"] or s["stage"] not in (0,1,2): return error("本轮尚未开放抽取",409)
        counts=[0]*5
        for x in c.execute("SELECT role,count(*) n FROM draws WHERE round=? GROUP BY role",(s["round"],)): counts[x["role"]]=x["n"]
        candidates=[i for i in range(5) if counts[i]==min(counts)]
        previous=c.execute("SELECT role FROM draws WHERE member=? AND round<? ORDER BY round DESC LIMIT 1",(mid,s["round"])).fetchone()
        if previous and len(candidates)>1 and previous["role"] in candidates: candidates.remove(previous["role"])
        role=secrets.choice(candidates)
        c.execute("INSERT INTO draws VALUES (?,?,?)",(s["round"],mid,role))
        return jsonify(role=role)
@app.post("/api/thought")
def thought():
    body=str(payload().get("body","")).strip()
    if not 1<=len(body)<=600: return error("请输入1至600字")
    with db(True) as c:
        mid=session.get("member"); s=state(c)
        if not c.execute("SELECT 1 FROM members WHERE id=?",(mid,)).fetchone(): return error("请先加入",403)
        if s["stage"]!=4 or s["exchange"]!="open": return error("投稿尚未开放或已结束",409)
        c.execute("INSERT INTO thoughts VALUES (?,?) ON CONFLICT(member) DO UPDATE SET body=excluded.body",(mid,body))
    return jsonify(ok=True)
@app.post("/api/control")
def control():
    if not session.get("host"): return error("需要主持人权限",403)
    p=payload(); action=p.get("action")
    with db(True) as c:
        s=state(c)
        if p.get("revision",s["revision"]) != s["revision"]:
            return error("另一位主持人已操作，已刷新现场，请核对后再试",409)
        if action=="stage":
            n=p.get("stage")
            if type(n)!=int or not 0<=n<len(STAGES): return error("无效阶段")
            c.execute("UPDATE state SET stage=?,drawing=0,deadline=?,exchange=CASE WHEN ?=4 OR exchange='distributed' THEN exchange ELSE 'closed' END WHERE id=1",(n,int(time.time())+STAGES[n][1]*60,n))
        elif action=="drawing":
            if s["stage"] not in (0,1,2): return error("本阶段不支持抽卡",409)
            c.execute("UPDATE state SET drawing=? WHERE id=1",(int(not s["drawing"]),))
        elif action=="new_round":
            if s["stage"] not in (0,1,2): return error("本阶段不支持换牌",409)
            c.execute("UPDATE state SET round=round+1,drawing=1 WHERE id=1")
        elif action=="open_exchange":
            if s["stage"]!=4 or c.execute("SELECT 1 FROM assignments LIMIT 1").fetchone(): return error("当前不能开放投稿",409)
            c.execute("UPDATE state SET exchange='open' WHERE id=1")
        elif action=="distribute":
            if s["stage"]!=4 or s["exchange"]!="open": return error("请先开放投稿",409)
            ids=[r[0] for r in c.execute("SELECT member FROM thoughts")]
            if len(ids)<2: return error("至少需要两位成员投稿",409)
            random.SystemRandom().shuffle(ids)
            c.executemany("INSERT INTO assignments VALUES (?,?)",zip(ids,ids[1:]+ids[:1]))
            c.execute("UPDATE state SET exchange='distributed' WHERE id=1")
        elif action=="reset":
            if p.get("confirm")!="RESET": return error("需要明确确认")
            for table in ("assignments","thoughts","draws","members"): c.execute("DELETE FROM "+table)
            c.execute("UPDATE state SET generation=generation+1,stage=0,round=1,drawing=0,exchange='closed',deadline=0 WHERE id=1")
        else: return error("未知操作")
        c.execute("UPDATE state SET revision=revision+1 WHERE id=1")
    return jsonify(ok=True)

