"""Print TestFlight crash logs that testers sent as feedback (App Store Connect API, read-only).
Prints only the crash log text, not tester names or emails."""
import os, sys, time, json, urllib.request, urllib.parse
import jwt  # PyJWT

KEY_ID, ISSUER, P8 = os.environ["ASC_KEY_ID"], os.environ["ASC_ISSUER_ID"], os.environ["ASC_KEY_P8"]
BUNDLE = os.environ.get("BUNDLE_ID", "com.castledangermusic.pathfinder")
token = jwt.encode({"iss": ISSUER, "iat": int(time.time()), "exp": int(time.time()) + 1200, "aud": "appstoreconnect-v1"},
                   P8, algorithm="ES256", headers={"kid": KEY_ID, "typ": "JWT"})

def get(path, **params):
    url = "https://api.appstoreconnect.apple.com" + path + ("?" + urllib.parse.urlencode(params) if params else "")
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + token})
    try:
        with urllib.request.urlopen(req) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code} for {path}: {e.read().decode()[:500]}")
        return None

apps = get("/v1/apps", **{"filter[bundleId]": BUNDLE})
if not apps or not apps["data"]:
    sys.exit(f"No app with bundle id {BUNDLE}")
app_id = apps["data"][0]["id"]
subs = get(f"/v1/apps/{app_id}/betaFeedbackCrashSubmissions", limit="10", sort="-createdDate")
if not subs or not subs["data"]:
    sys.exit("No crash feedback found yet (it can take a few minutes to show up).")
for s in subs["data"]:
    a = s["attributes"]
    print("=" * 80)
    print("Crash sent", a.get("createdDate"), "| build", a.get("buildBundleId", ""), "| device", a.get("deviceModel"), a.get("osVersion"))
    if a.get("comment"):
        print("Comment:", a["comment"])
    log = get(f"/v1/betaFeedbackCrashSubmissions/{s['id']}/crashLog")
    text = (log or {}).get("data", {}).get("attributes", {}).get("logText") or ""
    lines = text.splitlines()
    # keep the header, exception info and the crashed thread's backtrace
    print("\n".join(lines[:400]))
