import { useState, useEffect } from 'react';
import { weatherAPI, authHelper } from '../api/api';
import { useNavigate } from 'react-router-dom';

function Dashboard() {
  const navigate = useNavigate();
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  useEffect(() => {
    if (!authHelper.isLoggedIn()) {
      navigate('/login');
      return;
    }

    const userInfo = authHelper.getUserFromToken();
    setUser(userInfo);
    fetchWeatherData();
  }, [navigate]);

  const fetchWeatherData = async () => {
    try {
      setLoading(true);
      const response = await weatherAPI.getComfortIndex();
      const raw = response.data;

      const normalizeCity = (c) => {
        // handle variations in API shape
        const weatherObj = c.weather || {};
        const tempObj = weatherObj.temperature || c.temperature || {};
        const windObj = weatherObj.windSpeed || c.windSpeed || {};

        return {
          cityName: c.cityName || c.city || c.name || c.cityLabel,
          country: c.country,
          cityCode: c.cityCode || c.city_id || c.id,
          rank: c.rank,
          comfortIndex: c.comfortIndex ?? raw.comfortIndex ?? null,
          weather: {
            description: weatherObj.description || c.description,
            icon: weatherObj.icon || c.icon,
          },
          // dashboard expects temperature.celsius
          temperature: {
            celsius: tempObj.celsius ?? tempObj.temp ?? tempObj.t ?? null,
          },
          humidity: weatherObj.humidity ?? c.humidity ?? null,
          windSpeed: windObj.ms ?? windObj.m_s ?? windObj.kmh ?? windObj.km_h ?? windObj.speed ?? null,
          cloudiness: weatherObj.cloudiness ?? c.cloudiness ?? weatherObj.clouds ?? null,
          // comfort breakdown keys
          breakdown: c.breakdown || c.comfortBreakdown || c.comfort_breakdown || null,
        };
      };

      let normalized = { ...raw };
      if (Array.isArray(raw.cities)) {
        normalized.cities = raw.cities.map(normalizeCity);
      } else if (raw.city || raw.cityName) {
        // single city object => wrap into array
        normalized.cities = [normalizeCity(raw)];
      }

      setWeatherData(normalized);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch weather data');
      console.error('Weather data error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    authHelper.logout();
  };

  const getComfortLevel = (score) => {
    if (score >= 80) return 'Excellent';
    if (score >= 70) return 'Very Good';
    if (score >= 60) return 'Good';
    if (score >= 50) return 'Moderate';
    if (score >= 40) return 'Fair';
    return 'Poor';
  };

  const getComfortColor = (score) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 70) return 'bg-lime-500';
    if (score >= 60) return 'bg-yellow-500';
    if (score >= 50) return 'bg-orange-500';
    if (score >= 40) return 'bg-red-500';
    return 'bg-red-700';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">
              🌤️ Weather Comfort Index
            </h1>
            {user && (
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-gray-700">Welcome, {user.firstName}!</span>
                <button 
                  onClick={() => navigate('/profile')} 
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200"
                >
                  Profile
                </button>
                <button 
                  onClick={handleLogout} 
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition duration-200"
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <button 
            onClick={fetchWeatherData} 
            disabled={loading}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <span>🔄</span>
            {loading ? 'Loading...' : 'Refresh Data'}
          </button>
          {weatherData && (
            <div className="flex items-center gap-2">
              <span className="text-gray-700 font-medium">Cache Status:</span>
              <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                weatherData.cacheStatus === 'HIT' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
              }`}>
                {weatherData.cacheStatus}
              </span>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
            <p className="text-gray-600">Loading weather data...</p>
          </div>
        ) : weatherData?.cities ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {weatherData.cities.map((city) => (
              <div key={city.cityCode || city.cityName} className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 overflow-hidden">
                <div className="relative">
                  <div className={`absolute top-4 right-4 ${getComfortColor(city.comfortIndex || 0)} text-white px-3 py-1 rounded-full font-bold text-sm`}>
                    #{city.rank || 'N/A'}
                  </div>
                  
                  <div className="p-6">
                    <h2 className="text-2xl font-bold text-gray-900 mb-1">{city.cityName}</h2>
                    <p className="text-gray-600 mb-4">{city.country}</p>
                    
                    <div className="flex items-center justify-center mb-4">
                      {city.weather?.icon && (
                        <img 
                          src={`https://openweathermap.org/img/wn/${city.weather.icon}@2x.png`}
                          alt={city.weather?.description || 'Weather icon'}
                          className="w-24 h-24"
                        />
                      )}
                    </div>
                    <p className="text-center text-gray-700 capitalize mb-4">
                      {city.weather?.description || 'No weather data'}
                    </p>

                    <div className="flex flex-col items-center mb-6">
                      <div className="relative w-32 h-32">
                        <svg className="transform -rotate-90 w-32 h-32">
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            stroke="currentColor"
                            strokeWidth="8"
                            fill="none"
                            className="text-gray-200"
                          />
                          <circle
                            cx="64"
                            cy="64"
                            r="56"
                            stroke="currentColor"
                            strokeWidth="8"
                            fill="none"
                            strokeDasharray={`${(city.comfortIndex || 0) * 3.51}, 351`}
                            className={getComfortColor(city.comfortIndex || 0).replace('bg-', 'text-')}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-3xl font-bold text-gray-900">{city.comfortIndex || 0}</span>
                          <span className="text-sm text-gray-600">/100</span>
                        </div>
                      </div>
                      <p className={`mt-2 font-semibold ${getComfortColor(city.comfortIndex || 0).replace('bg-', 'text-')}`}>
                        {getComfortLevel(city.comfortIndex || 0)}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm">🌡️ Temperature</span>
                        <p className="font-semibold text-gray-900">
                          {city.temperature?.celsius?.toFixed(1) || 'N/A'}°C
                        </p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm">💧 Humidity</span>
                        <p className="font-semibold text-gray-900">{city.humidity || 'N/A'}%</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm">💨 Wind</span>
                        <p className="font-semibold text-gray-900">{city.windSpeed || 'N/A'} m/s</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg">
                        <span className="text-gray-600 text-sm">☁️ Clouds</span>
                        <p className="font-semibold text-gray-900">{city.cloudiness || 'N/A'}%</p>
                      </div>
                    </div>

                    <div className="border-t pt-4">
                      <h4 className="font-semibold text-gray-900 mb-3">Comfort Breakdown</h4>
                      <div className="space-y-2">
                        {city.breakdown && Object.entries(city.breakdown).map(([key, value]) => (
                          <div key={key} className="flex items-center gap-2">
                            <span className="text-sm text-gray-600 w-24 capitalize">{key}</span>
                            <div className="flex-1 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${value}%` }}
                              ></div>
                            </div>
                            <span className="text-sm font-semibold text-gray-900 w-8">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <p className="text-gray-600 text-lg">No weather data available</p>
          </div>
        )}
      </main>
    </div>
  );
}

export default Dashboard;
