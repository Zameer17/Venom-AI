import { useState, useEffect } from 'react'
import { getCurrentWeather } from '../utils/weather.js'

export default function WeatherCard({ city = 'Mumbai' }) {
    const [weather, setWeather] = useState(null)
    const [error, setError] = useState(null)

    useEffect(() => {
        getCurrentWeather(city)
            .then(setWeather)
            .catch(() => setError('Weather unavailable'))
    }, [city])

    if (error) return <div style={s.card}><span style={s.err}>{error}</span></div>
    if (!weather) return <div style={s.card}><span style={s.muted}>Loading weather...</span></div>

    return (
        <div style={s.card}>
            <div style={s.row}>
                <span style={s.city}>{weather.city.toUpperCase()}</span>
                <span style={s.temp}>{weather.temp}°C</span>
            </div>
            <div style={s.row}>
                <span style={s.desc}>{weather.description}</span>
                <span style={s.muted}>feels {weather.feels_like}°C</span>
            </div>
            <div style={s.row}>
                <span style={s.muted}>💧 {weather.humidity}%</span>
                <span style={s.muted}>💨 {weather.wind} m/s</span>
            </div>
        </div>
    )
}

const s = {
    card: {
        background: '#111', border: '1px solid #2a2a2a',
        padding: '8px 12px', margin: '0 16px 8px',
        fontFamily: "'Courier New', monospace",
    },
    row: { display: 'flex', justifyContent: 'space-between', marginBottom: 3 },
    city: { fontSize: 10, color: '#888', letterSpacing: 2 },
    temp: { fontSize: 14, color: '#d0d0d0', fontWeight: 700 },
    desc: { fontSize: 10, color: '#777' },
    muted: { fontSize: 9, color: '#555' },
    err: { fontSize: 10, color: '#555' },
}