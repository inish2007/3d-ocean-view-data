import urllib.request
import urllib.error
import json
import concurrent.futures

def fetch(url, headers=None, timeout=6):
    req = urllib.request.Request(url, headers=headers or {'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            data = resp.read().decode('utf-8')
            return {"url": url, "status": resp.getcode(), "data": data, "error": None}
    except Exception as e:
        return {"url": url, "status": None, "data": None, "error": str(e)}

print("=== TESTING ARGOVIS API ===")
argovis_endpoints = [
    "https://argovis-api.colorado.edu/argo?box=[[75,5],[95,20]]&startDate=2024-01-01T00:00:00Z&endDate=2024-01-15T00:00:00Z",
    "https://argovis-api.colorado.edu/argo?polygon=[[75,5],[95,5],[95,20],[75,20],[75,5]]&startDate=2024-01-01T00:00:00Z&endDate=2024-01-15T00:00:00Z",
    "https://argovis-api.colorado.edu/argo?startDate=2024-01-01T00:00:00Z&endDate=2024-01-05T00:00:00Z",
    "https://argovis-api.colorado.edu/argo?startDate=2023-01-01T00:00:00Z&endDate=2023-01-05T00:00:00Z",
    "https://argovis-api.colorado.edu/argo/meta?platform=2902088",
    "https://argovis.colorado.edu/catalog/profiles"
]

for url in argovis_endpoints:
    res = fetch(url, timeout=8)
    if res["status"] == 200:
        print(f"[ARGOVIS SUCCESS] {url}")
        parsed = json.loads(res["data"])
        if isinstance(parsed, list):
            print(f"  Count: {len(parsed)} records")
            if len(parsed) > 0:
                print(f"  Sample record: {json.dumps(parsed[0])[:200]}...")
        else:
            print(f"  Response: {str(parsed)[:200]}...")
        break
    else:
        print(f"[ARGOVIS FAIL] {url}: {res['error']}")

print("\n=== TESTING ERDDAP GRIDDAP SERVERS ===")
erddap_endpoints = [
    # OceanWatch Central Pacific / Indian Ocean datasets
    "https://oceanwatch.pifsc.noaa.gov/erddap/griddap/CRW_sst_v3_1_monthly.json?sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    "https://oceanwatch.pifsc.noaa.gov/erddap/griddap/CRW_sst_v3_1_daily.json?sea_surface_temperature[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    "https://oceanwatch.pifsc.noaa.gov/erddap/griddap/esa-cci-sst-daily-v2-1.json?analysed_sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    # PacIOOS ERDDAP
    "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km.json?CRW_SST[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    "https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global.json?tmpsfc[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    # IOOS Sensors
    "https://erddap.sensors.ioos.us/erddap/griddap/index.html",
    # Coastwatch
    "https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41.json?analysed_sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    # Polarwatch
    "https://polarwatch.noaa.gov/erddap/griddap/jplMURSST41.json?analysed_sst[(last)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]",
    # NCEI
    "https://www.ncei.noaa.gov/erddap/griddap/OISST_v2_1_avhrr_only_daily.json?sst[(last)][(0.0)][(5.0):(5.0):(20.0)][(75.0):(5.0):(95.0)]"
]

with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:
    futures = {executor.submit(fetch, u, None, 6): u for u in erddap_endpoints}
    for f in concurrent.futures.as_completed(futures):
        res = f.result()
        if res["status"] == 200:
            print(f"[ERDDAP SUCCESS] {res['url']}")
            try:
                parsed = json.loads(res["data"])
                if "table" in parsed:
                    print(f"  Columns: {parsed['table']['columnNames']}")
                    print(f"  Rows count: {len(parsed['table']['rows'])}")
                    print(f"  Sample row: {parsed['table']['rows'][0] if parsed['table']['rows'] else 'empty'}")
            except:
                print(f"  Raw length: {len(res['data'])}")
        else:
            print(f"[ERDDAP FAIL] {res['url'][:60]}...: {res['error']}")
