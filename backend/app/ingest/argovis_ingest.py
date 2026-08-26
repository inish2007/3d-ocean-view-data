import os
import sys
import logging
from datetime import datetime, timezone
from typing import Dict, Any, List, Optional
import httpx
import pandas as pd
from sqlalchemy import func
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

# Support direct execution as script as well as package imports
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

try:
    from backend.database import SessionLocal, engine, Base
    from backend.models import ArgoObservation
except ImportError:
    from database import SessionLocal, engine, Base
    from models import ArgoObservation

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("argovis_ingest")


def fetch_argovis_profiles(
    box: str = "[[75,5],[95,20]]",
    start_date: str = "2024-01-01T00:00:00Z",
    end_date: str = "2024-01-15T00:00:00Z",
    timeout: float = 30.0
) -> List[Dict[str, Any]]:
    """
    Fetch Argo Float profiles from the Argovis API for a spatial bounding box and date range.
    """
    url = f"https://argovis-api.colorado.edu/argo?box={box}&startDate={start_date}&endDate={end_date}&data=all"
    headers = {"User-Agent": "AQUORA-3D-Ocean/1.0", "Accept": "application/json"}
    
    logger.info(f"Fetching Argo profiles from Argovis: box={box}, range={start_date} to {end_date}")
    
    with httpx.Client(timeout=timeout) as client:
        resp = client.get(url, headers=headers)
        resp.raise_for_status()
        profiles = resp.json()
        
    logger.info(f"Argovis API returned {len(profiles)} profiles.")
    return profiles if isinstance(profiles, list) else []


def transform_argovis_data(profiles: List[Dict[str, Any]]) -> pd.DataFrame:
    """
    Transform raw Argovis JSON profile documents into a standardized pandas DataFrame.
    Maps depth (pressure in dbar), temperature, salinity, and metadata per observation level.
    """
    records = []
    
    for p in profiles:
        prof_id = str(p.get("_id", ""))
        if not prof_id:
            continue
            
        float_id = prof_id.split("_")[0] if "_" in prof_id else prof_id
        timestamp_str = p.get("timestamp")
        
        geo = p.get("geolocation", {})
        coords = geo.get("coordinates", [None, None])
        if len(coords) >= 2:
            lon, lat = coords[0], coords[1]
        else:
            lon, lat = None, None
            
        if lat is None or lon is None or timestamp_str is None:
            continue

        data_info = p.get("data_info")
        data_arrays = p.get("data", [])
        
        if not data_info or not data_arrays:
            continue
            
        channel_names = data_info[0] if isinstance(data_info, list) and len(data_info) > 0 else []
        channel_map = {name: data_arrays[idx] for idx, name in enumerate(channel_names) if idx < len(data_arrays)}
        
        pressures = channel_map.get("pressure", [])
        temperatures = channel_map.get("temperature", [None] * len(pressures))
        salinities = channel_map.get("salinity", [None] * len(pressures))
        
        # Ensure all arrays are iterable
        if not isinstance(pressures, list):
            pressures = []
        if not isinstance(temperatures, list):
            temperatures = [None] * len(pressures)
        if not isinstance(salinities, list):
            salinities = [None] * len(pressures)
            
        for pres, temp, sal in zip(pressures, temperatures, salinities):
            if pres is None or pd.isna(pres):
                continue
                
            try:
                depth_val = float(pres)
                temp_val = float(temp) if temp is not None and not pd.isna(temp) else None
                sal_val = float(sal) if sal is not None and not pd.isna(sal) else None
            except (ValueError, TypeError):
                continue
                
            records.append({
                "profile_id": prof_id,
                "float_id": float_id,
                "timestamp": timestamp_str,
                "latitude": float(lat),
                "longitude": float(lon),
                "depth": depth_val,
                "temperature": temp_val,
                "salinity": sal_val,
                "data_source": "Argovis API"
            })
            
    if not records:
        return pd.DataFrame(columns=[
            "profile_id", "float_id", "timestamp", "latitude",
            "longitude", "depth", "temperature", "salinity", "data_source"
        ])
        
    df = pd.DataFrame(records)
    
    # Parse timestamps
    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True).dt.tz_convert(None)
    
    # Deduplicate within batch on unique constraint (profile_id, depth)
    df = df.drop_duplicates(subset=["profile_id", "depth"], keep="last")
    
    return df


