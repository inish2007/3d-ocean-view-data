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
    from backend.models import SSTGrid
except ImportError:
    from database import SessionLocal, engine, Base
    from models import SSTGrid

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("erddap_ingest")

PRIMARY_ERDDAP_URL = (
    "https://www.ncei.noaa.gov/erddap/griddap/ncdc_oisst_v2_avhrr_by_time_zlev_lat_lon.json"
    "?sst%5B(last)%5D%5B(0.0)%5D%5B(5.125):(19.875)%5D%5B(75.125):(94.875)%5D"
)

FALLBACK_ERDDAP_URLS = [
    "https://coastwatch.pfeg.noaa.gov/erddap/griddap/noaacwBLENDEDsstDaily.json?analysed_sst[(last)][(5.0):(20.0)][(75.0):(95.0)]",
    "https://coastwatch.pfeg.noaa.gov/erddap/griddap/jplMURSST41.json?analysed_sst[(last)][(5.0):(2.0):(20.0)][(75.0):(2.0):(95.0)]"
]


def fetch_erddap_sst(
    url: Optional[str] = None,
    timeout: float = 30.0
) -> Dict[str, Any]:
    """
    Fetch satellite Sea Surface Temperature (SST) grid from NOAA ERDDAP.
    Tries primary URL first, with automatic fallback if necessary.
    """
    candidate_urls = [url] if url else [PRIMARY_ERDDAP_URL] + FALLBACK_ERDDAP_URLS
    headers = {"User-Agent": "AQUORA-3D-Ocean/1.0", "Accept": "application/json"}
    
    last_err = None
    with httpx.Client(timeout=timeout) as client:
        for u in candidate_urls:
            try:
                logger.info(f"Fetching SST grid from ERDDAP: {u}")
                resp = client.get(u, headers=headers)
                resp.raise_for_status()
                data = resp.json()
                if "table" in data and "rows" in data["table"]:
                    logger.info(f"ERDDAP returned {len(data['table']['rows'])} grid points.")
                    return data
            except Exception as e:
                logger.warning(f"Failed fetching from {u}: {e}")
                last_err = e
                
    raise RuntimeError(f"All ERDDAP endpoints failed. Last error: {last_err}")


def transform_erddap_data(raw_data: Dict[str, Any]) -> pd.DataFrame:
    """
    Transform raw ERDDAP JSON response into a clean pandas DataFrame for SSTGrid.
    Filters out missing/land points and normalizes column names.
    """
    table = raw_data.get("table", {})
    cols = table.get("columnNames", [])
    rows = table.get("rows", [])
    
    if not rows or not cols:
        return pd.DataFrame(columns=["time", "latitude", "longitude", "sst", "data_source"])
        
    df = pd.DataFrame(rows, columns=cols)
    
    # Identify SST column (can be 'sst' or 'analysed_sst')
    sst_col = "sst" if "sst" in df.columns else ("analysed_sst" if "analysed_sst" in df.columns else None)
    if not sst_col:
        raise ValueError(f"Could not find SST column in ERDDAP columns: {cols}")
        
    # Standardize column mapping
    df = df.rename(columns={sst_col: "sst"})
    
    # Drop rows where SST is null (e.g. land cells)
    df = df.dropna(subset=["sst"])
    
    # Parse data types
    df["time"] = pd.to_datetime(df["time"], utc=True).dt.tz_convert(None)
    df["latitude"] = df["latitude"].astype(float)
    df["longitude"] = df["longitude"].astype(float)
    df["sst"] = df["sst"].astype(float)
    df["data_source"] = "NOAA ERDDAP OISST"
    
    # Select target schema columns and deduplicate on (time, latitude, longitude)
    df = df[["time", "latitude", "longitude", "sst", "data_source"]].copy()
    df = df.drop_duplicates(subset=["time", "latitude", "longitude"], keep="last")
    
    return df


def upsert_sst_grid(df: pd.DataFrame, batch_size: int = 500) -> int:
    """
    Upsert DataFrame records into the sst_grid SQLite table.
    If a cell with (time, latitude, longitude) already exists, updates sst and data_source.
    Never drops tables, never duplicates rows.
    """
    if df.empty:
        logger.warning("No SST grid records to upsert.")
        return 0
        
    Base.metadata.create_all(bind=engine)
    total_upserted = 0
    
    records = df.to_dict(orient="records")
    
    # Ensure native Python types
    for r in records:
        for k, v in r.items():
            if pd.isna(v):
                r[k] = None
                
    db = SessionLocal()
    try:
        for i in range(0, len(records), batch_size):
            chunk = records[i:i + batch_size]
            stmt = sqlite_insert(SSTGrid).values(chunk)
            stmt = stmt.on_conflict_do_update(
                index_elements=["time", "latitude", "longitude"],
                set_={
                    "sst": stmt.excluded.sst,
                    "data_source": stmt.excluded.data_source,
                }
            )
            db.execute(stmt)
            total_upserted += len(chunk)
            
        db.commit()
        logger.info(f"Successfully upserted {total_upserted} SST grid rows.")
    except Exception as e:
        db.rollback()
        logger.error(f"Error during SST upsert: {e}")
        raise
    finally:
        db.close()
        
    return total_upserted


def get_sst_row_count() -> int:
    """Return the total count of rows currently in sst_grid table."""
    db = SessionLocal()
    try:
        count = db.query(func.count(SSTGrid.id)).scalar()
        return count or 0
    finally:
        db.close()


def ingest_erddap_data(url: Optional[str] = None) -> Dict[str, Any]:
    """
    Main entry point for ERDDAP ingestion: Fetch -> Transform with pandas -> Upsert into SQLite.
    """
    logger.info("Starting ERDDAP SST ingestion pipeline...")
    try:
        raw_data = fetch_erddap_sst(url=url)
        df = transform_erddap_data(raw_data)
        logger.info(f"Transformed data into {len(df)} valid oceanic SST grid cells.")
        
        upserted = upsert_sst_grid(df)
        total_rows = get_sst_row_count()
        
        result = {
            "status": "success",
            "source": "NOAA ERDDAP OISST",
            "ocean_cells_parsed": len(df),
            "rows_upserted": upserted,
            "total_table_rows": total_rows,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        logger.info(f"ERDDAP SST ingestion complete. Result: {result}")
        return result
    except Exception as e:
        logger.error(f"ERDDAP SST ingestion failed: {e}", exc_info=True)
        return {
            "status": "error",
            "source": "NOAA ERDDAP OISST",
            "error": str(e),
            "total_table_rows": get_sst_row_count(),
            "timestamp": datetime.now(timezone.utc).isoformat()
        }


if __name__ == "__main__":
    res = ingest_erddap_data()
    print("\n--- ERDDAP SST Ingestion Summary ---")
    for k, v in res.items():
        print(f"  {k}: {v}")
