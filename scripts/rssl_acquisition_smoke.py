"""Check the dedicated survey endpoint without sending real or synthetic responses."""
import urllib.error
import urllib.request
from rssl_acquisition_preflight import ENDPOINT, ORIGIN, check

def main():
    kiosk_id = check()
    for method, data, client, expected in (
        ("GET", None, kiosk_id, 405),
        ("POST", b"{}", "", 401),
        ("POST", b"{}", kiosk_id, 400),
    ):
        request = urllib.request.Request(ENDPOINT, method=method, data=data, headers={
            "Content-Type":"application/json", "Origin":ORIGIN, "x-rssl-kiosk":client
        })
        try:
            with urllib.request.urlopen(request,timeout=15):
                raise RuntimeError("Unexpected acceptance of invalid survey request")
        except urllib.error.HTTPError as err:
            if err.code != expected:
                raise RuntimeError("Unexpected status " + str(err.code)) from None
    print("Read, missing client and malformed submission checks passed")

if __name__ == "__main__":
    main()