def upsert_argo_observations(df: pd.DataFrame, batch_size: int = 500) -> int:
    """
    Upsert DataFrame records into the argo_observations SQLite table.
    If a record with (profile_id, depth) already exists, it updates the existing row.
    Never drops tables, never duplicates rows.
    """
    if df.empty:
        logger.warning("No Argo observation records to upsert.")
        return 0
        
    Base.metadata.create_all(bind=engine)
    total_upserted = 0
    
    # Convert DataFrame records to list of dicts with Python native types
    records = df.to_dict(orient="records")
    
    # Sanitize NaN values to None for SQL insertion
    for r in records:
        for k, v in r.items():
            if pd.isna(v):
                r[k] = None
                
    db = SessionLocal()
    try:
        for i in range(0, len(records), batch_size):
            chunk = records[i:i + batch_size]
            stmt = sqlite_insert(ArgoObservation).values(chunk)
            stmt = stmt.on_conflict_do_update(
                index_elements=["profile_id", "depth"],
                set_={
                    "float_id": stmt.excluded.float_id,
                    "timestamp": stmt.excluded.timestamp,
                    "latitude": stmt.excluded.latitude,
                    "longitude": stmt.excluded.longitude,
                    "temperature": stmt.excluded.temperature,
                    "salinity": stmt.excluded.salinity,
                    "data_source": stmt.excluded.data_source,
                }
            )
            db.execute(stmt)
            total_upserted += len(chunk)
            
        db.commit()
        logger.info(f"Successfully upserted {total_upserted} Argo observation rows.")
    except Exception as e:
        db.rollback()
        logger.error(f"Error during Argo upsert: {e}")
        raise
    finally:
        db.close()
        
    return total_upserted


def get_argo_row_count() -> int:
    """Return the total count of rows currently in argo_observations table."""
    db = SessionLocal()
    try:
        count = db.query(func.count(ArgoObservation.id)).scalar()
        return count or 0
    finally:
        db.close()


def ingest_argovis_data(
    box: str = "[[75,5],[95,20]]",
    start_date: str = "2024-01-01T00:00:00Z",
    end_date: str = "2024-01-15T00:00:00Z"
) -> Dict[str, Any]:
    """
    Main entry point for Argovis ingestion: Fetch -> Transform with pandas -> Upsert into SQLite.
    """
    logger.info("Starting Argovis ingestion pipeline...")
    try:
        profiles = fetch_argovis_profiles(box=box, start_date=start_date, end_date=end_date)
        df = transform_argovis_data(profiles)
        logger.info(f"Transformed data into {len(df)} distinct observation levels across {len(profiles)} profiles.")
        
        upserted = upsert_argo_observations(df)
        total_rows = get_argo_row_count()
        
        result = {
            "status": "success",
            "source": "Argovis API",
            "profiles_fetched": len(profiles),
            "rows_upserted": upserted,
            "total_table_rows": total_rows,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        logger.info(f"Argovis ingestion complete. Result: {result}")
        return result
    except Exception as e:
        logger.error(f"Argovis ingestion failed: {e}", exc_info=True)
        return {
            "status": "error",
            "source": "Argovis API",
            "error": str(e),
            "total_table_rows": get_argo_row_count(),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }


if __name__ == "__main__":
    res = ingest_argovis_data()
    print("\n--- Argovis Ingestion Summary ---")
    for k, v in res.items():
        print(f"  {k}: {v}")
