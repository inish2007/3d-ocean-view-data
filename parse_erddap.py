import urllib.request
import re
import json

url = 'https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.html'
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
html = urllib.request.urlopen(req, timeout=10).read().decode('utf-8')

for match in re.finditer(r'name="([^"]+)"[^>]*value="([^"]*)"', html):
    print(match.group(1), "=>", match.group(2))
