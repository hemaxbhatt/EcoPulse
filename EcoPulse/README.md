# EcoPulse

EcoPulse is an air quality analysis and emissions forecasting application demonstrating Python FastAPI data calculations, Pandas calculations, and React time-series charting.

## Features
- Daily air quality indices (AQI), PM2.5, and CO2 database entries
- FastAPI backend using **Pandas** to calculate city summaries, health index counts, and trend series
- Interactive React SPA frontend plotting rolling timeline charts via Chart.js
- Emissions simulator projecting simulated AQI ratings based on scenario sliders

## Tech Stack
- **Backend:** Python FastAPI, SQLAlchemy, Pandas
- **Frontend:** React 18, Vite, Chart.js, Tailwind CSS
- **Database:** SQLite (`database.db` file)

## Installation & Running

### 1. Python Backend Setup
Create a virtual environment, install requirements, and run uvicorn:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\\Scripts\\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
Starts backend server on port `8000`.

### 2. Frontend React Setup
```bash
cd frontend
npm install
npm run dev
```
Starts development server on port `5173`.
Navigate to `http://localhost:5173` in your browser.
