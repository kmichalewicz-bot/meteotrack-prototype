import SwiftUI
import Charts

// MARK: - Weather Widget

struct WeatherWidget: View {
    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    Image(systemName: "cloud.sun.fill")
                        .font(.system(size: 20))
                        .foregroundStyle(MTColors.harvest400)
                    Text("Pogoda")
                        .font(MTTypography.headlineSmall)
                        .foregroundStyle(.mtTextPrimary)
                    Spacer()
                    Text("Poznań")
                        .font(MTTypography.bodySmall)
                        .foregroundStyle(.mtTextSecondary)
                }

                HStack(alignment: .top, spacing: MTSpacing.lg) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("8°C")
                            .font(.system(size: 42, weight: .light))
                            .foregroundStyle(.mtTextPrimary)
                        Text("Częściowe zachmurzenie")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }

                    Spacer()

                    VStack(alignment: .trailing, spacing: 6) {
                        weatherDetail(icon: "drop.fill", value: "65%", label: "Wilg.")
                        weatherDetail(icon: "wind", value: "12 km/h", label: "Wiatr")
                        weatherDetail(icon: "thermometer.snowflake", value: "Nie", label: "Przymrozki")
                    }
                }

                // 5-day mini forecast
                Divider()
                HStack(spacing: 0) {
                    ForEach(["Pon", "Wt", "Śr", "Czw", "Pt"], id: \.self) { day in
                        VStack(spacing: 4) {
                            Text(day)
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                            Image(systemName: ["sun.max.fill", "cloud.sun.fill", "cloud.rain.fill", "cloud.fill", "sun.max.fill"][["Pon", "Wt", "Śr", "Czw", "Pt"].firstIndex(of: day)!])
                                .font(.system(size: 16))
                                .foregroundStyle(MTColors.harvest400)
                            Text(["9°", "7°", "5°", "6°", "10°"][["Pon", "Wt", "Śr", "Czw", "Pt"].firstIndex(of: day)!])
                                .font(MTTypography.bodySmall)
                                .fontWeight(.medium)
                                .foregroundStyle(.mtTextPrimary)
                        }
                        .frame(maxWidth: .infinity)
                    }
                }
            }
        }
    }

    private func weatherDetail(icon: String, value: String, label: String) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 12))
                .foregroundStyle(MTColors.info)
                .frame(width: 16)
            Text(value)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }
}

// MARK: - Seasonal Action Widget

struct SeasonalActionWidget: View {
    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                MTSectionHeader("Zadania sezonowe")

                VStack(spacing: MTSpacing.xs) {
                    actionRow(icon: "leaf.fill", title: "Uzupełnij plan siewu", subtitle: "3 pola bez wpisu", color: MTColors.warning, badge: "3")
                    actionRow(icon: "doc.text.fill", title: "Nowe plany nawożenia", subtitle: "Gotowe do przeglądu", color: MTColors.info, badge: "2")
                    actionRow(icon: "drop.triangle.fill", title: "Niski stan paliwa", subtitle: "Zbiornik ON - 15%", color: MTColors.error, badge: "!")
                }
            }
        }
    }

    private func actionRow(icon: String, title: String, subtitle: String, color: Color, badge: String) -> some View {
        HStack(spacing: MTSpacing.sm) {
            Image(systemName: icon)
                .font(.system(size: 16))
                .foregroundStyle(color)
                .frame(width: 36, height: 36)
                .background(color.opacity(0.12))
                .clipShape(RoundedRectangle(cornerRadius: MTRadius.sm))

            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(MTTypography.bodyMedium)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
                Text(subtitle)
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }

            Spacer()

            Text(badge)
                .font(MTTypography.caption)
                .fontWeight(.bold)
                .foregroundStyle(.white)
                .frame(width: 24, height: 24)
                .background(color)
                .clipShape(Circle())
        }
        .padding(.vertical, MTSpacing.xxs)
    }
}

// MARK: - Soil Health Widget

