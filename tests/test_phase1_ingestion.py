import os
import sys
import pytest
from fastapi.testclient import TestClient

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app
from backend.app.ingest.argovis_ingest import (
    get_argo_row_count,
    transform_argovis_data,
    upsert_argo_observations
)
from backend.app.ingest.erddap_ingest import (
    get_sst_row_count,
    transform_erddap_data,
    upsert_sst_grid
)
from backend.app.ingest.scheduler import start_scheduler, stop_scheduler, get_scheduler


def test_app_health_with_row_counts():
    with TestClient(app) as client:
        resp = client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert "counts" in data
        assert data["counts"]["argo_observations"] > 0
        assert data["counts"]["sst_grid"] > 0


def test_ingest_status_endpoint():
    with TestClient(app) as client:
        resp = client.get("/ingest/status")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "active"
        assert data["interval_minutes"] == 15
        assert data["counts"]["argo_observations"] > 0
        assert data["counts"]["sst_grid"] > 0


def test_scheduler_lifecycle():
    scheduler = start_scheduler(interval_minutes=15, run_immediately=False)
    assert scheduler.running
    job = scheduler.get_job("aquora_periodic_ingest")
    assert job is not None
    stop_scheduler()


def test_argo_upsert_idempotency():
    initial_count = get_argo_row_count()
    assert initial_count > 0
    
    # Mock single profile update
    sample_profile = [{
        "_id": "test_float_001",
        "timestamp": "2024-01-01T00:00:00Z",
        "geolocation": {"type": "Point", "coordinates": [80.0, 10.0]},
        "data_info": [["pressure", "temperature", "salinity"]],
        "data": [[5.0, 10.0], [28.5, 27.2], [34.1, 34.5]]
    }]
    
    df = transform_argovis_data(sample_profile)
    assert len(df) == 2
    
    try:
        # Upsert once
        upserted_1 = upsert_argo_observations(df)
        assert upserted_1 == 2
        count_after_first = get_argo_row_count()
        
        # Upsert again with modified temperature (same profile_id + depth)
        sample_profile[0]["data"][1] = [29.0, 27.8]
        df_updated = transform_argovis_data(sample_profile)
        upserted_2 = upsert_argo_observations(df_updated)
        assert upserted_2 == 2
        
        count_after_second = get_argo_row_count()
        # Row count must NOT increase because it updated the existing rows
        assert count_after_first == count_after_second
    finally:
        from backend.database import SessionLocal
        from backend.models import ArgoObservation
        db = SessionLocal()
        db.query(ArgoObservation).filter(ArgoObservation.profile_id == "test_float_001").delete()
        db.commit()
        db.close()


def test_sst_upsert_idempotency():
    initial_count = get_sst_row_count()
    assert initial_count > 0
    
    # Mock ERDDAP grid response
    sample_erddap = {
        "table": {
            "columnNames": ["time", "depth", "latitude", "longitude", "sst"],
            "rows": [
                ["2024-01-01T12:00:00Z", 0.0, 10.0, 80.0, 28.5],
                ["2024-01-01T12:00:00Z", 0.0, 10.0, 81.0, 28.7]
            ]
        }
    }
    
    df = transform_erddap_data(sample_erddap)
    assert len(df) == 2
    
    try:
        # Upsert once
        upserted_1 = upsert_sst_grid(df)
        assert upserted_1 == 2
        count_after_first = get_sst_row_count()
        
        # Upsert again with new SST value for identical (time, lat, lon)
        sample_erddap["table"]["rows"][0][4] = 29.1
        df_updated = transform_erddap_data(sample_erddap)
        upserted_2 = upsert_sst_grid(df_updated)
        assert upserted_2 == 2
        
        count_after_second = get_sst_row_count()
        # Row count must NOT increase
        assert count_after_first == count_after_second
    finally:
        from backend.database import SessionLocal
        from backend.models import SSTGrid
        db = SessionLocal()
        db.query(SSTGrid).filter(SSTGrid.latitude == 10.0, SSTGrid.longitude.in_([80.0, 81.0])).delete()
        db.commit()
        db.close()
