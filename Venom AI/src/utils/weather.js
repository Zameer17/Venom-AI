const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY
const BASE = 'https://api.openweathermap.org/data/2.5'

export async function getCurrentWeather(city = 'Mumbai') {
    const res = await fetch(`${BASE}/weather?q=${city}&appid=${API_KEY}&units=metric`)
    const data = await res.json()
    if (data.cod !== 200) throw new Error(data.message)
    return {
        city: data.name,
        temp: Math.round(data.main.temp),
        feels_like: Math.round(data.main.feels_like),
        humidity: data.main.humidity,
        description: data.weather[0].description,
        wind: Math.round(data.wind.speed),
        icon: data.weather[0].main,
    }
}

export async function getForecast(city = 'Mumbai') {
    const res = await fetch(`${BASE}/forecast?q=${city}&appid=${API_KEY}&units=metric&cnt=5`)
    const data = await res.json()
    if (data.cod !== '200') throw new Error(data.message)
    return data.list.map(item => ({
        time: new Date(item.dt * 1000).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        temp: Math.round(item.main.temp),
        description: item.weather[0].description,
    }))
}

export function formatWeatherReply(w) {
    return `WEATHER · ${w.city.toUpperCase()}\n` +
        `Temperature: ${w.temp}°C  (feels like ${w.feels_like}°C)\n` +
        `Sky: ${w.description}\n` +
        `Humidity: ${w.humidity}%  Wind: ${w.wind} m/s`
}