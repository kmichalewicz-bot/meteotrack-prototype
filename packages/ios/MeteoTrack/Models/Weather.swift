import Foundation

struct WeatherData: Codable {
    var location: String
    var region: String
    var current: CurrentWeather
    var forecast: [DailyForecast]
    var summary: WeatherSummary
}

struct CurrentWeather: Codable {
    var temperature: Double
    var feelsLike: Double
    var humidity: Int
    var windSpeed: Double
    var windDirection: String
    var condition: WeatherCondition
    var pressure: Double
    var uvIndex: Int
    var updatedAt: Date?
}

struct DailyForecast: Codable, Identifiable {
    var id: String { date }
    var date: String
    var dayName: String
    var tempMax: Double
    var tempMin: Double
    var precipitation: Double
    var precipProbability: Int
    var windSpeed: Double
    var condition: WeatherCondition
    var frostRisk: Bool
    var humidity: Int

    var dateFormatted: String {
        let parts = date.split(separator: "-")
        guard parts.count == 3 else { return date }
        return "\(parts[2]).\(parts[1])"
    }
}

struct WeatherSummary: Codable {
    var avgTemp: Double
    var totalPrecipitation: Double
    var frostDays: Int
    var dominantCondition: WeatherCondition
}

enum WeatherCondition: String, Codable {
    case sunny, partly_cloudy, cloudy, overcast
    case rain_light, rain, rain_heavy
    case snow_light, snow, snow_heavy
    case thunderstorm, fog, wind

    var icon: String {
        switch self {
        case .sunny: return "sun.max.fill"
        case .partly_cloudy: return "cloud.sun.fill"
        case .cloudy: return "cloud.fill"
        case .overcast: return "smoke.fill"
        case .rain_light: return "cloud.drizzle.fill"
        case .rain: return "cloud.rain.fill"
        case .rain_heavy: return "cloud.heavyrain.fill"
        case .snow_light: return "cloud.snow.fill"
        case .snow, .snow_heavy: return "snowflake"
        case .thunderstorm: return "cloud.bolt.rain.fill"
        case .fog: return "cloud.fog.fill"
        case .wind: return "wind"
        }
    }

    var displayName: String {
        switch self {
        case .sunny: return "Słonecznie"
        case .partly_cloudy: return "Częściowe zachmurzenie"
        case .cloudy: return "Pochmurno"
        case .overcast: return "Całkowite zachmurzenie"
        case .rain_light: return "Lekki deszcz"
        case .rain: return "Deszcz"
        case .rain_heavy: return "Ulewny deszcz"
        case .snow_light: return "Lekki śnieg"
        case .snow: return "Śnieg"
        case .snow_heavy: return "Intensywny śnieg"
        case .thunderstorm: return "Burza"
        case .fog: return "Mgła"
        case .wind: return "Wietrznie"
        }
    }
}
