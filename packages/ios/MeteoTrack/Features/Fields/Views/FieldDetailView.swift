import SwiftUI
import MapKit

struct FieldDetailView: View {
    let field: Field
    @State private var selectedTab: DetailTab = .overview
    @State private var cropRotations: [CropRotationEntry] = []
    @State private var showEditCrop = false

    enum DetailTab: String, CaseIterable {
        case overview = "Przegląd"
        case crops = "Zmianowanie"
        case soil = "Gleba"
        case plan = "Plan"
        case history = "Historia"
    }

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Map header
                fieldMapHeader

                // Tab picker
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: MTSpacing.xs) {
                        ForEach(DetailTab.allCases, id: \.self) { tab in
                            Button {
                                withAnimation(.easeInOut(duration: 0.2)) { selectedTab = tab }
                            } label: {
                                Text(tab.rawValue)
                                    .font(MTTypography.bodySmall)
                                    .fontWeight(selectedTab == tab ? .semibold : .regular)
                                    .foregroundStyle(selectedTab == tab ? .white : .mtTextSecondary)
                                    .padding(.horizontal, MTSpacing.md)
                                    .padding(.vertical, MTSpacing.xs)
                                    .background(selectedTab == tab ? MTColors.field500 : Color.mtSurface)
                                    .clipShape(Capsule())
                            }
                        }
                    }
                    .padding(.horizontal, MTSpacing.md)
                }

                // Tab content
                Group {
                    switch selectedTab {
                    case .overview:
                        overviewTab
                    case .crops:
                        cropsTab
                    case .soil:
                        soilTab
                    case .plan:
                        planTab
                    case .history:
                        historyTab
                    }
                }
                .padding(.horizontal, MTSpacing.md)
            }
        }
        .background(Color.mtBackground)
        .navigationTitle(field.name)
        .navigationBarTitleDisplayMode(.inline)
    }

    // MARK: - Map Header

    private var fieldMapHeader: some View {
        Map {
            if let centroid = field.centroid {
                Annotation(field.name, coordinate: centroid.clLocation) {
                    Circle()
                        .fill(Color(hex: field.color))
                        .frame(width: 20, height: 20)
                        .overlay(Circle().stroke(.white, lineWidth: 2))
                }
            }
        }
        .mapStyle(.hybrid)
        .frame(height: 200)
        .clipShape(RoundedRectangle(cornerRadius: MTRadius.lg))
        .padding(.horizontal, MTSpacing.md)
        .overlay(alignment: .bottomTrailing) {
            MTBadge("\(String(format: "%.1f", field.areaHectares)) ha", variant: .neutral)
                .padding(MTSpacing.lg)
        }
    }

    // MARK: - Overview Tab

    private var overviewTab: some View {
        VStack(spacing: MTSpacing.sm) {
            MTCard {
                VStack(spacing: MTSpacing.sm) {
                    infoRow(label: "Status", value: field.status.displayName)
                    Divider()
                    infoRow(label: "Powierzchnia", value: "\(String(format: "%.2f", field.areaHectares)) ha")
                    Divider()
                    infoRow(label: "Uprawa", value: field.currentCropName ?? "—")
                    if let variety = field.currentCropVariety {
                        Divider()
                        infoRow(label: "Odmiana", value: variety)
                    }
                    Divider()
                    infoRow(label: "Gleba", value: field.soilCategory?.displayName ?? "—")
                    Divider()
                    infoRow(label: "Poprzednia uprawa", value: field.previousCropName ?? "—")
                    if let source = field.boundarySource {
                        Divider()
                        infoRow(label: "Źródło granic", value: source.displayName)
                    }
                }
            }
        }
    }

    // MARK: - Crops Tab

    private var cropsTab: some View {
        VStack(spacing: MTSpacing.sm) {
            HStack {
                Text("Zmianowanie")
                    .font(MTTypography.headlineMedium)
                Spacer()
                Button {
                    showEditCrop = true
                } label: {
                    Image(systemName: "plus.circle.fill")
                        .foregroundStyle(MTColors.field500)
                }
            }

            MTCard {
                VStack(spacing: MTSpacing.sm) {
                    cropRow(season: "2025/26", crop: field.currentCropName ?? "—", type: "Główny", isCurrent: true)
                    Divider()
                    cropRow(season: "2024/25", crop: field.previousCropName ?? "—", type: "Główny", isCurrent: false)
                    Divider()
                    cropRow(season: "2023/24", crop: "Pszenica ozima", type: "Główny", isCurrent: false)
                }
            }
        }
        .sheet(isPresented: $showEditCrop) {
            EditCropSheet(fieldId: field.id)
        }
    }

    // MARK: - Soil Tab

    private var soilTab: some View {
        VStack(spacing: MTSpacing.sm) {
            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.md) {
                    Text("Analiza gleby")
                        .font(MTTypography.headlineMedium)

                    HStack(spacing: MTSpacing.lg) {
                        MTGauge(value: 6.2, maxValue: 14, label: "pH", unit: "pH", color: gaugeColor(6.2, optimal: 5.5...7.0))
                        MTGauge(value: 18.5, maxValue: 30, label: "P", unit: "mg/kg", color: gaugeColor(18.5, optimal: 15...25))
                        MTGauge(value: 22.3, maxValue: 30, label: "K", unit: "mg/kg", color: gaugeColor(22.3, optimal: 15...25))
                        MTGauge(value: 8.1, maxValue: 15, label: "Mg", unit: "mg/kg", color: gaugeColor(8.1, optimal: 5...10))
                    }
                }
            }

            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.xs) {
                    Text("Rekomendacje")
                        .font(MTTypography.headlineSmall)
                    Text("Gleba w dobrym stanie. Rozważ wapnowanie dla utrzymania optymalnego pH.")
                        .font(MTTypography.bodySmall)
                        .foregroundStyle(.mtTextSecondary)
                }
            }
        }
    }

    // MARK: - Plan Tab

    private var planTab: some View {
        VStack(spacing: MTSpacing.sm) {
            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.sm) {
                    Text("Plan nawożenia")
                        .font(MTTypography.headlineMedium)

                    VStack(spacing: MTSpacing.xs) {
                        planProductRow(name: "Saletra amonowa 34%", dose: "250 kg/ha", cost: "375 PLN/ha")
                        Divider()
                        planProductRow(name: "Superfosfat potrójny", dose: "150 kg/ha", cost: "285 PLN/ha")
                        Divider()
                        planProductRow(name: "Sól potasowa 60%", dose: "100 kg/ha", cost: "180 PLN/ha")
                    }

                    Divider()
                    HStack {
                        Text("Łącznie")
                            .font(MTTypography.headlineSmall)
                        Spacer()
                        Text("840 PLN/ha")
                            .font(MTTypography.headlineMedium)
                            .foregroundStyle(MTColors.field600)
                    }
                }
            }
        }
    }

    // MARK: - History Tab

    private var historyTab: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                Text("Historia zmian")
                    .font(MTTypography.headlineMedium)

                VStack(alignment: .leading, spacing: MTSpacing.sm) {
                    historyRow(date: "2025-02-01", event: "Aktualizacja planu siewu", icon: "pencil")
                    historyRow(date: "2025-01-15", event: "Import granic GML", icon: "square.and.arrow.down")
                    historyRow(date: "2024-11-20", event: "Utworzenie pola", icon: "plus.circle")
                }
            }
        }
    }

    // MARK: - Helpers

    private func infoRow(label: String, value: String) -> some View {
        HStack {
            Text(label)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextSecondary)
            Spacer()
            Text(value)
                .font(MTTypography.bodyMedium)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }

    private func cropRow(season: String, crop: String, type: String, isCurrent: Bool) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                HStack(spacing: MTSpacing.xs) {
                    Text(season)
                        .font(MTTypography.headlineSmall)
                        .foregroundStyle(.mtTextPrimary)
                    if isCurrent {
                        MTBadge("Aktualny", variant: .success)
                    }
                }
                Text(type)
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }
            Spacer()
            Text(crop)
                .font(MTTypography.bodyMedium)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }

    private func planProductRow(name: String, dose: String, cost: String) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(name)
                    .font(MTTypography.bodyMedium)
                    .foregroundStyle(.mtTextPrimary)
                Text(dose)
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }
            Spacer()
            Text(cost)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }

    private func historyRow(date: String, event: String, icon: String) -> some View {
        HStack(spacing: MTSpacing.sm) {
            Image(systemName: icon)
                .font(.system(size: 14))
                .foregroundStyle(MTColors.field500)
                .frame(width: 28, height: 28)
                .background(MTColors.field100)
                .clipShape(Circle())
            VStack(alignment: .leading, spacing: 2) {
                Text(event)
                    .font(MTTypography.bodySmall)
                    .foregroundStyle(.mtTextPrimary)
                Text(date)
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)
            }
            Spacer()
        }
    }

    private func gaugeColor(_ value: Double, optimal: ClosedRange<Double>) -> Color {
        if optimal.contains(value) { return MTColors.success }
        return MTColors.warning
    }
}

// MARK: - Edit Crop Sheet

struct EditCropSheet: View {
    let fieldId: String
    @Environment(\.dismiss) private var dismiss
    @State private var cropName = ""
    @State private var cropVariety = ""
    @State private var season = "2025/26"

    var body: some View {
        NavigationStack {
            Form {
                Section("Sezon") {
                    Picker("Sezon", selection: $season) {
                        Text("2025/26").tag("2025/26")
                        Text("2024/25").tag("2024/25")
                    }
                }
                Section("Uprawa") {
                    TextField("Nazwa uprawy", text: $cropName)
                    TextField("Odmiana (opcjonalnie)", text: $cropVariety)
                }
            }
            .navigationTitle("Dodaj zmianowanie")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Zapisz") {
                        Task {
                            try? await FarmService.shared.recordCropRotation(
                                fieldId: fieldId, seasonYear: season,
                                cropName: cropName,
                                cropVariety: cropVariety.isEmpty ? nil : cropVariety
                            )
                            dismiss()
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(cropName.isEmpty)
                }
            }
        }
    }
}
