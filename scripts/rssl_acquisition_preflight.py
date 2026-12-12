"""Validate the kiosk submission contract without a live customer write."""
import pathlib
import re
import urllib.error
import urllib.request

ENDPOINT = "https://yslpaxzfpdzxzhuspmij.supabase.co/functions/v1/rssl-submit"
ORIGIN = "https://www.reservoirlaundry.com.au"

def check():
    source = pathlib.Path("survey/index.html").read_text(encoding="utf-8")
    if ENDPOINT not in source or "sb_secret_" in source or "sb_publishable_" in source:
        raise RuntimeError("Check the dedicated survey endpoint and browser configuration")
    client = re.search(r"kioskId:\s*'(kiosk_[a-f0-9]+)'", source)
    if not client:
        raise RuntimeError("Missing kiosk identifier")
    req = urllib.request.Request(ENDPOINT, method="OPTIONS", headers={
        "Origin": ORIGIN, "Access-Control-Request-Method":"POST",
        "Access-Control-Request-Headers":"content-type,x-rssl-kiosk",
    })
    with urllib.request.urlopen(req, timeout=15) as resp:
        if (resp.headers.get("Access-Control-Allow-Origin") != ORIGIN
            or "x-rssl-kiosk" not in resp.headers.get("Access-Control-Allow-Headers","").lower()):
            raise RuntimeError("Kiosk CORS check failed")
    print("Kiosk configuration and CORS passed")
    return client.group(1)

if __name__ == "__main__":
    check()
