import { useState, useEffect } from "react";
import "./App.css";
import { WiDaySunny, WiCloudy, WiRain, WiSnow } from "react-icons/wi";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000";

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [forecast, setForecast] = useState([]);
  const [dark, setDark] = useState(true);
  const [favorites, setFavorites] = useState([]);
  const [authMode, setAuthMode] = useState("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedCities = JSON.parse(localStorage.getItem("cities") || "[]");
    const savedUser = JSON.parse(localStorage.getItem("weatherUser") || "null");

    setUser(savedUser);

    if (!savedUser) {
      setFavorites(savedCities);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchUserFavorites(user);
    }
  }, [user]);

  const API_KEY = process.env.REACT_APP_API_KEY;

  const getIcon = (weatherMain) => {
    switch (weatherMain) {
      case "Clear":
        return <WiDaySunny size={72} className="card-icon" />;
      case "Clouds":
        return <WiCloudy size={72} className="card-icon" />;
      case "Rain":
        return <WiRain size={72} className="card-icon" />;
      case "Snow":
        return <WiSnow size={72} className="card-icon" />;
      default:
        return <WiDaySunny size={72} className="card-icon" />;
    }
  };

  const fetchUserFavorites = async (currentUser) => {
    if (!currentUser?.id) return;

    try {
      const response = await fetch(`${API_BASE_URL}/users/${currentUser.id}/favorites`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not load saved cities");
      }

      setFavorites(data.favorites || []);
    } catch (err) {
      setError(err.message);
    }
  };

  const syncLocalFavorites = async (currentUser) => {
    const savedCities = JSON.parse(localStorage.getItem("cities") || "[]");

    if (!currentUser?.id || savedCities.length === 0) {
      await fetchUserFavorites(currentUser);
      return;
    }

    await Promise.all(
      savedCities.map((cityName) =>
        fetch(`${API_BASE_URL}/users/${currentUser.id}/favorites`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ cityName }),
        })
      )
    );

    localStorage.removeItem("cities");
    await fetchUserFavorites(currentUser);
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setAuthLoading(true);
    setAuthMessage("");
    setAuthError("");

    try {
      const response = await fetch(`${API_BASE_URL}/${authMode}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Authentication failed");
      }

      setUser(data.user);
      localStorage.setItem("weatherUser", JSON.stringify(data.user));
      await syncLocalFavorites(data.user);
      setAuthMessage(data.message);
      setPassword("");
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setFavorites([]);
    localStorage.removeItem("weatherUser");
    setAuthMessage("");
    setAuthError("");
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
    } finally {
      setLoading(false);
    }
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
      } finally {
        setLoading(false);
      }
    });
  };

  const saveCity = async () => {
    if (!weather) return;
    if (!user) {
      setAuthError("Login to save cities to your profile");
      return;
    }

    const cityName = weather.name;
    if (favorites.some((favorite) => favorite.toLowerCase() === cityName.toLowerCase())) return;

    try {
      const response = await fetch(`${API_BASE_URL}/users/${user.id}/favorites`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ cityName }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not save city");
      }

      setFavorites((currentFavorites) => {
        if (currentFavorites.some((favorite) => favorite.toLowerCase() === cityName.toLowerCase())) {
          return currentFavorites;
        }

        return [...currentFavorites, cityName].sort();
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteCity = async (name) => {
    if (!user) {
      const updated = favorites.filter((c) => c !== name);
      setFavorites(updated);
      localStorage.setItem("cities", JSON.stringify(updated));
      return;
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/users/${user.id}/favorites/${encodeURIComponent(name)}`,
        {
          method: "DELETE",
        }
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not remove city");
      }

      setFavorites((currentFavorites) =>
        currentFavorites.filter((cityName) => cityName.toLowerCase() !== name.toLowerCase())
      );
    } catch (err) {
      setError(err.message);
    }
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
      <h1>Weather Dashboard</h1>

      <section className="auth-panel" aria-label="User account">
        {user ? (
          <div className="auth-user">
            <span>Signed in as {user.email}</span>
            <button className="btn-secondary" onClick={logout}>
              Logout
            </button>
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleAuthSubmit}>
            <div className="auth-tabs">
              <button
                type="button"
                className={authMode === "register" ? "auth-tab active" : "auth-tab"}
                onClick={() => setAuthMode("register")}
              >
                Register
              </button>
              <button
                type="button"
                className={authMode === "login" ? "auth-tab active" : "auth-tab"}
                onClick={() => setAuthMode("login")}
              >
                Login
              </button>
            </div>
            <div className="auth-fields">
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
              <input
                type="password"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={authMode === "register" ? "new-password" : "current-password"}
                minLength={6}
                required
              />
              <button className="btn-primary" type="submit" disabled={authLoading}>
                {authLoading ? "Please wait..." : authMode === "register" ? "Create account" : "Login"}
              </button>
            </div>
            {authMessage && <p className="auth-success">{authMessage}</p>}
            {authError && <p className="error">{authError}</p>}
          </form>
        )}
      </section>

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
          My Location
        </button>
        <button className="btn-secondary" onClick={() => setDark(!dark)}>
          {dark ? "Light Mode" : "Dark Mode"}
        </button>
      </div>

      {loading && <div className="spinner" />}
      {error && <p className="error">{error}</p>}

      {weather && (
        <div className="card">
          {getIcon(weather.icon)}
          <h2>{weather.name}</h2>
          <p className="weather-description">{weather.description}</p>

          <div className="card-stats">
            <div className="stat">
              <span className="stat-value">{weather.temp}C</span>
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
            {isSaved ? "Saved" : user ? "Save City" : "Login to Save"}
          </button>
        </div>
      )}

      {forecast.length > 0 && (
        <div className="forecast">
          {forecast.map((item, index) => (
            <div key={index} className="forecast-item">
              <p className="forecast-temp">{Math.round(item?.main?.temp)}C</p>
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
                  {favCity}
                </span>
                <button
                  className="btn-remove"
                  onClick={() => deleteCity(favCity)}
                  title={`Remove ${favCity}`}
                >
                  x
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
