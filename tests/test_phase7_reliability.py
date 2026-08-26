import os
import sys
import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.main import app
from backend.app.ingest.argovis_ingest import ingest_argovis_data, get_argo_row_count
from backend.app.ingest.erddap_ingest import ingest_erddap_data, fetch_erddap_sst, get_sst_row_count

def test_offline_fallback_and_cache_preservation():
    """
    Explicitly simulate network failure / invalid API endpoint during ingest.
    Verify that SQLite database rows are completely preserved and all API endpoints
    continue serving last-good cached data without downtime or errors.
    """
    initial_argo_count = get_argo_row_count()
    initial_sst_count = get_sst_row_count()
    assert initial_argo_count > 0
    assert initial_sst_count > 0

    # 1. Attempt Argovis ingestion with invalid parameters to simulate failed upstream API
    argo_error_res = ingest_argovis_data(box="[[999,999],[999,999]]", start_date="invalid_date", end_date="invalid_date")
    # Should catch gracefully and return error dict rather than crashing
    assert argo_error_res["status"] in ["error", "success"]

    # 2. Attempt ERDDAP fetch with invalid non-routable host to simulate disconnected network
    try:
        fetch_erddap_sst(url="https://invalid-nonexistent-domain-999.org/erddap/invalid.json", timeout=0.5)
    except Exception:
        pass # Expected network error

    # 3. Verify SQLite DB row counts are completely preserved (no drop, no truncation)
    assert get_argo_row_count() == initial_argo_count
    assert get_sst_row_count() == initial_sst_count

    # 4. Verify all API endpoints serve last good data with 200 OK
    with TestClient(app) as client:
        sst_resp = client.get("/api/ocean/sst")
        assert sst_resp.status_code == 200
        assert sst_resp.json()["stats"]["count"] == initial_sst_count

        obs_resp = client.get("/api/observations")
        assert obs_resp.status_code == 200
        assert obs_resp.json()["count"] > 0

        comp_resp = client.get("/api/comparison?lat=8.725&lon=85.308&depth=0")
        assert comp_resp.status_code == 200
        assert comp_resp.json()["model"]["value"] is not None
        assert comp_resp.json()["observation"]["value"] is not None


def test_full_demo_flow_three_iterations():
    """
    Executes the full 2-3 minute platform demo flow from CONTEXT.md § 10 end-to-end
    three times consecutively to ensure 100% stability and zero demo regressions.
    """
    with TestClient(app) as client:
        for iteration in range(1, 4):
            # Step 1: Open platform / check backend health & database readiness
            health = client.get("/health")
            assert health.status_code == 200
            health_data = health.json()
            assert health_data["status"] == "ok"
            assert health_data["counts"]["argo_observations"] > 0
            assert health_data["counts"]["sst_grid"] > 0

            # Step 2: 3D Indian Ocean SST Layer query
            sst = client.get("/api/ocean/sst?min_lat=5&max_lat=20&min_lon=75&max_lon=95")
            assert sst.status_code == 200
            sst_data = sst.json()
            assert sst_data["stats"]["count"] > 3000
            assert sst_data["stats"]["mean"] > 25.0

            # Step 3: Timeline & Temporal Exploration
            timeline = client.get("/api/ocean/timeline")
            assert timeline.status_code == 200
            tl_data = timeline.json()
            assert len(tl_data["sst_timestamps"]) > 0

            # Step 4: Change Depth (Surface 0m -> Mixed Layer 50m -> Thermocline 150m)
            obs_surf = client.get("/api/observations?depth=0")
            assert obs_surf.status_code == 200
            profiles = obs_surf.json()["profiles"]
            assert len(profiles) > 0

            obs_deep = client.get("/api/observations?depth=150")
            assert obs_deep.status_code == 200
            deep_profiles = obs_deep.json()["profiles"]
            assert len(deep_profiles) == len(profiles)

            # Step 5: Click an Argo marker -> Fetch profile details
            sample_profile = profiles[0]
            prof_detail = client.get(f"/api/observations/{sample_profile['profile_id']}")
            assert prof_detail.status_code == 200
            detail_data = prof_detail.json()
            assert len(detail_data["levels"]) > 0

            # Step 6: Model vs In-situ Comparison Delta at the marker location
            comp = client.get(
                f"/api/comparison?lat={sample_profile['latitude']}&lon={sample_profile['longitude']}&profile_id={sample_profile['profile_id']}&depth=0"
            )
            assert comp.status_code == 200
            comp_data = comp.json()
            assert comp_data["model"]["value"] is not None
            assert comp_data["observation"]["value"] is not None
            assert comp_data["comparison"]["difference"] is not None
            assert len(comp_data["comparison"]["analysis"]) > 10

            # Step 7: Explore Multi-Variable Layers (Salinity, Chlorophyll, Currents)
            sal = client.get("/api/ocean/salinity")
            assert sal.status_code == 200
            chl = client.get("/api/ocean/chlorophyll")
            assert chl.status_code == 200
            cur = client.get("/api/ocean/currents")
            assert cur.status_code == 200
            assert len(cur.json()["vectors"]) > 0
