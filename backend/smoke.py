"""Run against a non-local service on loopback with the same AI_TOKEN."""
import os
from urllib.request import Request, urlopen
from urllib.error import HTTPError

def check(status,body,token):
    req=Request("http://127.0.0.1:8888/api/mask",data=body,
                headers={"Authorization":"Bearer "+token,"Content-Type":"image/jpeg"})
    try:
        with urlopen(req,timeout=45) as r:
            assert r.status==status and r.read().startswith(b'\x89PNG')
    except HTTPError as err:
        assert err.code==status,err.code
    print("Passed",status)

if __name__=="__main__":
    import sys
    key=os.environ["AI_TOKEN"]
    check(401,b"test","wrong")
    check(422,b"invalid",key)
    check(413,b"x"*4000001,key)
    check(200,open(sys.argv[1],"rb").read(),key)
