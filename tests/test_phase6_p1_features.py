import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app

def test_salinity_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/ocean/salinity?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
        assert resp.status_code == 200
        data = resp.json()
        assert data["variable"] == "salinity"
        assert data["units"] == "PSU"
        assert len(data["grid"]) > 0
        assert 30.0 <= data["stats"]["mean"] <= 37.0


def test_chlorophyll_endpoint():
    with TestClient(app) as client:
        resp = client.get("/api/ocean/chlorophyll?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
        assert resp.status_code == 200
        data = resp.json()
        assert data["variable"] == "chlorophyll"
        assert data["units"] == "mg/m³"
        assert len(data["grid"]) > 0
        assert data["stats"]["min"] >= 0.0


def test_currents_endpoint_vector_field():
    with TestClient(app) as client:
        resp = client.get("/api/ocean/currents?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
        assert resp.status_code == 200
        data = resp.json()
        assert data["variable"] == "currents"
        assert data["units"] == "m/s"
        assert "vectors" in data
        assert len(data["vectors"]) > 0
        
        first = data["vectors"][0]
        assert "u" in first
        assert "v" in first
        assert "speed" in first
        assert "heading" in first
        assert 0.0 <= first["heading"] <= 360.0
