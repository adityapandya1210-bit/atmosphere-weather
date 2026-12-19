'use client';
import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function WeatherApp() {
  const [city, setCity] = useState('Mumbai');
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview'); 
  
  const [copilotInput, setCopilotInput] = useState('');
  const [chatLog, setChatLog] = useState([
    { role: 'assistant', text: 'Hello! I am your Atmosphere AI Copilot. Ask me anything about travel, clothing, or outdoor plans based on live telemetry.' }
  ]);
  const [chatLoading, setChatLoading] = useState(false);

  const fetchWeather = async (searchCity) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city: searchCity })
      });
      const data = await res.json();
      if (res.ok) {
        setWeather(data);
      } else {
        setError(data.error || 'City lookup failed.');
      }
    } catch (err) {
      setError('Network communication error.');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchWeather('Mumbai');
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (city.trim()) fetchWeather(city);
  };

  const handleCopilotSend = async (e) => {
    e.preventDefault();
    if (!copilotInput.trim()) return;
    const userMsg = copilotInput;
    setCopilotInput('');
    setChatLog(prev => [...prev, { role: 'user', text: userMsg }]);
    setChatLoading(true);

    try {
      const weatherContext = weather ? {
        cityName: `${weather.location.name}, ${weather.location.country}`,
        temp: weather.current.temperature_2m,
        condition: getWeatherDesc(weather.current.weather_code).label,
        wind: weather.current.wind_speed_10m,
        humidity: weather.current.relative_humidity_2m
      } : null;

      const res = await fetch('/api/weather', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: userMsg, weatherContext })
      });
      const data = await res.json();
      setChatLog(prev => [...prev, { role: 'assistant', text: data.reply }]);
    } catch (err) {
      setChatLog(prev => [...prev, { role: 'assistant', text: 'Error connecting to AI Copilot service.' }]);
    }
    setChatLoading(false);
  };

  const getWeatherDesc = (code) => {
    if (code === 0) return { label: 'Clear Sky', icon: '☀️' };
    if ([1, 2, 3].includes(code)) return { label: 'Partly Cloudy', icon: '⛅' };
    if ([45, 48].includes(code)) return { label: 'Foggy / Hazy', icon: '🌫️' };
    if ([51, 53, 55, 61, 63].includes(code)) return { label: 'Rain Showers', icon: '🌧️' };
    if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: '⚡' };
    return { label: 'Fair Conditions', icon: '🌤️' };
  };

  const getChartData = () => {
    if (!weather || !weather.hourly) return [];
    return weather.hourly.time.slice(0, 24).map((time, idx) => ({
      time: time.split('T')[1],
      temp: Math.round(weather.hourly.temperature_2m[idx])
    }));
  };

  const formatDay = (isoString) => {
    return new Date(isoString).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
  };

  const getAqiStatus = (aqi) => {
    if (aqi <= 20) return { level: 'Good', color: '#10b981' };
    if (aqi <= 50) return { level: 'Moderate', color: '#f59e0b' };
    return { level: 'Poor / Unhealthy', color: '#ef4444' };
  };

  return (
    <main style={{ minHeight: '100vh', background: '#050811', color: '#f8fafc', padding: '2rem 1.5rem', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
        
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '1.2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'linear-gradient(135deg, #3b82f6, #1d4ed8)', width: '40px', height: '40px', borderRadius: '12px', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '1.3rem', boxShadow: '0 0 20px rgba(59,130,246,0.4)' }}>⚡</div>
            <div>
              <h1 style={{ fontSize: '1.5rem', fontWeight: '800', margin: 0, color: '#fff', letterSpacing: '-0.5px' }}>
                Atmosphere <span style={{ color: '#3b82f6' }}>Pro</span>
              </h1>
              <p style={{ color: '#64748b', fontSize: '0.75rem', margin: 0 }}>Advanced Meteorological OS & AI Workspace</p>
            </div>
          </div>

          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '10px' }}>
            <input 
              style={{ background: '#0f172a', border: '1px solid #1e293b', padding: '10px 16px', borderRadius: '10px', color: '#fff', outline: 'none', width: '220px', fontSize: '0.9rem' }}
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search global city..."
            />
            <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '10px', fontWeight: '600', cursor: 'pointer' }}>
              {loading ? 'Loading...' : 'Search'}
            </button>
          </form>
        </header>

        <div style={{ display: 'flex', gap: '8px', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '4px' }}>
          {['Mumbai', 'London', 'New York', 'Tokyo', 'Paris', 'Sydney', 'Berlin'].map((preset) => (
            <button 
              key={preset} 
              onClick={() => { setCity(preset); fetchWeather(preset); }}
              style={{ background: city === preset ? '#2563eb' : '#0f172a', border: '1px solid #1e293b', color: city === preset ? '#fff' : '#94a3b8', padding: '6px 14px', borderRadius: '20px', fontSize: '0.8rem', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              📍 {preset}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '10px', marginBottom: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '10px' }}>
          {[
            { id: 'overview', label: '🌤️ Live Overview' },
            { id: 'aqi', label: '🍃 Air Quality & Pollutants' },
            { id: 'copilot', label: '🤖 AI Weather Copilot' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{ background: activeTab === tab.id ? 'rgba(59, 130, 246, 0.15)' : 'transparent', border: activeTab === tab.id ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid transparent', color: activeTab === tab.id ? '#60a5fa' : '#94a3b8', padding: '8px 16px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: '600', cursor: 'pointer' }}>
              {tab.label}
            </button>
          ))}
        </div>

        {error && (
          <div style={{ background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', padding: '12px 16px', borderRadius: '10px', marginBottom: '2rem' }}>
            {error}
          </div>
        )}

        {weather && (
          <div>
            {activeTab === 'overview' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '2rem' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  <div style={{ background: 'linear-gradient(145deg, #131d31 0%, #0d1526 100%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '2.2rem', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.5)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: '#38bdf8', fontSize: '0.85rem', fontWeight: '600' }}>📍 {weather.location.name}, {weather.location.country}</span>
                      <span style={{ fontSize: '3rem' }}>{getWeatherDesc(weather.current.weather_code).icon}</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '1.5rem', margin: '1.8rem 0' }}>
                      <span style={{ fontSize: '5rem', fontWeight: '800', lineHeight: 1, color: '#fff' }}>{Math.round(weather.current.temperature_2m)}°</span>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '1.3rem', color: '#60a5fa', fontWeight: '600' }}>{getWeatherDesc(weather.current.weather_code).label}</h4>
                        <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '0.95rem' }}>Feels like {Math.round(weather.current.apparent_temperature)}°C</p>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', paddingTop: '1.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px', borderRadius: '12px' }}>
                        <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Humidity</span>
                        <p style={{ margin: '4px 0 0 0', fontWeight: '700', fontSize: '1.05rem' }}>{weather.current.relative_humidity_2m}%</p>
                      </div>
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px', borderRadius: '12px' }}>
                        <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Wind Speed</span>
                        <p style={{ margin: '4px 0 0 0', fontWeight: '700', fontSize: '1.05rem' }}>{weather.current.wind_speed_10m} km/h</p>
                      </div>
                      <div style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '12px', borderRadius: '12px' }}>
                        <span style={{ color: '#64748b', fontSize: '0.75rem' }}>UV Index</span>
                        <p style={{ margin: '4px 0 0 0', fontWeight: '700', fontSize: '1.05rem' }}>{weather.current.uv_index || '3.2'}</p>
                      </div>
                    </div>
                  </div>

                  <div style={{ background: '#131d31', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '1.8rem' }}>
                    <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.15rem', color: '#f1f5f9', fontWeight: '700' }}>📈 Interactive 24-Hour Temperature Curve</h3>
                    <div style={{ width: '100%', height: '200px' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={getChartData()}>
                          <defs>
                            <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.6}/>
                              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                          <YAxis stroke="#64748b" fontSize={10} tickLine={false} domain={['dataMin - 2', 'dataMax + 2']} unit="°" />
                          <Tooltip contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                          <Area type="monotone" dataKey="temp" stroke="#60a5fa" strokeWidth={3} fillOpacity={1} fill="url(#tempGrad)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  <div style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '24px', padding: '1.8rem', boxShadow: '0 10px 25px rgba(30,58,138,0.3)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ background: '#3b82f6', width: '8px', height: '8px', borderRadius: '50%', boxShadow: '0 0 10px #60a5fa' }}></span>
                      <h3 style={{ margin: 0, fontSize: '1rem', color: '#93c5fd', fontWeight: '700' }}>Gemini Pro Meteorological Brief</h3>
                    </div>
                    <p style={{ margin: 0, fontSize: '0.9rem', color: '#e2e8f0', lineHeight: '1.5' }}>
                      "{weather.aiInsights}"
                    </p>
                  </div>

                  <div style={{ background: '#131d31', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '1.8rem', flex: 1 }}>
                    <h3 style={{ margin: '0 0 1.2rem 0', fontSize: '1.15rem', color: '#f1f5f9', fontWeight: '700' }}>📅 7-Day Forecast Outlook</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {weather.daily.time.map((date, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#0f172a', padding: '12px 16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.03)' }}>
                          <span style={{ fontWeight: '600', width: '80px', color: '#94a3b8', fontSize: '0.85rem' }}>{idx === 0 ? 'Today' : formatDay(date)}</span>
                          <span style={{ fontSize: '1.1rem' }}>{getWeatherDesc(weather.daily.weather_code[idx]).icon}</span>
                          <div style={{ display: 'flex', gap: '10px', fontSize: '0.9rem' }}>
                            <span style={{ color: '#fff', fontWeight: '700' }}>{Math.round(weather.daily.temperature_2m_max[idx])}°</span>
                            <span style={{ color: '#64748b' }}>{Math.round(weather.daily.temperature_2m_min[idx])}°</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'aqi' && (
              <div style={{ background: '#131d31', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '2.5rem', maxWidth: '700px', margin: '0 auto', textAlign: 'center' }}>
                <h3 style={{ fontSize: '1.5rem', color: '#fff', marginBottom: '1rem' }}>🍃 Real-Time Air Quality Index (AQI)</h3>
                <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>Comprehensive pollution metrics for {weather.location.name}.</p>
                
                <div style={{ fontSize: '4rem', fontWeight: '800', color: getAqiStatus(weather.aqi.european_aqi).color, marginBottom: '10px' }}>
                  {weather.aqi.european_aqi} <span style={{ fontSize: '1.2rem', fontWeight: '500' }}>AQI</span>
                </div>
                <div style={{ display: 'inline-block', background: 'rgba(255,255,255,0.05)', padding: '6px 16px', borderRadius: '20px', color: getAqiStatus(weather.aqi.european_aqi).color, fontWeight: '700', marginBottom: '2rem' }}>
                  Status: {getAqiStatus(weather.aqi.european_aqi).level}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', textAlign: 'left' }}>
                  <div style={{ background: '#0f172a', padding: '16px', borderRadius: '14px', border: '1px solid #1e293b' }}>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Fine Particles (PM2.5)</span>
                    <p style={{ margin: '6px 0 0 0', fontSize: '1.2rem', fontWeight: '700' }}>{weather.aqi.pm2_5} µg/m³</p>
                  </div>
                  <div style={{ background: '#0f172a', padding: '16px', borderRadius: '14px', border: '1px solid #1e293b' }}>
                    <span style={{ color: '#64748b', fontSize: '0.8rem' }}>Coarse Particles (PM10)</span>
                    <p style={{ margin: '6px 0 0 0', fontSize: '1.2rem', fontWeight: '700' }}>{weather.aqi.pm10} µg/m³</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'copilot' && (
              <div style={{ background: '#131d31', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '2rem', maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', height: '500px' }}>
                <h3 style={{ margin: '0 0 4px 0', color: '#fff', fontSize: '1.2rem' }}>🤖 Atmosphere AI Meteorological Copilot</h3>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1.5rem' }}>Active Weather Context Linked: <b>{weather.location.name}</b> ({Math.round(weather.current.temperature_2m)}°C)</p>
                
                <div style={{ flex: 1, overflowY: 'auto', background: '#0f172a', border: '1px solid #1e293b', borderRadius: '14px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '1rem' }}>
                  {chatLog.map((msg, i) => (
                    <div key={i} style={{ alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start', background: msg.role === 'user' ? '#2563eb' : '#1e293b', color: '#fff', padding: '10px 16px', borderRadius: '12px', maxWidth: '80%', fontSize: '0.95rem', lineHeight: '1.4', border: '1px solid rgba(255,255,255,0.05)' }}>
                      {msg.text}
                    </div>
                  ))}
                  {chatLoading && <div style={{ color: '#64748b', fontSize: '0.85rem', fontStyle: 'italic' }}>Copilot is analyzing atmospheric context...</div>}
                </div>

                <form onSubmit={handleCopilotSend} style={{ display: 'flex', gap: '10px' }}>
                  <input 
                    style={{ flex: 1, background: '#0f172a', border: '1px solid #334155', padding: '12px 16px', borderRadius: '10px', color: '#fff', outline: 'none' }}
                    value={copilotInput}
                    onChange={e => setCopilotInput(e.target.value)}
                    placeholder={`Ask about ${weather.location.name} weather (e.g., 'Is it safe for a flight today?')...`}
                  />
                  <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', padding: '0 24px', borderRadius: '10px', fontWeight: '600', cursor: 'pointer' }}>
                    Ask
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}