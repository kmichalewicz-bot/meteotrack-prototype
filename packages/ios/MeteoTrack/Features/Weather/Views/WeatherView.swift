import SwiftUI

struct WeatherView: View {
    @State private var forecast: [DayForecast] = DayForecast.sampleData

    struct DayForecast: Identifiable {
        let id = UUID()
        let dayName: String
        let date: String
        let tempMax: Double
        let tempMin: Double
        let precipitation: Double
        let precipProb: Int
        let windSpeed: Double
        let icon: String
        let frostRisk: Bool
        let humidity: Int
    }

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Current weather
                MTCard {
                    VStack(spacing: MTSpacing.md) {
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text("Poznań, Wielkopolska")
                                    .font(MTTypography.bodySmall)
                                    .foregroundStyle(.mtTextSecondary)
                                HStack(alignment: .top, spacing: 4) {
                                    Text("8")
                                        .font(.system(size: 72, weight: .ultraLight))
                                    Text("°C")
                                        .font(.system(size: 24, weight: .light))
                                        .padding(.top, 12)
                                }
                                .foregroundStyle(.mtTextPrimary)
                                Text("Częściowe zachmurzenie")
                                    .font(MTTypography.bodyMedium)
                                    .foregroundStyle(.mtTextSecondary)
                            }

                            Spacer()

                            Image(systemName: "cloud.sun.fill")
                                .font(.system(size: 64))
                                .symbolRenderingMode(.multicolor)
                        }

                        Divider()

                        HStack(spacing: MTSpacing.lg) {
                            weatherDetail(icon: "drop.fill", value: "65%", label: "Wilgotność")
                            weatherDetail(icon: "wind", value: "12 km/h", label: "Wiatr")
                            weatherDetail(icon: "barometer", value: "1013 hPa", label: "Ciśnienie")
                            weatherDetail(icon: "sun.max.fill", value: "2", label: "UV")
                        }
                    }
                }

                // Summary stats
                HStack(spacing: MTSpacing.sm) {
                    summaryCard(title: "Dziś", value: "8°C", icon: "thermometer.medium", color: MTColors.info)
                    summaryCard(title: "Śr. temp", value: "6.8°C", icon: "chart.line.uptrend.xyaxis", color: MTColors.field500)
                    summaryCard(title: "Opady", value: "18 mm", icon: "cloud.rain.fill", color: MTColors.info)
                    summaryCard(title: "Przymrozki", value: "3 dni", icon: "thermometer.snowflake", color: MTColors.error)
                }

                // 14-day forecast
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.sm) {
                        Text("Prognoza 14-dniowa")
                            .font(MTTypography.headlineMedium)
                            .foregroundStyle(.mtTextPrimary)

                        ForEach(forecast) { day in
                            forecastRow(day)
                            if day.id != forecast.last?.id {
                                Divider()
                            }
                        }
                    }
                }

                // Frost risk warning
                MTCard {
                    HStack(spacing: MTSpacing.sm) {
                        Image(systemName: "exclamationmark.triangle.fill")
                            .font(.system(size: 24))
                            .foregroundStyle(MTColors.warning)
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Ryzyko przymrozków")
                                .font(MTTypography.headlineSmall)
                            Text("W ciągu najbliższych 14 dni przewidywane są 3 dni z temperaturą poniżej 0°C. Zabezpiecz wrażliwe uprawy.")
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }
                    }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Pogoda")
    }

    private func weatherDetail(icon: String, value: String, label: String) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(MTColors.info)
            Text(value)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
            Text(label)
                .font(.system(size: 10))
                .foregroundStyle(.mtTextSecondary)
        }
        .frame(maxWidth: .infinity)
    }

    private func summaryCard(title: String, value: String, icon: String, color: Color) -> some View {
        VStack(spacing: 4) {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(color)
            Text(value)
                .font(MTTypography.headlineSmall)
                .foregroundStyle(.mtTextPrimary)
            Text(title)
                .font(.system(size: 9))
                .foregroundStyle(.mtTextSecondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, MTSpacing.sm)
        .background(Color.mtSurface)
        .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
    }

    private func forecastRow(_ day: DayForecast) -> some View {
        HStack(spacing: MTSpacing.sm) {
            VStack(alignment: .leading) {
                Text(day.dayName)
                    .font(MTTypography.bodySmall)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
                Text(day.date)
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }
            .frame(width: 60, alignment: .leading)

            Image(systemName: day.icon)
                .font(.system(size: 18))
                .symbolRenderingMode(.multicolor)
                .frame(width: 28)

            Spacer()

            if day.frostRisk {
                Image(systemName: "snowflake")
                    .font(.system(size: 10))
                    .foregroundStyle(MTColors.info)
            }

            HStack(spacing: 4) {
                Image(systemName: "drop.fill")
                    .font(.system(size: 10))
                    .foregroundStyle(MTColors.info)
                Text("\(day.precipProb)%")
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }
            .frame(width: 48)

            HStack(spacing: 2) {
                Text(String(format: "%.0f°", day.tempMax))
                    .font(MTTypography.bodySmall)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
                    .frame(width: 28, alignment: .trailing)
                Text("/")
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
                Text(String(format: "%.0f°", day.tempMin))
                    .font(MTTypography.bodySmall)
                    .foregroundStyle(.mtTextSecondary)
                    .frame(width: 28, alignment: .leading)
            }
        }
        .padding(.vertical, MTSpacing.xxxs)
    }
}

