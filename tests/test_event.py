import os,tempfile,unittest
tmp=tempfile.TemporaryDirectory()
os.environ.update(SESSION_SECRET="x"*40,HOST_PASSWORD="test-"+"x"*20,ROOM_CODE="test-room",HTTPS_ONLY="0",DB_PATH=tmp.name+"/event.sqlite")
from app import app
class EventTest(unittest.TestCase):
    def test_event(self):
        host=app.test_client()
        readers=[app.test_client() for _ in range(6)]
        def post(c,path,data): return c.post("/api/"+path,json=data)
        self.assertEqual(post(readers[0],"control",{"action":"drawing"}).status_code,403)
        self.assertEqual(post(host,"login",{"password":os.environ["HOST_PASSWORD"]}).status_code,200)
        for i,c in enumerate(readers):
            self.assertEqual(post(c,"join",{"name":str(i),"code":os.environ["ROOM_CODE"]}).status_code,200)
        self.assertEqual(post(readers[0],"draw",{}).status_code,409)
        self.assertEqual(post(host,"control",{"action":"drawing"}).status_code,200)
        roles=[post(c,"draw",{}).json["role"] for c in readers]
        self.assertEqual(len(set(roles[:5])),5)
        self.assertEqual(post(readers[0],"draw",{}).json["role"],roles[0])
        self.assertEqual(post(host,"control",{"action":"new_round"}).status_code,200)
        self.assertIsNone(readers[0].get("/api/state").json["role"])
        self.assertEqual(post(host,"control",{"action":"stage","stage":4}).status_code,200)
        self.assertEqual(post(host,"control",{"action":"open_exchange"}).status_code,200)
        for i,c in enumerate(readers):
            self.assertEqual(post(c,"thought",{"body":"idea "+str(i)}).status_code,200)
        self.assertEqual(post(host,"control",{"action":"distribute"}).status_code,200)
        received=[c.get("/api/state").json["received"] for c in readers]
        self.assertEqual(len(set(received)),6)
        self.assertTrue(all(x!="idea "+str(i) for i,x in enumerate(received)))
        self.assertNotIn("members",readers[0].get("/api/state").json)
    def test_pages(self):
        c=app.test_client()
        for path in ("/","/host","/health","/static/app.js","/static/style.css"):
            with c.get(path) as r:
                self.assertEqual(r.status_code,200)


class ConcurrencyTest(unittest.TestCase):
    def setUp(self):
        self.hosts = [app.test_client(), app.test_client()]
        for h in self.hosts:
            h.post("/api/login",json={"password":os.environ["HOST_PASSWORD"]})
        self.hosts[0].post("/api/control",json={"action":"reset","confirm":"RESET"})

    def tearDown(self):
        self.hosts[0].post("/api/control",json={"action":"reset","confirm":"RESET"})

    def test_host_conflict_and_stale_draw(self):
        from concurrent.futures import ThreadPoolExecutor
        h = self.hosts[0]
        start = h.get("/api/state").json
        def change(client):
            return client.post("/api/control",json={"action":"new_round","revision":start["revision"]}).status_code
        with ThreadPoolExecutor(2) as pool:
            self.assertEqual(sorted(pool.map(change,self.hosts)),[200,409])
        self.assertEqual(h.get("/api/state").json["round"],2)
        reader = app.test_client()
        reader.post("/api/join",json={"name":"a","code":os.environ["ROOM_CODE"]})
        self.assertEqual(reader.post("/api/draw",json={"round":1}).status_code,409)
        self.assertIsNone(reader.get("/api/state").json["role"])

    def test_full_room(self):
        from concurrent.futures import ThreadPoolExecutor
        from collections import Counter
        clients = [app.test_client() for _ in range(30)]
        def control(action, **kw):
            r = self.hosts[0].post("/api/control",json=dict(action=action,**kw))
            self.assertEqual(r.status_code,200)
        def join(i):
            self.assertEqual(clients[i].post("/api/join",json={"name":str(i),"code":os.environ["ROOM_CODE"]}).status_code,200)
        def draw(c):
            return c.post("/api/draw",json={}).json["role"]
        def thought(i):
            return clients[i].post("/api/thought",json={"body":str(i)}).status_code
        with ThreadPoolExecutor(10) as pool:
            list(pool.map(join,range(30)))
            control("drawing")
            for _ in range(2):
                result=list(pool.map(draw,clients))
                self.assertEqual(Counter(result),Counter({r:6 for r in range(5)}))
                self.assertEqual(result,list(pool.map(draw,clients)))
                control("new_round")
            control("stage",stage=4)
            control("open_exchange")
            self.assertEqual(list(pool.map(thought,range(30))),[200]*30)
            control("distribute")
            received=[int(c.get("/api/state").json["received"]) for c in clients]
            self.assertEqual(sorted(received),list(range(30)))
            self.assertTrue(all(n!=i for i,n in enumerate(received)))
            control("stage",stage=5)
            control("stage",stage=4)
            self.assertEqual(self.hosts[0].get("/api/state").json["exchange"],"distributed")
            self.assertEqual(int(clients[0].get("/api/state").json["received"]),received[0])
if __name__=="__main__": unittest.main()
