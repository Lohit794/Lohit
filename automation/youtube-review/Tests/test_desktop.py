import sys, tempfile, unittest, re, urllib.parse as url, urllib.request as http
from pathlib import Path
from urllib.error import HTTPError
from unittest.mock import Mock
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/'Desktop'))
import review as v
class Checks(unittest.TestCase):
    def setUp(self):
        td=tempfile.TemporaryDirectory()
        self.addCleanup(td.cleanup)
        self.video=Path(td.name)/'లోహిత్.mp4'
        self.video.write_bytes(b'0123456789'*200)
        self.sha=v.digest(self.video)
        self.data=v.details(self.video,self.sha)
    def test_private(self):
        self.assertEqual(self.data['status'],{'privacyStatus':'private'})
        self.assertEqual(v.details(self.video,v.METEOR)['snippet']['title'],v.TITLE)
    def test_forbid_extra_keys(self):
        self.video.with_suffix('.json').write_text('{"privacyStatus":"public"}')
        self.assertRaises(ValueError,v.details,self.video,self.sha)
    def test_mismatch(self):
        client=Mock()
        client.channels().list().execute.return_value={'items':[{'id':'other'}]}
        self.assertRaises(ValueError,v.identity,client)
        client.videos.assert_not_called()
    def one(self,reply,ok):
        def simulate(uri):
            self.assertTrue(uri.startswith('http://127.0.0.1:'))
            def request(u,**kw):
                with http.urlopen(http.Request(u,**kw),timeout=2) as reply:return reply.read()
            html=request(uri).decode()
            self.assertIn('లోహిత్.mp4',html)
            self.assertIn(self.sha,html)
            self.assertEqual(request(uri+'movie.mp4',headers={'Range':'bytes=3-8'}),b'345678')
            self.assertRaises(HTTPError,request,uri+'another.mp4')
            key=re.search(r'name="csrf" value="([^"]+)"',html)[1]
            origin='http://'+url.urlsplit(uri).netloc
            def post(key,origin):
                return request(uri,data=url.urlencode({'csrf':key,'reply':reply}).encode(),headers={'Origin':origin})
            self.assertRaises(HTTPError,post,'wrong',origin)
            self.assertRaises(HTTPError,post,key,'https://example.invalid')
            post(key,origin)
        self.assertEqual(v.review(self.video,self.video.name,self.data,self.sha,simulate,6),ok)
    def test_local_approved(self):self.one('Allow',True)
    def test_local_cancel(self):self.one('Not Allow',False)
    def test_local_empty(self):self.one('',False)
    def test_local_expiry(self):
        self.assertFalse(v.review(self.video,'x',self.data,self.sha,lambda u:None,.05))
if __name__=='__main__':unittest.main()
