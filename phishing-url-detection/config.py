import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent


class Config:
    SECRET_KEY = os.environ.get("FLASK_SECRET_KEY") or os.urandom(32).hex()
    DATABASE_PATH = os.environ.get("DATABASE_PATH", str(BASE_DIR / "data" / "phishguard.db"))
    MODEL_PATH = os.environ.get("MODEL_PATH", str(BASE_DIR / "models" / "phishing_model.pkl"))
    DATASET_PATH = os.environ.get("DATASET_PATH", str(BASE_DIR / "dataset" / "phishing_urls_sample.csv"))
    MAX_URL_LENGTH = 2048
    DEBUG = os.environ.get("FLASK_DEBUG", "false").lower() == "true"
