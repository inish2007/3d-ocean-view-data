import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app

def test_ocean_sst_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/ocean/sst?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
        assert resp.status_code == 200
        data = resp.json()
        
        assert data["variable"] == "sst"
        assert data["units"] == "°C"
        assert "stats" in data
        assert data["stats"]["count"] > 0
        assert data["stats"]["min"] is not None
        assert data["stats"]["max"] is not None
        assert data["stats"]["mean"] is not None
        assert len(data["grid"]) > 0
        
        first = data["grid"][0]
        assert "lat" in first
        assert "lon" in first
        assert "sst" in first
        assert 5.0 <= first["lat"] <= 20.0
        assert 75.0 <= first["lon"] <= 95.0


def test_ocean_sst_empty_bbox():
    with TestClient(app) as client:
        # Bbox in area with no data
        resp = client.get("/api/ocean/sst?min_lat=-50&max_lat=-40&min_lon=-100&max_lon=-90")
        assert resp.status_code == 200
        data = resp.json()
        assert data["stats"]["count"] == 0
        assert len(data["grid"]) == 0