extension WeatherView.DayForecast {
    static let sampleData: [WeatherView.DayForecast] = [
        .init(dayName: "Pon", date: "10.02", tempMax: 8, tempMin: 1, precipitation: 0, precipProb: 10, windSpeed: 12, icon: "cloud.sun.fill", frostRisk: false, humidity: 65),
        .init(dayName: "Wt", date: "11.02", tempMax: 7, tempMin: 0, precipitation: 2, precipProb: 40, windSpeed: 15, icon: "cloud.drizzle.fill", frostRisk: true, humidity: 72),
        .init(dayName: "Śr", date: "12.02", tempMax: 5, tempMin: -2, precipitation: 5, precipProb: 70, windSpeed: 20, icon: "cloud.rain.fill", frostRisk: true, humidity: 80),
        .init(dayName: "Czw", date: "13.02", tempMax: 6, tempMin: -1, precipitation: 1, precipProb: 25, windSpeed: 10, icon: "cloud.fill", frostRisk: true, humidity: 68),
        .init(dayName: "Pt", date: "14.02", tempMax: 10, tempMin: 3, precipitation: 0, precipProb: 5, windSpeed: 8, icon: "sun.max.fill", frostRisk: false, humidity: 55),
        .init(dayName: "Sob", date: "15.02", tempMax: 11, tempMin: 4, precipitation: 0, precipProb: 10, windSpeed: 10, icon: "sun.max.fill", frostRisk: false, humidity: 50),
        .init(dayName: "Nd", date: "16.02", tempMax: 9, tempMin: 2, precipitation: 3, precipProb: 45, windSpeed: 14, icon: "cloud.sun.fill", frostRisk: false, humidity: 62),
        .init(dayName: "Pon", date: "17.02", tempMax: 7, tempMin: 1, precipitation: 4, precipProb: 55, windSpeed: 18, icon: "cloud.rain.fill", frostRisk: false, humidity: 75),
        .init(dayName: "Wt", date: "18.02", tempMax: 6, tempMin: -1, precipitation: 2, precipProb: 35, windSpeed: 12, icon: "cloud.fill", frostRisk: true, humidity: 70),
        .init(dayName: "Śr", date: "19.02", tempMax: 8, tempMin: 2, precipitation: 0, precipProb: 15, windSpeed: 8, icon: "cloud.sun.fill", frostRisk: false, humidity: 58),
        .init(dayName: "Czw", date: "20.02", tempMax: 10, tempMin: 3, precipitation: 0, precipProb: 5, windSpeed: 6, icon: "sun.max.fill", frostRisk: false, humidity: 52),
        .init(dayName: "Pt", date: "21.02", tempMax: 9, tempMin: 2, precipitation: 1, precipProb: 20, windSpeed: 10, icon: "cloud.sun.fill", frostRisk: false, humidity: 60),
        .init(dayName: "Sob", date: "22.02", tempMax: 7, tempMin: 0, precipitation: 3, precipProb: 50, windSpeed: 16, icon: "cloud.drizzle.fill", frostRisk: true, humidity: 73),
        .init(dayName: "Nd", date: "23.02", tempMax: 8, tempMin: 1, precipitation: 0, precipProb: 10, windSpeed: 9, icon: "cloud.sun.fill", frostRisk: false, humidity: 60),
    ]
}
