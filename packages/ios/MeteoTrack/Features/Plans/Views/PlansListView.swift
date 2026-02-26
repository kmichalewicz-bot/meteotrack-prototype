import SwiftUI

struct PlansListView: View {
    @State private var selectedTab: PlanTab = .active

    enum PlanTab: String, CaseIterable {
        case active = "Aktywne"
        case draft = "Szkice"
        case completed = "Zakończone"
    }

    // Sample plans
    private let plans: [FertilizerPlan] = [
        FertilizerPlan(
            id: "1", farmId: "f1", fieldId: "p1", fieldName: "Pole Wschodnie",
            name: "Plan nawożenia NPK - wiosna 2025",
            season: "2025/26", status: .active,
            strategy: "Precyzyjna optymalizacja NPK",
            products: [
                .init(name: "Saletra amonowa 34%", type: "N", dosePerHa: 250, unit: "kg", costPerUnit: 1.5, totalCostPerHa: 375, nutrients: ["N": 85]),
                .init(name: "Superfosfat potrójny 46%", type: "P", dosePerHa: 150, unit: "kg", costPerUnit: 1.9, totalCostPerHa: 285, nutrients: ["P2O5": 69]),
                .init(name: "Sól potasowa 60%", type: "K", dosePerHa: 100, unit: "kg", costPerUnit: 1.8, totalCostPerHa: 180, nutrients: ["K2O": 60]),
            ],
            totalCostPerHa: 840, totalCost: 16800, estimatedRoi: 320,
            applicationWindows: nil, createdAt: Date(), updatedAt: Date()
        ),
        FertilizerPlan(
            id: "2", farmId: "f1", fieldId: "p2", fieldName: "Pole Zachodnie",
            name: "Wapnowanie - jesień 2025",
            season: "2025/26", status: .draft,
            strategy: "Korekta pH gleby",
            products: [
                .init(name: "Wapno magnezowe", type: "Ca", dosePerHa: 2000, unit: "kg", costPerUnit: 0.25, totalCostPerHa: 500, nutrients: ["CaO": 700, "MgO": 300]),
            ],
            totalCostPerHa: 500, totalCost: 7500, estimatedRoi: 180,
            applicationWindows: nil, createdAt: Date(), updatedAt: Date()
        ),
    ]

    var body: some View {
        VStack(spacing: 0) {
            Picker("Status", selection: $selectedTab) {
                ForEach(PlanTab.allCases, id: \.self) { tab in
                    Text(tab.rawValue).tag(tab)
                }
            }
            .pickerStyle(.segmented)
            .padding(MTSpacing.md)

            ScrollView {
                VStack(spacing: MTSpacing.sm) {
                    ForEach(filteredPlans) { plan in
                        NavigationLink(destination: PlanDetailView(plan: plan)) {
                            planCard(plan)
                        }
                    }

                    if filteredPlans.isEmpty {
                        MTEmptyState(
                            icon: "doc.text",
                            title: "Brak planów",
                            message: "Plany nawożenia pojawią się tutaj po ich utworzeniu"
                        )
                    }
                }
                .padding(.horizontal, MTSpacing.md)
            }
        }
        .background(Color.mtBackground)
        .navigationTitle("Plany nawożenia")
    }

    private var filteredPlans: [FertilizerPlan] {
        switch selectedTab {
        case .active: return plans.filter { $0.status == .active }
        case .draft: return plans.filter { $0.status == .draft }
        case .completed: return plans.filter { $0.status == .completed }
        }
    }

    private func planCard(_ plan: FertilizerPlan) -> some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(plan.name)
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextPrimary)
                        Text(plan.fieldName)
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                    MTBadge(plan.status.displayName, variant: plan.status.badgeVariant)
                }

                Divider()

                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Strategia")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                        Text(plan.strategy)
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextPrimary)
                    }
                    Spacer()
                }

                HStack(spacing: MTSpacing.lg) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Koszt/ha")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                        Text("\(Int(plan.totalCostPerHa)) PLN")
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextPrimary)
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Łączny koszt")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                        Text("\(Int(plan.totalCost)) PLN")
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextPrimary)
                    }
                    if let roi = plan.estimatedRoi {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("ROI")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                            Text("+\(Int(roi))%")
                                .font(MTTypography.headlineSmall)
                                .foregroundStyle(MTColors.success)
                        }
                    }
                }
            }
        }
    }
}

// MARK: - Plan Detail View

struct PlanDetailView: View {
    let plan: FertilizerPlan

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Header
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.sm) {
                        HStack {
                            MTBadge(plan.status.displayName, variant: plan.status.badgeVariant)
                            Spacer()
                            Text(plan.season)
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        Text(plan.name)
                            .font(MTTypography.displaySmall)
                        Text(plan.strategy)
                            .font(MTTypography.bodyMedium)
                            .foregroundStyle(.mtTextSecondary)
                    }
                }

                // Products
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.sm) {
                        Text("Produkty")
                            .font(MTTypography.headlineMedium)

                        ForEach(plan.products) { product in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(product.name)
                                        .font(MTTypography.bodyMedium)
                                        .fontWeight(.medium)
                                        .foregroundStyle(.mtTextPrimary)
                                    Spacer()
                                    Text(String(format: "%.0f PLN/ha", product.totalCostPerHa))
                                        .font(MTTypography.bodySmall)
                                        .fontWeight(.semibold)
                                        .foregroundStyle(MTColors.field600)
                                }
                                HStack {
                                    Text("\(String(format: "%.0f", product.dosePerHa)) \(product.unit)/ha")
                                        .font(MTTypography.caption)
                                        .foregroundStyle(.mtTextSecondary)
                                    Spacer()
                                    Text("\(String(format: "%.2f", product.costPerUnit)) PLN/\(product.unit)")
                                        .font(MTTypography.caption)
                                        .foregroundStyle(.mtTextSecondary)
                                }
                            }
                            .padding(.vertical, MTSpacing.xxs)
                            if product.id != plan.products.last?.id {
                                Divider()
                            }
                        }

                        Divider()

                        HStack {
                            Text("Łączny koszt")
                                .font(MTTypography.headlineSmall)
                            Spacer()
                            VStack(alignment: .trailing) {
                                Text("\(Int(plan.totalCostPerHa)) PLN/ha")
                                    .font(MTTypography.headlineMedium)
                                    .foregroundStyle(MTColors.field600)
                                Text("Łącznie: \(Int(plan.totalCost)) PLN")
                                    .font(MTTypography.caption)
                                    .foregroundStyle(.mtTextSecondary)
                            }
                        }
                    }
                }

                // ROI
                if let roi = plan.estimatedRoi {
                    MTCard {
                        HStack {
                            Image(systemName: "chart.line.uptrend.xyaxis")
                                .font(.system(size: 24))
                                .foregroundStyle(MTColors.success)
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Szacowany zwrot z inwestycji")
                                    .font(MTTypography.bodySmall)
                                    .foregroundStyle(.mtTextSecondary)
                                Text("+\(Int(roi))%")
                                    .font(MTTypography.displayMedium)
                                    .foregroundStyle(MTColors.success)
                            }
                            Spacer()
                        }
                    }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle(plan.fieldName)
        .navigationBarTitleDisplayMode(.inline)
    }
}
