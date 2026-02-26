import SwiftUI
import Charts

struct SowingPlanView: View {
    @EnvironmentObject private var farmService: FarmService
    @State private var selectedSeason = "2025/26"
    @State private var viewMode: SowingViewMode = .table
    @State private var selectedPlan: SeasonPlan?
    @State private var showSubmitAlert = false

    enum SowingViewMode: String, CaseIterable {
        case table = "Tabela"
        case chart = "Wykres"
        case timeline = "Oś czasu"
        case map = "Mapa"

        var icon: String {
            switch self {
            case .table: return "tablecells"
            case .chart: return "chart.pie"
            case .timeline: return "calendar.day.timeline.left"
            case .map: return "map"
            }
        }
    }

    private let seasons = ["2023/24", "2024/25", "2025/26", "2026/27"]

    var body: some View {
        VStack(spacing: 0) {
            // Season & view mode header
            VStack(spacing: MTSpacing.xs) {
                // Season picker
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: MTSpacing.xs) {
                        ForEach(seasons, id: \.self) { season in
                            Button {
                                selectedSeason = season
                            } label: {
                                Text(season)
                                    .font(MTTypography.bodySmall)
                                    .fontWeight(selectedSeason == season ? .semibold : .regular)
                                    .foregroundStyle(selectedSeason == season ? .white : .mtTextSecondary)
                                    .padding(.horizontal, MTSpacing.md)
                                    .padding(.vertical, MTSpacing.xs)
                                    .background(selectedSeason == season ? MTColors.field500 : Color.mtSurface)
                                    .clipShape(Capsule())
                            }
                        }
                    }
                    .padding(.horizontal, MTSpacing.md)
                }

                // View mode picker
                Picker("Widok", selection: $viewMode) {
                    ForEach(SowingViewMode.allCases, id: \.self) { mode in
                        Label(mode.rawValue, systemImage: mode.icon)
                            .tag(mode)
                    }
                }
                .pickerStyle(.segmented)
                .padding(.horizontal, MTSpacing.md)
            }
            .padding(.vertical, MTSpacing.xs)
            .background(Color.mtSurface)

