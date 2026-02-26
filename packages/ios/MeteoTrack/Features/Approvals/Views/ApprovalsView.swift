import SwiftUI

struct ApprovalsView: View {
    @EnvironmentObject private var farmService: FarmService
    @State private var pendingPlans: [PlanReview] = PlanReview.sampleData

    struct PlanReview: Identifiable {
        let id = UUID()
        let farmName: String
        let season: String
        let submittedBy: String
        let submittedAt: Date
        let fieldCount: Int
        let totalArea: Double
        let cropBreakdown: [(crop: String, area: Double)]
        let rotationWarnings: Int
    }

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Stats
                HStack(spacing: MTSpacing.sm) {
                    MTStatCard(title: "Do przeglądu", value: "\(pendingPlans.count)", icon: "clock.fill", color: MTColors.warning)
                    MTStatCard(title: "Zatwierdzone", value: "12", icon: "checkmark.seal.fill", color: MTColors.success)
                }

                // Pending reviews
                ForEach(pendingPlans) { plan in
                    approvalCard(plan)
                }

                if pendingPlans.isEmpty {
                    MTEmptyState(
                        icon: "checkmark.seal",
                        title: "Brak oczekujących",
                        message: "Wszystkie plany zostały przejrzane"
                    )
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Zatwierdzenia")
    }

    private func approvalCard(_ plan: PlanReview) -> some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(plan.farmName)
                            .font(MTTypography.headlineMedium)
                            .foregroundStyle(.mtTextPrimary)
                        Text("Sezon \(plan.season)")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                    MTBadge("Do przeglądu", variant: .warning, icon: "clock")
                }

                Divider()

                // Stats row
                HStack(spacing: MTSpacing.lg) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(plan.fieldCount)")
                            .font(MTTypography.headlineSmall)
                        Text("Pola")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    VStack(alignment: .leading, spacing: 2) {
                        Text(String(format: "%.0f ha", plan.totalArea))
                            .font(MTTypography.headlineSmall)
                        Text("Powierzchnia")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    if plan.rotationWarnings > 0 {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("\(plan.rotationWarnings)")
                                .font(MTTypography.headlineSmall)
                                .foregroundStyle(MTColors.warning)
                            Text("Ostrzeżenia")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                        }
                    }
                }

                // Crop breakdown
                VStack(alignment: .leading, spacing: MTSpacing.xxs) {
                    Text("Uprawy:")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                    FlowLayout(spacing: 4) {
                        ForEach(plan.cropBreakdown, id: \.crop) { item in
                            MTBadge("\(item.crop) (\(String(format: "%.0f", item.area)) ha)", variant: .success, icon: "leaf")
                        }
                    }
                }

                // Submitted by
                HStack {
                    Image(systemName: "person.circle")
                        .foregroundStyle(.mtTextSecondary)
                    Text("Wysłane przez: \(plan.submittedBy)")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                    Spacer()
                    Text(plan.submittedAt, style: .relative)
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                }

                // Actions
                HStack(spacing: MTSpacing.sm) {
                    MTButton("Zatwierdź", icon: "checkmark", style: .primary, size: .small) {
                        // Approve
                    }
                    MTButton("Odrzuć", icon: "xmark", style: .outline, size: .small) {
                        // Reject
                    }
                    Spacer()
                    MTButton("Szczegóły", style: .ghost, size: .small) {
                        // View details
                    }
                }
            }
        }
    }
}

// MARK: - Flow Layout

struct FlowLayout: Layout {
    var spacing: CGFloat = 4

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let result = layout(subviews: subviews, proposal: proposal)
        return result.size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let result = layout(subviews: subviews, proposal: proposal)
        for (index, position) in result.positions.enumerated() {
            subviews[index].place(at: CGPoint(x: bounds.minX + position.x, y: bounds.minY + position.y), proposal: .unspecified)
        }
    }

    private func layout(subviews: Subviews, proposal: ProposedViewSize) -> (size: CGSize, positions: [CGPoint]) {
        let maxWidth = proposal.width ?? .infinity
        var positions: [CGPoint] = []
        var currentX: CGFloat = 0
        var currentY: CGFloat = 0
        var lineHeight: CGFloat = 0

        for subview in subviews {
            let size = subview.sizeThatFits(.unspecified)
            if currentX + size.width > maxWidth, currentX > 0 {
                currentX = 0
                currentY += lineHeight + spacing
                lineHeight = 0
            }
            positions.append(CGPoint(x: currentX, y: currentY))
            lineHeight = max(lineHeight, size.height)
            currentX += size.width + spacing
        }

        return (CGSize(width: maxWidth, height: currentY + lineHeight), positions)
    }
}

extension ApprovalsView.PlanReview {
    static let sampleData: [ApprovalsView.PlanReview] = [
        .init(farmName: "Gospodarstwo Kowalski", season: "2025/26", submittedBy: "Jan Kowalski",
              submittedAt: Date().addingTimeInterval(-3600 * 2),
              fieldCount: 8, totalArea: 120,
              cropBreakdown: [(crop: "Pszenica oz.", area: 45), (crop: "Rzepak oz.", area: 30), (crop: "Kukurydza", area: 25), (crop: "Jęczmień jar.", area: 20)],
              rotationWarnings: 2),
        .init(farmName: "Agro Nowak", season: "2025/26", submittedBy: "Anna Nowak",
              submittedAt: Date().addingTimeInterval(-3600 * 8),
              fieldCount: 5, totalArea: 75,
              cropBreakdown: [(crop: "Pszenica oz.", area: 40), (crop: "Burak cukrowy", area: 20), (crop: "Groch", area: 15)],
              rotationWarnings: 0),
    ]
}
