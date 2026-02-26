import SwiftUI

struct PoznanPlanDetailView: View {
    let plan: FertilizationPlanPoznan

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
                        Text(plan.crop)
                            .font(MTTypography.displaySmall)
                        HStack(spacing: MTSpacing.md) {
                            infoChip("Plon", value: String(format: "%.1f t/ha", plan.plannedYield))
                            infoChip("Metoda", value: plan.labMethod == "egner" ? "Egner" : "Mehlich M3")
                            infoChip("Gleba", value: plan.soilCategory)
                        }
                    }
                }

                // Dose Summary
                PlanDoseSummaryCard(summary: plan.fieldSummary)

                // Liming
                if let liming = plan.limingRequirement {
                    PoznanLimingCard(liming: liming)
                }

                // Sample Results
                if !plan.sampleCalculations.isEmpty {
                    MTCard {
                        VStack(alignment: .leading, spacing: MTSpacing.sm) {
                            Text("Wyniki per próbka")
                                .font(MTTypography.headlineMedium)

                            ForEach(plan.sampleCalculations) { calc in
                                SampleResultRow(calc: calc)
                                if calc.id != plan.sampleCalculations.last?.id {
                                    Divider()
                                }
                            }
                        }
                    }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle(plan.crop)
        .navigationBarTitleDisplayMode(.inline)
    }

    private func infoChip(_ label: String, value: String) -> some View {
        VStack(spacing: 2) {
            Text(label)
                .font(MTTypography.caption)
                .foregroundStyle(.mtTextSecondary)
            Text(value)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }
}

// MARK: - Dose Summary Card

struct PlanDoseSummaryCard: View {
    let summary: PoznanDoseSummary

    private var nutrients: [(label: String, value: Double, color: Color)] {
        var items: [(String, Double, Color)] = [
            ("P₂O₅", summary.P2O5, .orange),
            ("K₂O", summary.K2O, .purple),
            ("MgO", summary.MgO, .teal),
        ]
        if summary.CaO > 0 {
            items.append(("CaO", summary.CaO, .brown))
        }
        return items
    }

    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                Text("Dawki nawożenia")
                    .font(MTTypography.headlineMedium)
                Text("Średnia z próbek [kg/ha]")
                    .font(MTTypography.caption)
                    .foregroundStyle(.mtTextSecondary)

                HStack(spacing: MTSpacing.sm) {
                    ForEach(nutrients, id: \.label) { n in
                        VStack(spacing: 4) {
                            Text(n.label)
                                .font(MTTypography.caption)
                                .foregroundStyle(n.color.opacity(0.7))
                            Text("\(Int(n.value))")
                                .font(MTTypography.displaySmall)
                                .foregroundStyle(n.color)
                            Text("kg/ha")
                                .font(.system(size: 10))
                                .foregroundStyle(.mtTextSecondary)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, MTSpacing.sm)
                        .background(n.color.opacity(0.08))
                        .clipShape(RoundedRectangle(cornerRadius: 8))
                    }
                }
            }
        }
    }
}

// MARK: - Liming Card

struct PoznanLimingCard: View {
    let liming: PoznanLimingRequirement

    private var color: Color {
        switch liming.need {
        case "konieczne": return .red
        case "potrzebne": return .orange
        case "wskazane": return .yellow
        default: return .green
        }
    }

    var body: some View {
        MTCard {
            HStack(spacing: MTSpacing.md) {
                Image(systemName: "drop.fill")
                    .font(.system(size: 24))
                    .foregroundStyle(color)

                VStack(alignment: .leading, spacing: 2) {
                    Text("Potrzeby wapnowania")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                    Text(liming.displayName)
                        .font(MTTypography.headlineMedium)
                        .foregroundStyle(color)
                    if liming.doseCaOTonPerHa > 0 {
                        Text(String(format: "%.1f t CaO/ha", liming.doseCaOTonPerHa))
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextPrimary)
                    }
                }
                Spacer()
            }
        }
    }
}

// MARK: - Sample Result Row

struct SampleResultRow: View {
    let calc: PoznanSampleCalc

    var body: some View {
        VStack(alignment: .leading, spacing: MTSpacing.xs) {
            Text("Próbka \(calc.sampleId)")
                .font(MTTypography.bodySmall)
                .fontWeight(.semibold)
                .foregroundStyle(.mtTextPrimary)

            HStack(spacing: MTSpacing.lg) {
                nutrientValue("P₂O₅", value: calc.P2O5.doseFinal, color: .orange)
                nutrientValue("K₂O", value: calc.K2O.doseFinal, color: .purple)
                nutrientValue("MgO", value: calc.MgO.doseFinal, color: .teal)
                if let liming = calc.limingDose {
                    nutrientValue("CaO", value: liming * 1000, color: .brown)
                }
            }
        }
        .padding(.vertical, MTSpacing.xxs)
    }

    private func nutrientValue(_ label: String, value: Double, color: Color) -> some View {
        VStack(spacing: 2) {
            Text(label)
                .font(.system(size: 10))
                .foregroundStyle(color.opacity(0.7))
            Text("\(Int(value))")
                .font(MTTypography.headlineSmall)
                .foregroundStyle(color)
        }
    }
}
