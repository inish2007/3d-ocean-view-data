import urllib.request
import urllib.error
import json
import time

print("Starting API validation tests...", flush=True)

def test_erddap():
    print("\n--- Testing NOAA ERDDAP griddap (Satellite SST) ---", flush=True)
    # ERDDAP griddap endpoint for SST in bbox: lat 5 to 20, lon 75 to 95
    # NOAA Coastwatch MUR SST or Blended SST
    erddap_urls = [
        "https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41.json?analysed_sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
        "https://coastwatch.pfeg.noaa.gov/erddap/griddap/noaacwBLENDEDsstDaily.json?analysed_sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
        "https://coastwatch.pfeg.noaa.gov/erddap/griddap/erdHadISST.json?sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]"
    ]
    for url in erddap_urls:
        print(f"Querying ERDDAP: {url}", flush=True)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'AQUORA-SIH/1.0'})
            t0 = time.time()
            with urllib.request.urlopen(req, timeout=12) as response:
                status = response.getcode()
                raw = response.read().decode('utf-8')
                elapsed = time.time() - t0
                data = json.loads(raw)
                print(f"[SUCCESS] ERDDAP HTTP {status} in {elapsed:.2f}s", flush=True)
                table = data.get("table", {})
                cols = table.get("columnNames", [])
                rows = table.get("rows", [])
                print(f"Columns: {cols}", flush=True)
                print(f"Total Grid Rows Fetched: {len(rows)}", flush=True)
                print("First 3 rows sample:", flush=True)
                for r in rows[:3]:
                    print(f"  {r}", flush=True)
                return True
        except Exception as e:
            print(f"[ERDDAP Failed for {url}]: {e}", flush=True)
    return False

def test_argovis():
    print("\n--- Testing Argovis API (Argo float profiles) ---", flush=True)
    # Argovis API query for lat 5-20, lon 75-95
    # Let's test standard Argovis endpoints
    argovis_urls = [
        "https://argovis-api.colorado.edu/argo?startDate=2024-01-01T00:00:00Z&endDate=2024-01-15T00:00:00Z&polygon=[[75,5],[95,5],[95,20],[75,20],[75,5]]",
        "https://argovis-api.colorado.edu/argo?startDate=2023-06-01T00:00:00Z&endDate=2023-06-15T00:00:00Z&polygon=[[75,5],[95,5],[95,20],[75,20],[75,5]]",
        "https://argovis-api.colorado.edu/argo?box=[[75,5],[95,20]]&startDate=2024-01-01T00:00:00Z&endDate=2024-01-10T00:00:00Z",
        "https://argovis-api.colorado.edu/argo?startDate=2024-01-01T00:00:00Z&endDate=2024-01-05T00:00:00Z"
    ]
    for url in argovis_urls:
        print(f"Querying Argovis: {url}", flush=True)
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'AQUORA-SIH/1.0', 'Accept': 'application/json'})
            t0 = time.time()
            with urllib.request.urlopen(req, timeout=12) as response:
                status = response.getcode()
                raw = response.read().decode('utf-8')
                elapsed = time.time() - t0
                data = json.loads(raw)
                print(f"[SUCCESS] Argovis HTTP {status} in {elapsed:.2f}s", flush=True)
                if isinstance(data, list):
                    print(f"Total Profiles Fetched: {len(data)}", flush=True)
                    if len(data) > 0:
                        first = data[0]
                        print(f"Profile ID: {first.get('_id')}, Date: {first.get('timestamp')}, Geolocation: {first.get('geolocation')}")
                        print(f"Keys in profile: {list(first.keys())}")
                        if "data" in first:
                            print(f"Data fields sample: {first.get('data')[:2] if isinstance(first.get('data'), list) else first.get('data_keys')}")
                    return True
                else:
                    print(f"Response: {data}", flush=True)
                    return True
        except Exception as e:
            print(f"[Argovis Failed for {url}]: {e}", flush=True)
    return False

if __name__ == "__main__":
    erddap_ok = test_erddap()
    argovis_ok = test_argovis()
    print("\n===============================", flush=True)
    print(f"SUMMARY: ERDDAP OK: {erddap_ok} | ARGOVIS OK: {argovis_ok}", flush=True)
    print("===============================", flush=True)
