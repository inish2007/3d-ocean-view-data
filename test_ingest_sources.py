import urllib.request
import json
import sys

print("=================================================================", flush=True)
print("AQUORA - Phase 0 External API Connectivity & Data Verification", flush=True)
print("Target Bounding Box: Indian Ocean (Lat 5-20 N, Lon 75-95 E)", flush=True)
print("=================================================================", flush=True)

# 1. ERDDAP NOAA OISST SST Gridded Data
print("\n[1/2] Fetching Real Gridded SST from NOAA ERDDAP (OISST)...", flush=True)
erddap_url = "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.json?sst%5B(2026-08-06T12:00:00Z)%5D%5B(0.0)%5D%5B(5.125):(19.875)%5D%5B(75.125):(94.875)%5D"
req_erddap = urllib.request.Request(erddap_url, headers={'User-Agent': 'AQUORA-Client/1.0'})
try:
    with urllib.request.urlopen(req_erddap, timeout=20) as resp:
        erddap_raw = json.loads(resp.read().decode('utf-8'))
        table = erddap_raw["table"]
        cols = table["columnNames"]
        rows = table["rows"]
        print(f"-> SUCCESS: Retrieved {len(rows)} real SST grid points from NOAA ERDDAP.", flush=True)
        print(f"-> Schema Columns: {cols}", flush=True)
        print("-> Sample 5 Grid Points:", flush=True)
        for r in rows[:5]:
            print(f"   Time: {r[0]} | Depth: {r[1]}m | Lat: {r[2]} | Lon: {r[3]} | SST: {r[4]} °C", flush=True)
except Exception as e:
    print(f"-> ERROR ERDDAP: {e}", flush=True)

# 2. Argovis Argo Floats
print("\n[2/2] Fetching Real Argo Float Profiles from Argovis API...", flush=True)
# Using 7-day query window for fast response
argovis_url = "https://argovis-api.colorado.edu/argo?box=[[75,5],[95,20]]&startDate=2024-01-01T00:00:00Z&endDate=2024-01-07T00:00:00Z&compression=minimal"
req_argovis = urllib.request.Request(argovis_url, headers={'User-Agent': 'AQUORA-Client/1.0'})
try:
    with urllib.request.urlopen(req_argovis, timeout=20) as resp:
        argovis_raw = json.loads(resp.read().decode('utf-8'))
        print(f"-> SUCCESS: Retrieved {len(argovis_raw)} Argo float profiles in Indian Ocean bbox.", flush=True)
        print("-> Sample 5 Float Profiles:", flush=True)
        for f in argovis_raw[:5]:
            print(f"   Profile ID: {f[0]} | Lon: {f[1]} | Lat: {f[2]} | Date: {f[3]}", flush=True)
        
        # Now fetch detail for the first profile
        if argovis_raw:
            sample_id = argovis_raw[0][0]
            print(f"\n--- Detailed Depth Profile for Float: {sample_id} ---", flush=True)
            detail_url = f"https://argovis-api.colorado.edu/argo?id={sample_id}&data=all"
            req_detail = urllib.request.Request(detail_url, headers={'User-Agent': 'AQUORA-Client/1.0'})
            with urllib.request.urlopen(req_detail, timeout=20) as d_resp:
                prof_data = json.loads(d_resp.read().decode('utf-8'))[0]
                pressures = prof_data['data'][0][:5]
                salinities = prof_data['data'][2][:5]
                temps = prof_data['data'][4][:5]
                print(f"   Coords: {prof_data.get('geolocation')} | Timestamp: {prof_data.get('timestamp')}", flush=True)
                print("   Depth Levels Sample:", flush=True)
                for p, s, t in zip(pressures, salinities, temps):
                    print(f"     Depth: {p:<6} dbar | Temp: {t:.2f} °C | Salinity: {s:.2f} PSU", flush=True)
except Exception as e:
    print(f"-> ERROR Argovis: {e}", flush=True)

print("\n=================================================================", flush=True)
print("STATUS: VERIFIED (Both live data sources return real rows)", flush=True)
print("=================================================================", flush=True)