struct SoilHealthWidget: View {
    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.md) {
                MTSectionHeader("Zdrowie gleby", action: "Szczegóły") {}

                HStack(spacing: MTSpacing.lg) {
                    MTGauge(value: 6.2, maxValue: 14, label: "pH", unit: "pH", color: MTColors.field400)
                    MTGauge(value: 18.5, maxValue: 30, label: "Fosfor", unit: "mg/kg", color: MTColors.info)
                    MTGauge(value: 22.3, maxValue: 30, label: "Potas", unit: "mg/kg", color: MTColors.harvest500)
                    MTGauge(value: 8.1, maxValue: 15, label: "Magnez", unit: "mg/kg", color: MTColors.soil400)
                }
                .frame(maxWidth: .infinity)
            }
        }
    }
}

// MARK: - Field Overview Widget

struct FieldOverviewWidget: View {
    @EnvironmentObject private var farmService: FarmService

    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                MTSectionHeader("Przegląd pól", action: "Zobacz wszystkie") {}

                if farmService.fields.isEmpty {
                    HStack {
                        Spacer()
                        VStack(spacing: MTSpacing.xs) {
                            Image(systemName: "map")
                                .font(.system(size: 32))
                                .foregroundStyle(MTColors.soil300)
                            Text("Dodaj swoje pola")
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        .padding(.vertical, MTSpacing.lg)
                        Spacer()
                    }
                } else {
                    ForEach(farmService.fields.prefix(3)) { field in
                        fieldRow(field)
                    }
                }
            }
        }
    }

    private func fieldRow(_ field: Field) -> some View {
        HStack(spacing: MTSpacing.sm) {
            Circle()
                .fill(Color(hex: field.color))
                .frame(width: 12, height: 12)

            VStack(alignment: .leading, spacing: 2) {
                Text(field.name)
                    .font(MTTypography.bodyMedium)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
                Text(field.currentCropName ?? "Brak uprawy")
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }

            Spacer()

            Text("\(String(format: "%.1f", field.areaHectares)) ha")
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextSecondary)

            MTBadge(field.status.displayName, variant: field.status.badgeVariant)
        }
        .padding(.vertical, MTSpacing.xxs)
    }
}

// MARK: - Plan Status Widget

struct PlanStatusWidget: View {
    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                MTSectionHeader("Status planów")

                VStack(spacing: MTSpacing.xs) {
                    planRow(title: "Plan siewu 2025/26", status: "W trakcie", progress: 0.7, color: MTColors.field500)
                    planRow(title: "Plan nawożenia - wiosna", status: "Szkic", progress: 0.3, color: MTColors.info)
                    planRow(title: "Plan ochrony roślin", status: "Zatwierdzony", progress: 1.0, color: MTColors.success)
                }
            }
        }
    }

    private func planRow(title: String, status: String, progress: Double, color: Color) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(title)
                    .font(MTTypography.bodySmall)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
                Spacer()
                Text(status)
                    .font(MTTypography.caption)
                    .foregroundStyle(color)
            }
            ProgressView(value: progress)
                .tint(color)
        }
        .padding(.vertical, MTSpacing.xxxs)
    }
}

// MARK: - Quick Actions Widget

struct QuickActionsWidget: View {
    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                MTSectionHeader("Szybkie akcje")

                LazyVGrid(columns: [
                    GridItem(.flexible()),
                    GridItem(.flexible()),
                    GridItem(.flexible()),
                    GridItem(.flexible())
                ], spacing: MTSpacing.sm) {
                    quickAction(icon: "plus.circle.fill", title: "Dodaj pole", color: MTColors.field500)
                    quickAction(icon: "doc.text.viewfinder", title: "Skanuj", color: MTColors.soil500)
                    quickAction(icon: "fuelpump.fill", title: "Tankuj", color: MTColors.harvest500)
                    quickAction(icon: "chart.bar.fill", title: "Raporty", color: MTColors.info)
                }
            }
        }
    }

    private func quickAction(icon: String, title: String, color: Color) -> some View {
        VStack(spacing: MTSpacing.xs) {
            Image(systemName: icon)
                .font(.system(size: 24))
                .foregroundStyle(color)
                .frame(width: 48, height: 48)
                .background(color.opacity(0.12))
                .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
            Text(title)
                .font(MTTypography.caption)
                .foregroundStyle(.mtTextSecondary)
                .lineLimit(1)
        }
    }
}
