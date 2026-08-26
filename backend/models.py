from sqlalchemy import Column, Integer, Float, String, DateTime, Index, UniqueConstraint
from datetime import datetime, timezone

try:
    from backend.database import Base
except ImportError:
    from database import Base

def utc_now():
    return datetime.now(timezone.utc)

class ArgoObservation(Base):
    """
    Argo Float In-situ Observations Table.
    Stores vertical profiles: depth (pressure), temperature, salinity with geolocation and timestamp.
    """
    __tablename__ = "argo_observations"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    profile_id = Column(String, index=True, nullable=False)   # e.g., "2902775_184"
    float_id = Column(String, index=True, nullable=True)      # e.g., "2902775"
    timestamp = Column(DateTime, index=True, nullable=False)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    depth = Column(Float, nullable=False, index=True)         # pressure in dbar (~ depth in meters)
    temperature = Column(Float, nullable=True)               # degrees Celsius
    salinity = Column(Float, nullable=True)                  # Practical Salinity Units (PSU)
    data_source = Column(String, default="Argovis API")
    created_at = Column(DateTime, default=utc_now)

    # Unique constraint for upsert operations: one measurement per profile + depth level
    __table_args__ = (
        UniqueConstraint('profile_id', 'depth', name='uq_profile_depth'),
        Index('idx_argo_geo_depth', 'latitude', 'longitude', 'depth'),
    )


class SSTGrid(Base):
    """
    NOAA ERDDAP Gridded Satellite Sea Surface Temperature (SST).
    Serves as the model / reference grid layer for spatial comparison.
    """
    __tablename__ = "sst_grid"

    id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    time = Column(DateTime, index=True, nullable=False)
    latitude = Column(Float, nullable=False, index=True)
    longitude = Column(Float, nullable=False, index=True)
    sst = Column(Float, nullable=False)                       # degrees Celsius
    data_source = Column(String, default="NOAA ERDDAP OISST")
    created_at = Column(DateTime, default=utc_now)

    # Unique constraint for upsert operations: one SST value per time + lat + lon cell
    __table_args__ = (
        UniqueConstraint('time', 'latitude', 'longitude', name='uq_time_lat_lon'),
        Index('idx_sst_geo', 'latitude', 'longitude'),
    )
