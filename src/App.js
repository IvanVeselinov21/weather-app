import { useState, useEffect } from "react";
import "./App.css";
import { WiDaySunny, WiCloudy, WiRain, WiSnow } from "react-icons/wi";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forecast, setForecast] = useState([]);
  const [dark, setDark] = useState(true);
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("cities"));
    if (saved) setFavorites(saved);
  }, []);

  const API_KEY = process.env.REACT_APP_API_KEY;

  const getIcon = (weatherMain) => {
    switch (weatherMain) {
      case "Clear":  return <WiDaySunny size={72} className="card-icon" />;
      case "Clouds": return <WiCloudy   size={72} className="card-icon" />;
      case "Rain":   return <WiRain     size={72} className="card-icon" />;
      case "Snow":   return <WiSnow     size={72} className="card-icon" />;
      default:       return <WiDaySunny size={72} className="card-icon" />;
    }
  };

  const getWeather = async (customCity) => {
    const query = customCity || city;
    if (!query) return;

    setLoading(true);
    setError("");
    setWeather(null);

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${query}&units=metric&appid=${API_KEY}`
      );
      const data = await response.json();

      if (data.cod !== 200) throw new Error("City not found");

      setWeather({
        name: data.name,
        temp: Math.round(data.main.temp),
        humidity: data.main.humidity,
        wind: data.wind.speed,
        icon: data.weather[0].main,
        description: data.weather[0].description,
      });

      const forecastRes = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${query}&units=metric&appid=${API_KEY}`
      );
      const forecastData = await forecastRes.json();
      setForecast(forecastData.list.slice(0, 5));
    } catch (err) {
      setError(err.message);
    }

    setLoading(false);
  };

  const getLocationWeather = () => {
    navigator.geolocation.getCurrentPosition(async (position) => {
      const { latitude, longitude } = position.coords;
      setLoading(true);
      setError("");
      setWeather(null);

      try {
        const response = await fetch(
          `https://api.openweathermap.org/data/2.5/weather?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
        );
        const data = await response.json();

        setWeather({
          name: data.name,
          temp: Math.round(data.main.temp),
          humidity: data.main.humidity,
          wind: data.wind.speed,
          icon: data.weather[0].main,
          description: data.weather[0].description,
        });

        const forecastRes = await fetch(
          `https://api.openweathermap.org/data/2.5/forecast?lat=${latitude}&lon=${longitude}&units=metric&appid=${API_KEY}`
        );
        const forecastData = await forecastRes.json();
        setForecast(forecastData.list.slice(0, 5));
      } catch (err) {
        setError("Could not fetch location weather");
      }

      setLoading(false);
    });
  };

  const saveCity = () => {
    if (!weather) return;
    const cityName = weather.name;
    if (favorites.includes(cityName)) return;
    const updated = [...favorites, cityName];
    setFavorites(updated);
    localStorage.setItem("cities", JSON.stringify(updated));
  };

  const deleteCity = (name) => {
    const updated = favorites.filter((c) => c !== name);
    setFavorites(updated);
    localStorage.setItem("cities", JSON.stringify(updated));
  };

  const loadCity = (cityName) => {
    setCity(cityName);
    getWeather(cityName);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") getWeather();
  };

  const isSaved = weather && favorites.includes(weather.name);

  const formatForecastTime = (dtTxt) => {
    const date = new Date(dtTxt);
    return date.toLocaleString("en-US", {
      weekday: "short",
      hour: "numeric",
      hour12: true,
    });
  };

  return (
    <div className={dark ? "app dark" : "app light"}>
      <h1>Weather Dashboard 🌤️</h1>

      
      <div className="search">
        <input
          type="text"
          placeholder="Enter city..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button className="btn-primary" onClick={() => getWeather()}>
          Search
        </button>
      </div>

      
      <div className="button-group">
        <button className="btn-secondary" onClick={getLocationWeather}>
          📍 My Location
        </button>
        <button className="btn-secondary" onClick={() => setDark(!dark)}>
          {dark ? "☀️ Light Mode" : "🌙 Dark Mode"}
        </button>
      </div>

      
      {loading && <div className="spinner" />}
      {error && <p className="error">⚠️ {error}</p>}

      
      {weather && (
        <div className="card">
          {getIcon(weather.icon)}
          <h2>{weather.name}</h2>
          <p style={{ opacity: 0.55, fontSize: 13, textTransform: "capitalize", marginBottom: 16 }}>
            {weather.description}
          </p>

          <div className="card-stats">
            <div className="stat">
              <span className="stat-value">{weather.temp}°C</span>
              <span className="stat-label">Temp</span>
            </div>
            <div className="stat">
              <span className="stat-value">{weather.humidity}%</span>
              <span className="stat-label">Humidity</span>
            </div>
            <div className="stat">
              <span className="stat-value">{weather.wind}</span>
              <span className="stat-label">m/s Wind</span>
            </div>
          </div>

          
          <button
            className="btn-save"
            onClick={saveCity}
            disabled={isSaved}
            style={{ opacity: isSaved ? 0.5 : 1, cursor: isSaved ? "default" : "pointer" }}
          >
            {isSaved ? "✓ Saved" : "⭐ Save City"}
          </button>
        </div>
      )}

      
      {forecast.length > 0 && (
        <div className="forecast">
          {forecast.map((item, index) => (
            <div key={index} className="forecast-item">
              <p className="forecast-temp">{Math.round(item?.main?.temp)}°C</p>
              <span className="forecast-time">{formatForecastTime(item?.dt_txt)}</span>
            </div>
          ))}
        </div>
      )}

      
      {favorites.length > 0 && (
        <div className="favorites-section">
          <p className="favorites-label">Saved Cities</p>
          <div className="favorites">
            {favorites.map((favCity, i) => (
              <div key={i} className="fav-item">
                <span onClick={() => loadCity(favCity)} className="city-name">
                  ⭐ {favCity}
                </span>
                <button
                  className="btn-remove"
                  onClick={() => deleteCity(favCity)}
                  title={`Remove ${favCity}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
