import os
import sys
import logging
from datetime import datetime, timezone
from typing import Dict, Any, Optional

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.interval import IntervalTrigger

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

try:
    from backend.app.ingest.argovis_ingest import ingest_argovis_data, get_argo_row_count
    from backend.app.ingest.erddap_ingest import ingest_erddap_data, get_sst_row_count
except ImportError:
    from argovis_ingest import ingest_argovis_data, get_argo_row_count
    from erddap_ingest import ingest_erddap_data, get_sst_row_count

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("aquora_scheduler")

_scheduler: Optional[BackgroundScheduler] = None


def run_all_ingestions() -> Dict[str, Any]:
    """
    Execute all ingestion pipelines (Argovis + ERDDAP) sequentially with error safety.
    """
    logger.info("==================================================")
    logger.info("SCHEDULED INGESTION CYCLE STARTING")
    logger.info("==================================================")
    
    start_time = datetime.now(timezone.utc)
    
    # 1. Ingest Argovis Argo float profiles
    try:
        argo_res = ingest_argovis_data()
    except Exception as e:
        logger.error(f"Scheduled Argovis ingestion failed: {e}", exc_info=True)
        argo_res = {"status": "error", "error": str(e)}
        
    # 2. Ingest NOAA ERDDAP SST grid
    try:
        sst_res = ingest_erddap_data()
    except Exception as e:
        logger.error(f"Scheduled ERDDAP ingestion failed: {e}", exc_info=True)
        sst_res = {"status": "error", "error": str(e)}
        
    end_time = datetime.now(timezone.utc)
    duration_sec = (end_time - start_time).total_seconds()
    
    summary = {
        "cycle_timestamp": start_time.isoformat(),
        "duration_seconds": round(duration_sec, 2),
        "argovis": argo_res,
        "erddap": sst_res,
        "current_counts": {
            "argo_observations": get_argo_row_count(),
            "sst_grid": get_sst_row_count()
        }
    }
    
    logger.info(f"Ingestion cycle completed in {duration_sec:.2f}s.")
    logger.info(f"Current DB row counts: argo_observations={summary['current_counts']['argo_observations']}, sst_grid={summary['current_counts']['sst_grid']}")
    logger.info("==================================================")
    
    return summary


def get_scheduler() -> BackgroundScheduler:
    """Get or create singleton BackgroundScheduler instance."""
    global _scheduler
    if _scheduler is None:
        _scheduler = BackgroundScheduler(daemon=True)
    return _scheduler


def start_scheduler(interval_minutes: int = 15, run_immediately: bool = False) -> BackgroundScheduler:
    """
    Start the APScheduler background runner to trigger ingestion every `interval_minutes`.
    """
    scheduler = get_scheduler()
    
    # Avoid duplicate jobs if already running
    if scheduler.get_job("aquora_periodic_ingest"):
        logger.info("Aquora ingestion scheduler job already registered.")
        if not scheduler.running:
            scheduler.start()
        return scheduler

    scheduler.add_job(
        func=run_all_ingestions,
        trigger=IntervalTrigger(minutes=interval_minutes),
        id="aquora_periodic_ingest",
        name=f"Ingest ocean data every {interval_minutes} minutes",
        replace_existing=True
    )
    
    if not scheduler.running:
        scheduler.start()
        logger.info(f"Background scheduler started: recurring every {interval_minutes} minutes.")
        
    if run_immediately:
        logger.info("Executing initial ingestion immediately...")
        run_all_ingestions()
        
    return scheduler


def stop_scheduler() -> None:
    """Gracefully shutdown the scheduler."""
    global _scheduler
    if _scheduler and _scheduler.running:
        logger.info("Shutting down background scheduler...")
        _scheduler.shutdown(wait=False)
        _scheduler = None
        logger.info("Background scheduler shut down successfully.")


if __name__ == "__main__":
    import time
    print("Starting AQUORA Ingestion Scheduler in standalone mode (15 min interval)...")
    sched = start_scheduler(interval_minutes=15, run_immediately=True)
    try:
        while True:
            time.sleep(1)
    except (KeyboardInterrupt, SystemExit):
        stop_scheduler()
        print("Scheduler stopped.")
