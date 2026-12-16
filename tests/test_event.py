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
            self.assertEqual(c.get(path).status_code,200)
if __name__=="__main__": unittest.main()