            // Stats summary
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: MTSpacing.sm) {
                    sowingStat(value: "\(farmService.fields.count)", label: "Pola", icon: "map", color: MTColors.field500)
                    sowingStat(value: "\(farmService.fields.filter { $0.currentCropName != nil }.count)", label: "Zaplanowane", icon: "checkmark.circle", color: MTColors.success)
                    sowingStat(value: "\(farmService.fields.filter { $0.currentCropName == nil }.count)", label: "Bez wpisu", icon: "exclamationmark.circle", color: MTColors.warning)
                    sowingStat(value: String(format: "%.0f ha", farmService.fields.reduce(0) { $0 + $1.areaHectares }), label: "Powierzchnia", icon: "square.dashed", color: MTColors.soil500)
                }
                .padding(.horizontal, MTSpacing.md)
                .padding(.vertical, MTSpacing.sm)
            }

            // Content
            ScrollView {
                Group {
                    switch viewMode {
                    case .table:
                        sowingTable
                    case .chart:
                        sowingCharts
                    case .timeline:
                        sowingTimeline
                    case .map:
                        sowingMap
                    }
                }
                .padding(MTSpacing.md)
            }
        }
        .background(Color.mtBackground)
        .navigationTitle("Plan siewu")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Button("Wyślij do przeglądu", systemImage: "paperplane") {
                        showSubmitAlert = true
                    }
                    Button("Eksport Excel", systemImage: "doc.text") {}
                    Button("Eksport PDF", systemImage: "doc.richtext") {}
                } label: {
                    Image(systemName: "ellipsis.circle")
                }
            }
        }
        .alert("Wyślij do przeglądu", isPresented: $showSubmitAlert) {
            Button("Anuluj", role: .cancel) {}
            Button("Wyślij") { submitPlan() }
        } message: {
            Text("Plan siewu \(selectedSeason) zostanie wysłany do przeglądu przez administratora.")
        }
    }

    // MARK: - Stat Card

    private func sowingStat(value: String, label: String, icon: String, color: Color) -> some View {
        HStack(spacing: MTSpacing.xs) {
            Image(systemName: icon)
                .font(.system(size: 14))
                .foregroundStyle(color)
            VStack(alignment: .leading, spacing: 0) {
                Text(value)
                    .font(MTTypography.headlineSmall)
                    .foregroundStyle(.mtTextPrimary)
                Text(label)
                    .font(.system(size: 10))
                    .foregroundStyle(.mtTextSecondary)
            }
        }
        .padding(.horizontal, MTSpacing.sm)
        .padding(.vertical, MTSpacing.xs)
        .background(Color.mtSurface)
        .clipShape(RoundedRectangle(cornerRadius: MTRadius.sm))
    }

    // MARK: - Table View

    private var sowingTable: some View {
        VStack(spacing: MTSpacing.xs) {
            ForEach(farmService.fields) { field in
                MTCard {
                    HStack {
                        Circle()
                            .fill(Color(hex: field.color))
                            .frame(width: 10, height: 10)
                        VStack(alignment: .leading, spacing: 2) {
                            Text(field.name)
                                .font(MTTypography.headlineSmall)
                                .foregroundStyle(.mtTextPrimary)
                            Text("\(String(format: "%.1f", field.areaHectares)) ha")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        Spacer()
                        if let crop = field.currentCropName {
                            MTBadge(crop, variant: .success, icon: "leaf")
                        } else {
                            MTBadge("Brak wpisu", variant: .warning, icon: "exclamationmark.triangle")
                        }
                    }
                }
            }
        }
    }

    // MARK: - Charts View

    private var sowingCharts: some View {
        VStack(spacing: MTSpacing.md) {
            // Crop area breakdown
            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.sm) {
                    Text("Podział upraw wg powierzchni")
                        .font(MTTypography.headlineMedium)

                    let cropData = cropBreakdown()
                    if #available(iOS 17.0, *) {
                        Chart(cropData, id: \.name) { item in
                            SectorMark(
                                angle: .value("ha", item.area),
                                innerRadius: .ratio(0.5),
                                angularInset: 2
                            )
                            .foregroundStyle(by: .value("Uprawa", item.name))
                            .cornerRadius(4)
                        }
                        .frame(height: 200)
                        .chartLegend(position: .bottom, spacing: 12)
                    }

                    ForEach(cropData, id: \.name) { item in
                        HStack {
                            Text(item.name)
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextPrimary)
                            Spacer()
                            Text("\(String(format: "%.1f", item.area)) ha")
                                .font(MTTypography.bodySmall)
                                .fontWeight(.medium)
                                .foregroundStyle(.mtTextSecondary)
                        }
                    }
                }
            }

            // Group breakdown
            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.sm) {
                    Text("Grupy upraw")
                        .font(MTTypography.headlineMedium)

                    let groups = groupBreakdown()
                    ForEach(groups, id: \.name) { group in
                        HStack {
                            Text(group.name)
                                .font(MTTypography.bodySmall)
                            Spacer()
                            Text("\(group.count) pól")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                            Text("\(String(format: "%.0f", group.area)) ha")
                                .font(MTTypography.bodySmall)
                                .fontWeight(.medium)
                        }
                        .padding(.vertical, 2)
                    }
                }
            }
        }
    }

    // MARK: - Timeline View

    private var sowingTimeline: some View {
        VStack(alignment: .leading, spacing: MTSpacing.sm) {
            let months = ["Wrz", "Paź", "Lis", "Gru", "Sty", "Lut", "Mar", "Kwi", "Maj", "Cze", "Lip", "Sie"]

            ForEach(farmService.fields) { field in
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.xs) {
                        HStack {
                            Text(field.name)
                                .font(MTTypography.headlineSmall)
                            Spacer()
                            Text(field.currentCropName ?? "—")
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }

                        // Timeline bar
                        GeometryReader { geo in
                            ZStack(alignment: .leading) {
                                RoundedRectangle(cornerRadius: 4)
                                    .fill(MTColors.soil100)
                                    .frame(height: 24)
                                RoundedRectangle(cornerRadius: 4)
                                    .fill(Color(hex: field.color).opacity(0.7))
                                    .frame(width: geo.size.width * 0.4, height: 24)
                                    .offset(x: geo.size.width * 0.25)
                            }
                        }
                        .frame(height: 24)

                        // Month labels
                        HStack {
                            ForEach(months, id: \.self) { month in
                                Text(month)
                                    .font(.system(size: 8))
                                    .foregroundStyle(.mtTextSecondary)
                                    .frame(maxWidth: .infinity)
                            }
                        }
                    }
                }
            }
        }
    }

    // MARK: - Map View

    private var sowingMap: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                Text("Mapa upraw")
                    .font(MTTypography.headlineMedium)
                Text("Widok mapy upraw z nakładką satelitarną")
                    .font(MTTypography.bodySmall)
                    .foregroundStyle(.mtTextSecondary)

                RoundedRectangle(cornerRadius: MTRadius.md)
                    .fill(MTColors.field100)
                    .frame(height: 300)
                    .overlay(
                        Image(systemName: "map.fill")
                            .font(.system(size: 48))
                            .foregroundStyle(MTColors.field300)
                    )
            }
        }
    }

    // MARK: - Data Helpers

    private struct CropData {
        let name: String
        let area: Double
    }

    private struct GroupData {
        let name: String
        let count: Int
        let area: Double
    }

    private func cropBreakdown() -> [CropData] {
        var crops: [String: Double] = [:]
        for field in farmService.fields {
            let crop = field.currentCropName ?? "Brak"
            crops[crop, default: 0] += field.areaHectares
        }
        return crops.map { CropData(name: $0.key, area: $0.value) }
            .sorted { $0.area > $1.area }
    }

    private func groupBreakdown() -> [GroupData] {
        // Simplified grouping
        let crops = cropBreakdown()
        return crops.map { GroupData(name: $0.name, count: 1, area: $0.area) }
    }

    private func submitPlan() {
        Task {
            if let farmId = farmService.currentFarm?.id {
                try? await farmService.submitSeasonPlanForReview(farmId: farmId, season: selectedSeason)
            }
        }
    }
}
