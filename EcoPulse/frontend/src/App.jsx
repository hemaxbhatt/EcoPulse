import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export default function App() {
  const [summary, setSummary] = useState(null);
  const [trends, setTrends] = useState([]);
  const [selectedCity, setSelectedCity] = useState('New York');
  const [multiplier, setMultiplier] = useState(1.0);
  const [simResults, setSimResults] = useState(null);
  const [loading, setLoading] = useState(true);

  const API_URL = 'http://localhost:8000/api';

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const sumRes = await axios.get(`${API_URL}/summary`);
        setSummary(sumRes.data);

        const trendRes = await axios.get(`${API_URL}/trends`, {
          params: { city: selectedCity }
        });
        setTrends(trendRes.data);
      } catch (err) {
        console.error('Failed to connect to FastAPI backend', err);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, [selectedCity]);

  const handleSimulate = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/simulate`, null, {
        params: { multiplier }
      });
      setSimResults(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const chartData = {
    labels: trends.map(t => t.date),
    datasets: [
      {
        label: 'AQI Index',
        data: trends.map(t => t.aqi),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        tension: 0.1
      },
      {
        label: 'PM2.5 Conc.',
        data: trends.map(t => t.pm25),
        borderColor: 'rgb(249, 115, 22)',
        backgroundColor: 'rgba(249, 115, 22, 0.5)',
        tension: 0.1
      }
    ]
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: `AQI and PM2.5 Concentrations over 120 Days: ${selectedCity}`
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar Header */}
      <header className="bg-white border-b sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <span className="text-2xl font-black text-emerald-600">🍃 EcoPulse</span>
          <span className="text-xs font-bold text-slate-400 bg-slate-100 px-3 py-1 rounded-full uppercase tracking-wider">FastAPI + Pandas Sync</span>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        
        {/* Top Banner */}
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h1 className="text-4xl md:text-5xl font-black mb-4 tracking-tight leading-none text-slate-900">
            Air Quality <span className="text-emerald-600">Trends</span> Analyzer
          </h1>
          <p className="text-slate-500 text-sm md:text-base">
            Statistical computations, rolling averages, and peak PM2.5 monitoring calculated using Python Pandas data science engines.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-20 text-slate-400 font-semibold">Connecting to local FastAPI server...</div>
        ) : (
          <div className="flex flex-col gap-8">
            
            {/* Stats Summary Panel */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Object.entries(summary?.metrics || {}).map(([city, data]) => (
                <div key={city} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-wider block">{city}</span>
                  <div className="flex justify-between items-baseline mt-4 border-b border-slate-50 pb-3">
                    <span className="text-xs font-bold text-slate-500">Average AQI</span>
                    <span className="text-2xl font-black text-slate-900">{data.avg_aqi}</span>
                  </div>
                  <div className="flex justify-between items-baseline mt-3 border-b border-slate-50 pb-3">
                    <span className="text-xs font-bold text-slate-500">Peak PM2.5</span>
                    <span className="text-lg font-black text-orange-500">{data.max_pm25} µg/m³</span>
                  </div>
                  <div className="flex justify-between items-baseline mt-3">
                    <span className="text-xs font-bold text-slate-500">Average CO2</span>
                    <span className="text-sm font-black text-slate-700">{data.avg_co2} ppm</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Main Interactive Charts & Simulator section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              {/* Left Column: Historical line charts */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-lg text-slate-900">Historical Time Series</h3>
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    className="border text-xs rounded-lg p-2 font-bold bg-white focus:outline-none"
                  >
                    <option value="New York">New York</option>
                    <option value="Los Angeles">Los Angeles</option>
                    <option value="London">London</option>
                  </select>
                </div>

                <div className="w-full h-80 flex items-center justify-center">
                  <Line data={chartData} options={chartOptions} />
                </div>
              </div>

              {/* Right Column: Simulator */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
                <h3 className="font-bold text-lg text-slate-900 border-b pb-3">Emission Simulator</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Adjust the emission multiplier to project changes in future AQI levels.
                </p>

                <form onSubmit={handleSimulate} className="flex flex-col gap-4 mt-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Multiplier: {multiplier}x</label>
                    <input
                      type="range"
                      min="0.5"
                      max="2.0"
                      step="0.1"
                      value={multiplier}
                      onChange={(e) => setMultiplier(parseFloat(e.target.value))}
                      className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                    />
                  </div>
                  <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition uppercase shadow-sm">
                    Run Projection
                  </button>
                </form>

                {#if simResults}
                  <div className="flex flex-col gap-3 mt-4 border-t border-slate-100 pt-4 max-h-56 overflow-y-auto">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Projection Results</span>
                    {#each simResults as sim}
                      <div className="flex justify-between items-center text-xs border-b border-slate-50 pb-2 last:border-0">
                        <div>
                          <strong className="block text-slate-800">{sim.city}</strong>
                          <span className="text-[10px] text-slate-400">CO2: {sim.current_co2.toFixed(1)} → {sim.simulated_co2.toFixed(1)} ppm</span>
                        </div>
                        <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                          sim.simulated_aqi > sim.current_aqi ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        }`}>
                          AQI: {sim.simulated_aqi}
                        </span>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>

            </div>

          </div>
        )}

      </main>
    </div>
  );
}
