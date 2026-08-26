import os
import sys
import sqlite3
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app

def test_comparison_endpoint_real_values():
    with TestClient(app) as client:
        # Sample float in Bay of Bengal
        test_lat = 8.725
        test_lon = 85.308
        resp = client.get(f"/api/comparison?lat={test_lat}&lon={test_lon}&depth=0")
        assert resp.status_code == 200
        data = resp.json()

        assert "model" in data
        assert "observation" in data
        assert "comparison" in data
        
        # Verify Model values
        assert data["model"]["value"] is not None
        assert data["model"]["unit"] == "°C"
        assert data["model"]["distance_km"] < 50 # 0.25 deg grid cell is ~28km max
        
        # Verify Observation values
        assert data["observation"]["value"] is not None
        assert data["observation"]["unit"] == "°C"
        assert data["observation"]["profile_id"] is not None
        
        # Verify Difference calculation: delta = model - observation
        model_val = data["model"]["value"]
        obs_val = data["observation"]["value"]
        expected_delta = round(model_val - obs_val, 2)
        assert data["comparison"]["difference"] == expected_delta
        assert data["comparison"]["absolute_difference"] == round(abs(expected_delta), 2)
        assert len(data["comparison"]["analysis"]) > 10


def test_comparison_cross_check_with_raw_sqlite_db():
    """
    Cross-check values returned from the comparison endpoint directly against raw SQLite rows.
    """
    db_path = os.path.join(os.path.dirname(__file__), "..", "backend", "ocean_data.db")
    con = sqlite3.connect(db_path)
    cur = con.cursor()

    with TestClient(app) as client:
        resp = client.get("/api/comparison?lat=10.9363&lon=83.4699&depth=0")
        assert resp.status_code == 200
        data = resp.json()

        model_lat = data["model"]["latitude"]
        model_lon = data["model"]["longitude"]
        model_val = data["model"]["value"]

        # Check raw sst_grid table
        raw_sst = cur.execute(
            "SELECT sst FROM sst_grid WHERE round(latitude, 3) = ? AND round(longitude, 3) = ?",
            (round(model_lat, 3), round(model_lon, 3))
        ).fetchone()
        assert raw_sst is not None
        assert round(raw_sst[0], 2) == model_val

        # Check raw argo_observations table
        obs_profile_id = data["observation"]["profile_id"]
        obs_depth = data["observation"]["depth"]
        obs_val = data["observation"]["value"]

        raw_argo = cur.execute(
            "SELECT temperature FROM argo_observations WHERE profile_id = ? AND round(depth, 2) = ?",
            (obs_profile_id, round(obs_depth, 2))
        ).fetchone()
        assert raw_argo is not None
        assert round(raw_argo[0], 2) == obs_val
    con.close()


def test_comparison_with_specific_profile_id():
    with TestClient(app) as client:
        # First get profile list
        list_resp = client.get("/api/observations")
        profiles = list_resp.json()["profiles"]
        first_prof = profiles[0]

        resp = client.get(
            f"/api/comparison?lat={first_prof['latitude']}&lon={first_prof['longitude']}&profile_id={first_prof['profile_id']}&depth=0"
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["observation"]["profile_id"] == first_prof["profile_id"]
        assert data["observation"]["distance_km"] == 0.0
