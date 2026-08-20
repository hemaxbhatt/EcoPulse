from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, Date, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
import pandas as pd
import numpy as np
from datetime import datetime, timedelta

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# SQLite Setup
DATABASE_URL = "sqlite:///./database.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class AQIRecord(Base):
    __tablename__ = "aqi_records"
    id = Column(Integer, primaryKey=True, index=True)
    city = Column(String, index=True)
    date = Column(String, index=True)
    aqi = Column(Integer)
    pm25 = Column(Float)
    co2 = Column(Float)

Base.metadata.create_all(bind=engine)

# Seed Database if Empty
db = SessionLocal()
try:
    record_count = db.query(AQIRecord).count()
    if record_count == 0:
        cities = ["New York", "Los Angeles", "London"]
        start_date = datetime.now() - timedelta(days=120)
        
        records = []
        for city in cities:
            base_aqi = 45 if city == "London" else (60 if city == "New York" else 80)
            base_pm25 = 10 if city == "London" else (15 if city == "New York" else 22)
            base_co2 = 380 if city == "London" else (410 if city == "New York" else 430)
            
            for i in range(120):
                date_str = (start_date + timedelta(days=i)).strftime("%Y-%m-%d")
                
                # Seasonality + random noise
                cycle = np.sin(2 * np.pi * i / 30) * 15
                noise = np.random.normal(0, 8)
                
                aqi = int(base_aqi + cycle + noise)
                pm25 = float(base_pm25 + (cycle * 0.25) + np.random.normal(0, 2))
                co2 = float(base_co2 + (cycle * 0.5) + np.random.normal(0, 5))
                
                records.append(AQIRecord(
                    city=city,
                    date=date_str,
                    aqi=max(10, aqi),
                    pm25=max(2.0, pm25),
                    co2=max(300.0, co2)
                ))
        db.bulk_save_objects(records)
        db.commit()
finally:
    db.close()

# Pandas Operations
def get_dataframe():
    db = SessionLocal()
    try:
        query = db.query(AQIRecord).statement
        df = pd.read_sql(query, db.bind)
        return df
    finally:
        db.close()

@app.get("/api/summary")
def get_summary():
    df = get_dataframe()
    if df.empty:
        return {"error": "No records found"}

    # Compute stats using Pandas grouped by city
    grouped = df.groupby("city").agg(
        avg_aqi=("aqi", "mean"),
        max_pm25=("pm25", "max"),
        avg_co2=("co2", "mean")
    ).round(2).to_dict(orient="index")

    # Categorize AQI
    def categorize(aqi):
        if aqi <= 50: return "Good"
        elif aqi <= 100: return "Moderate"
        else: return "Unhealthy"

    df["status"] = df["aqi"].apply(categorize)
    status_counts = df.groupby(["city", "status"]).size().unstack(fill_value=0).to_dict(orient="index")

    return {
        "metrics": grouped,
        "categories": status_counts
    }

@app.get("/api/trends")
def get_trends(city: str = "New York"):
    df = get_dataframe()
    if df.empty:
        return []

    city_df = df[df["city"] == city].sort_values("date")
    return city_df[["date", "aqi", "pm25", "co2"]].to_dict(orient="records")

@app.post("/api/simulate")
def simulate_trends(multiplier: float):
    # Projects future values based on multiplier trends
    df = get_dataframe()
    if df.empty:
        return []

    recent = df.sort_values("date").groupby("city").tail(10)
    
    simulation = []
    cities = df["city"].unique()
    
    for city in cities:
        city_recent = recent[recent["city"] == city]
        avg_aqi = city_recent["aqi"].mean()
        avg_co2 = city_recent["co2"].mean()
        
        simulated_aqi = int(avg_aqi * multiplier)
        simulated_co2 = float(avg_co2 * multiplier)
        
        simulation.append({
            "city": city,
            "current_aqi": int(avg_aqi),
            "simulated_aqi": simulated_aqi,
            "current_co2": float(avg_co2),
            "simulated_co2": simulated_co2,
            "status": "Increase" if multiplier > 1.0 else "Decrease"
        })

    return simulation
