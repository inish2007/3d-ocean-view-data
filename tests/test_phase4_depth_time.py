import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app

def test_timeline_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/ocean/timeline")
        assert resp.status_code == 200
        data = resp.json()
        
        assert "sst_timestamps" in data
        assert len(data["sst_timestamps"]) > 0
        assert "depth_range" in data
        assert data["depth_range"]["max"] > 1000
        assert "standard_layers" in data["depth_range"]
        assert 0 in data["depth_range"]["standard_layers"]
        assert 2000 in data["depth_range"]["standard_layers"]


def test_sst_with_time_query():
    with TestClient(app) as client:
        # First fetch available timestamp
        tl_resp = client.get("/api/ocean/timeline")
        latest_time = tl_resp.json()["latest_sst_time"]
        assert latest_time is not None
        
        resp = client.get(f"/api/ocean/sst?time={latest_time}")
        assert resp.status_code == 200
        data = resp.json()
        assert data["stats"]["count"] > 0
        assert len(data["grid"]) > 0


def test_observations_across_depth_slices():
    with TestClient(app) as client:
        depths_to_test = [0, 50, 150, 500, 1000, 2000]
        for d in depths_to_test:
            resp = client.get(f"/api/observations?depth={d}")
            assert resp.status_code == 200
            data = resp.json()
            assert data["target_depth"] == float(d)
            assert data["count"] > 0
            
            # Verify every profile returned has valid depth metadata
            for p in data["profiles"]:
                assert "depth" in p
                assert "temperature" in p
                assert "salinity" in p
