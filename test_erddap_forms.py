import urllib.request
import urllib.parse
import json

tests = [
    "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.csv?sst[(2024-01-01T12:00:00Z)][(0.0)][(5.125):(19.875)][(75.125):(94.875)]",
    "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.csv?sst[0][0][380:390][1020:1030]",
    "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.json?sst[(2024-01-01T12:00:00Z)][(0.0)][(5.125):(19.875)][(75.125):(94.875)]",
    "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.json?sst[(2024-01-01T12:00:00Z):1:(2024-01-01T12:00:00Z)][(0.0):1:(0.0)][(5.125):1:(19.875)][(75.125):1:(94.875)]",
    "https://erddap.sensors.ioos.us/erddap/griddap/index.json"
]

for url in tests:
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=8) as resp:
            data = resp.read().decode('utf-8')
            print(f"SUCCESS: {url[:80]}")
            print(data[:300])
            break
    except urllib.error.HTTPError as e:
        print(f"HTTP {e.code} for {url[:80]}")
        print("  Error Body:", e.read().decode('utf-8')[:200])
    except Exception as e:
        print(f"Error for {url[:80]}: {e}")
