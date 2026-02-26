import SwiftUI
import Charts

struct DashboardView: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var authService: AuthService
    @State private var showFarmPicker = false

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Farm selector header
                farmHeader

                // Quick stats
                quickStatsGrid

                // Weather widget
                WeatherWidget()

                // Seasonal actions
                SeasonalActionWidget()

                // Soil health
                SoilHealthWidget()

                // Field overview
                FieldOverviewWidget()

                // Plan status
                PlanStatusWidget()

                // Quick actions
                QuickActionsWidget()

                Spacer(minLength: MTSpacing.xl)
            }
            .padding(.horizontal, MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Panel")
        .navigationBarTitleDisplayMode(.large)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    showFarmPicker = true
                } label: {
                    Image(systemName: "building.2")
                        .foregroundStyle(MTColors.field500)
                }
            }
        }
        .sheet(isPresented: $showFarmPicker) {
            FarmPickerSheet()
        }
    }

    // MARK: - Farm Header

    private var farmHeader: some View {
        MTCard {
            HStack(spacing: MTSpacing.sm) {
                Image(systemName: "building.2.fill")
                    .font(.system(size: 20))
                    .foregroundStyle(MTColors.field500)
                    .frame(width: 40, height: 40)
                    .background(MTColors.field100)
                    .clipShape(Circle())

                VStack(alignment: .leading, spacing: 2) {
                    Text(farmService.currentFarm?.name ?? "Moje Gospodarstwo")
                        .font(MTTypography.headlineMedium)
                        .foregroundStyle(.mtTextPrimary)
                    Text("\(farmService.fields.count) pól • \(String(format: "%.1f", farmService.currentFarm?.totalAreaHectares ?? 0)) ha")
                        .font(MTTypography.bodySmall)
                        .foregroundStyle(.mtTextSecondary)
                }

                Spacer()

                Image(systemName: "chevron.right")
                    .foregroundStyle(MTColors.textTertiary)
            }
        }
    }

    // MARK: - Quick Stats Grid

    private var quickStatsGrid: some View {
        LazyVGrid(columns: [
            GridItem(.flexible(), spacing: MTSpacing.sm),
            GridItem(.flexible(), spacing: MTSpacing.sm)
        ], spacing: MTSpacing.sm) {
            MTStatCard(
                title: "Powierzchnia",
                value: String(format: "%.0f", farmService.currentFarm?.totalAreaHectares ?? 0),
                unit: "ha",
                icon: "square.dashed",
                color: MTColors.field500
            )
            MTStatCard(
                title: "Pola",
                value: "\(farmService.currentFarm?.fieldCount ?? 0)",
                icon: "map",
                color: MTColors.soil500
            )
            MTStatCard(
                title: "Oszczędności",
                value: "12.4k",
                unit: "PLN",
                icon: "banknote",
                color: MTColors.success,
                trend: 15.3
            )
            MTStatCard(
                title: "Zdrowie gleby",
                value: "78",
                unit: "%",
                icon: "heart.fill",
                color: MTColors.harvest500
            )
        }
    }
}

// MARK: - Farm Picker Sheet

struct FarmPickerSheet: View {
    @EnvironmentObject private var farmService: FarmService
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            List(farmService.farms) { farm in
                Button {
                    farmService.currentFarm = farm
                    dismiss()
                } label: {
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(farm.name)
                                .font(MTTypography.headlineSmall)
                                .foregroundStyle(.mtTextPrimary)
                            Text("\(farm.fieldCount) pól • \(String(format: "%.1f", farm.totalAreaHectares)) ha")
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        Spacer()
                        if farm.id == farmService.currentFarm?.id {
                            Image(systemName: "checkmark.circle.fill")
                                .foregroundStyle(MTColors.field500)
                        }
                    }
                }
            }
            .navigationTitle("Wybierz gospodarstwo")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Gotowe") { dismiss() }
                }
            }
        }
    }
}
