import SwiftUI

struct InvoiceListView: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @State private var selectedStatus: Invoice.InvoiceStatus?

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Filter chips
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: MTSpacing.xs) {
                        filterChip("Wszystkie", isSelected: selectedStatus == nil) {
                            selectedStatus = nil
                        }
                        ForEach([Invoice.InvoiceStatus.pending, .approved, .rejected], id: \.self) { status in
                            filterChip(status.displayName, isSelected: selectedStatus == status) {
                                selectedStatus = status
                            }
                        }
                    }
                }

                // Invoice list
                if filteredInvoices.isEmpty {
                    MTEmptyState(
                        icon: "doc.text",
                        title: "Brak faktur",
                        message: "Zeskanuj lub dodaj fakturę aby zobaczyć ją tutaj"
                    )
                } else {
                    ForEach(filteredInvoices) { invoice in
                        invoiceCard(invoice)
                    }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Faktury")
        .task {
            if let farmId = farmService.currentFarm?.id {
                await inventoryService.loadInvoices(farmId: farmId)
            }
        }
    }

    private var filteredInvoices: [Invoice] {
        guard let status = selectedStatus else { return inventoryService.invoices }
        return inventoryService.invoices.filter { $0.status == status }
    }

    private func filterChip(_ title: String, isSelected: Bool, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            Text(title)
                .font(MTTypography.bodySmall)
                .fontWeight(isSelected ? .semibold : .regular)
                .foregroundStyle(isSelected ? .white : .mtTextSecondary)
                .padding(.horizontal, MTSpacing.md)
                .padding(.vertical, MTSpacing.xs)
                .background(isSelected ? MTColors.field500 : Color.mtSurface)
                .clipShape(Capsule())
        }
    }

    private func invoiceCard(_ invoice: Invoice) -> some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(invoice.vendorName)
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextPrimary)
                        Text(invoice.invoiceNumber)
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                    MTBadge(invoice.status.displayName, variant: invoice.status.badgeVariant)
                }

                Divider()

                HStack {
                    if let date = invoice.invoiceDate {
                        Label(date.formatted(date: .abbreviated, time: .omitted), systemImage: "calendar")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                    Text(String(format: "%.2f PLN", invoice.amount))
                        .font(MTTypography.headlineMedium)
                        .foregroundStyle(.mtTextPrimary)
                }

                if invoice.status == .pending {
                    HStack(spacing: MTSpacing.sm) {
                        MTButton("Zatwierdź", icon: "checkmark", style: .primary, size: .small) {
                            approveInvoice(invoice)
                        }
                        MTButton("Odrzuć", icon: "xmark", style: .outline, size: .small) {}
                    }
                }
            }
        }
    }

    private func approveInvoice(_ invoice: Invoice) {
        Task {
            if let farmId = farmService.currentFarm?.id {
                try? await inventoryService.approveInvoice(farmId: farmId, invoiceId: invoice.id)
            }
        }
    }
}

// MARK: - Movements List

struct MovementsListView: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.xs) {
                ForEach(inventoryService.movements) { movement in
                    MTCard {
                        HStack(spacing: MTSpacing.sm) {
                            Image(systemName: movement.direction.icon)
                                .font(.system(size: 24))
                                .foregroundStyle(movement.direction == .in ? MTColors.success : MTColors.error)

                            VStack(alignment: .leading, spacing: 2) {
                                Text(movement.productName)
                                    .font(MTTypography.headlineSmall)
                                    .foregroundStyle(.mtTextPrimary)
                                Text(movement.direction.displayName)
                                    .font(MTTypography.caption)
                                    .foregroundStyle(.mtTextSecondary)
                                if let notes = movement.notes {
                                    Text(notes)
                                        .font(MTTypography.caption)
                                        .foregroundStyle(.mtTextTertiary)
                                }
                            }

                            Spacer()

                            VStack(alignment: .trailing, spacing: 2) {
                                Text("\(movement.direction == .in ? "+" : "-")\(String(format: "%.0f", movement.quantity))")
                                    .font(MTTypography.headlineMedium)
                                    .foregroundStyle(movement.direction == .in ? MTColors.success : MTColors.error)
                                Text(movement.unit)
                                    .font(MTTypography.caption)
                                    .foregroundStyle(.mtTextSecondary)
                            }
                        }
                    }
                }

                if inventoryService.movements.isEmpty {
                    MTEmptyState(icon: "arrow.left.arrow.right", title: "Brak ruchów", message: "Ruchy magazynowe pojawią się tutaj")
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Ruchy magazynowe")
        .task {
            if let farmId = farmService.currentFarm?.id {
                await inventoryService.loadMovements(farmId: farmId)
            }
        }
    }
}
