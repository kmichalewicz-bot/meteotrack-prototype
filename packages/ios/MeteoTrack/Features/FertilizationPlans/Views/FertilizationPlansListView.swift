import SwiftUI

struct FertilizationPlansListView: View {
    @StateObject private var service = FertilizationPlanService.shared
    @State private var selectedTab: PoznanPlanTab = .all

    enum PoznanPlanTab: String, CaseIterable {
        case all = "Wszystkie"
        case calculated = "Obliczone"
        case approved = "Zatwierdzone"
    }

    var body: some View {
        VStack(spacing: 0) {
            Picker("Status", selection: $selectedTab) {
                ForEach(PoznanPlanTab.allCases, id: \.self) { tab in
                    Text(tab.rawValue).tag(tab)
                }
            }
            .pickerStyle(.segmented)
            .padding(MTSpacing.md)

            ScrollView {
                VStack(spacing: MTSpacing.sm) {
                    if service.isLoading {
                        ProgressView()
                            .padding(.top, MTSpacing.xl)
                    } else if filteredPlans.isEmpty {
                        MTEmptyState(
                            icon: "leaf",
                            title: "Brak planów nawożenia",
                            message: "Plany z kalkulatora Poznańskiego pojawią się tutaj"
                        )
                    } else {
                        ForEach(filteredPlans) { plan in
                            NavigationLink(destination: PoznanPlanDetailView(plan: plan)) {
                                poznanPlanCard(plan)
                            }
                        }
                    }
                }
                .padding(.horizontal, MTSpacing.md)
            }
        }
        .background(Color.mtBackground)
        .navigationTitle("Nawożenie — Poznań")
        .task {
            await service.loadPlans()
        }
    }

    private var filteredPlans: [FertilizationPlanPoznan] {
        switch selectedTab {
        case .all: return service.plans
        case .calculated: return service.plans.filter { $0.status == .calculated }
        case .approved: return service.plans.filter { $0.status == .approved }
        }
    }

    private func poznanPlanCard(_ plan: FertilizationPlanPoznan) -> some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(plan.crop)
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextPrimary)
                        Text("Sezon \(plan.season) · \(plan.labMethod == "egner" ? "Egner" : "Mehlich M3")")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                    MTBadge(plan.status.displayName, variant: plan.status.badgeVariant)
                }

                Divider()

                HStack(spacing: MTSpacing.lg) {
                    nutrientPill("P₂O₅", value: plan.fieldSummary.P2O5, color: .orange)
                    nutrientPill("K₂O", value: plan.fieldSummary.K2O, color: .purple)
                    nutrientPill("MgO", value: plan.fieldSummary.MgO, color: .teal)
                    if plan.fieldSummary.CaO > 0 {
                        nutrientPill("CaO", value: plan.fieldSummary.CaO, color: .brown)
                    }
                }
            }
        }
    }

    private func nutrientPill(_ label: String, value: Double, color: Color) -> some View {
        VStack(spacing: 2) {
            Text(label)
                .font(MTTypography.caption)
                .foregroundStyle(color.opacity(0.7))
            Text("\(Int(value))")
                .font(MTTypography.headlineSmall)
                .foregroundStyle(color)
        }
    }
}
