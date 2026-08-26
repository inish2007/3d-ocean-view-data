import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app

def test_get_observations_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/observations?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
        assert resp.status_code == 200
        data = resp.json()
        
        assert "count" in data
        assert data["count"] > 0
        assert "profiles" in data
        assert len(data["profiles"]) == data["count"]
        
        first = data["profiles"][0]
        assert "profile_id" in first
        assert "float_id" in first
        assert "latitude" in first
        assert "longitude" in first
        assert "temperature" in first or "surface_temp" in first
        assert "salinity" in first or "surface_salinity" in first
        assert 5.0 <= first["latitude"] <= 20.0
        assert 75.0 <= first["longitude"] <= 95.0


def test_get_observations_with_depth_filter():
    with TestClient(app) as client:
        resp = client.get("/api/observations?min_lat=5&max_lat=20&min_lon=75&max_lon=95&depth=100")
        assert resp.status_code == 200
        data = resp.json()
        assert data["target_depth"] == 100.0
        assert len(data["profiles"]) > 0
        
        for p in data["profiles"]:
            # Float should have returned closest depth level
            assert "depth" in p
            assert p["depth"] >= 0


def test_get_single_profile_detail():
    with TestClient(app) as client:
        # First get profile list
        list_resp = client.get("/api/observations")
        assert list_resp.status_code == 200
        profiles = list_resp.json()["profiles"]
        assert len(profiles) > 0
        
        profile_id = profiles[0]["profile_id"]
        detail_resp = client.get(f"/api/observations/{profile_id}")
        assert detail_resp.status_code == 200
        detail = detail_resp.json()
        
        assert detail["profile_id"] == profile_id
        assert "levels" in detail
        assert len(detail["levels"]) > 0
        assert "depth" in detail["levels"][0]
        assert "temperature" in detail["levels"][0]
        assert "salinity" in detail["levels"][0]


def test_get_nonexistent_profile():
    with TestClient(app) as client:
        resp = client.get("/api/observations/non_existent_profile_999")
        assert resp.status_code == 200
        data = resp.json()
        assert "error" in data or len(data.get("levels", [])) == 0
