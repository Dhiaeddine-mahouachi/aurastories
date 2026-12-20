"""Staging only. Leaves labeled suspended fixtures and never contacts a user."""
import os, secrets, re, http.cookiejar, urllib.request, urllib.parse, urllib.error,json
base="https://aurastories-staging.dhiamahouachi2025.workers.dev"
run=secrets.token_hex(5)
def client():
    session=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def visit(path,**data):
        request=urllib.request.Request(base+path,urllib.parse.urlencode(data).encode() if data else None,{"User-Agent":"AuraStories-Staging-QA/1.0",**({"Origin":base} if data else {})})
        try:
            with session.open(request,timeout=30) as response:
                assert response.url.startswith(base+"/")
                return response.read().decode()
        except urllib.error.HTTPError as e:
            print(path,data.get('op'),e.code,flush=True)
            raise
    return visit
a,b,c=client(),client(),client()
health=json.loads(a("/api/health"))
assert health["env"]=="staging" and health["db"]=="ok"
print(health,flush=True)
a("/admin/login",email=os.environ["STAGE_EMAIL"],password=os.environ["STAGE_PASSWORD"])
def admin():
    page=a("/admin/market")
    token=re.search('name="csrf" value="([^"]+)"',page)
    assert token,"Admin sign in failed"
    return page,token[1]
assert "Marketplace" in a("/admin/market"),"Admin sign in failed"
fixtures=[]
for role,user in [("business",b),("creator",c)]:
    name="Smoke-"+role+"-"+run
    email=name.lower()+"@example.test"
    user("/register",role=role,email=email,password=secrets.token_urlsafe(25))
    fields=dict(category="testing",contact="test only") if role=="business" else dict(niche="test",bio="test only",portfolio="https://example.org",social="https://example.com")
    user("/dashboard",op="profile",name=name,city="Test",**fields)
    page,csrf=admin()
    member=re.search('name="id" value="([^"]+)"',page.split(email)[1].split("</details>")[0])[1]
    fixtures.append(member)
    a("/admin/market",csrf=csrf,id=member,op="approved")
    print(role,"verified",flush=True)
title="Staging test "+run
draft=b("/dashboard",op="create",title=title,niche="Testing",city="Test",brief="Test only",deliverables="Test video",rights="No distribution",budget="100",due="2030-01-01")
bid=re.search('name="id" value="([^"]+)"',draft.split(title)[1])[1]
assert title not in c("/dashboard")
b("/dashboard",id=bid,op="publish")
a("/admin/market",id=bid,op="published",csrf=admin()[1])
assert title in c("/dashboard?filter=testing")
c("/dashboard",id=bid,op="apply",proposal="Test proposal",quote="100")
assert "Test proposal" in b("/dashboard")
b("/dashboard",id=bid,op="accept",creator=fixtures[1])
c("/dashboard",id=bid,op="agree")
c("/dashboard",id=bid,op="deliver",delivery="https://example.org/test")
b("/dashboard",id=bid,op="complete")
a("/admin/market",id=bid,op="paid",receipt="SIMULATION ONLY - no transfer",csrf=admin()[1])
assert "Manual payment · paid" in c("/dashboard")
for member in fixtures:
    a("/admin/market",id=member,op="suspended",csrf=admin()[1])
assert "Welcome back" in c("/dashboard")
a("/admin/logout",csrf=admin()[1])
print("PASS staging lifecycle and revocation",flush=True)
