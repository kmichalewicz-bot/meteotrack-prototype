import SwiftUI

struct InventoryDashboardView: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @State private var showAddStock = false
    @State private var selectedCategory: InventoryItem.InventoryCategory?

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Quick nav
                inventoryNavBar

                // Category cards
                categoryGrid

                // Summary stats
                summarySection

                // Low stock alerts
                if !lowStockItems.isEmpty {
                    alertsSection
                }

                // Recent movements
                movementsSection

                // Fuel tanks
                if !inventoryService.fuelTanks.isEmpty {
                    fuelSection
                }
            }
            .padding(.horizontal, MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Magazyn")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Button("Dodaj stan", systemImage: "plus") { showAddStock = true }
                    NavigationLink(destination: FuelManagementView()) {
                        Label("Paliwo", systemImage: "fuelpump.fill")
                    }
                    NavigationLink(destination: InvoiceListView()) {
                        Label("Faktury", systemImage: "doc.text.fill")
                    }
                    NavigationLink(destination: MovementsListView()) {
                        Label("Ruchy magazynowe", systemImage: "arrow.left.arrow.right")
                    }
                    Divider()
                    Button("Wczytaj dane demo", systemImage: "square.and.arrow.down") {
                        seedDemo()
                    }
                } label: {
                    Image(systemName: "ellipsis.circle")
                }
            }
        }
        .sheet(isPresented: $showAddStock) {
            AddStockSheet()
        }
        .task {
            if let farmId = farmService.currentFarm?.id {
                await inventoryService.loadInventory(farmId: farmId)
            }
        }
    }

    // MARK: - Nav Bar

    private var inventoryNavBar: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: MTSpacing.xs) {
                navButton(title: "Dodaj", icon: "plus.circle.fill", color: MTColors.field500) {
                    showAddStock = true
                }
                NavigationLink(destination: FuelManagementView()) {
                    navLabel(title: "Paliwo", icon: "fuelpump.fill", color: MTColors.harvest500)
                }
                NavigationLink(destination: InvoiceListView()) {
                    navLabel(title: "Faktury", icon: "doc.text.fill", color: MTColors.info)
                }
                NavigationLink(destination: MovementsListView()) {
                    navLabel(title: "Ruchy", icon: "arrow.left.arrow.right", color: MTColors.soil500)
                }
            }
        }
    }

    private func navButton(title: String, icon: String, color: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            navLabel(title: title, icon: icon, color: color)
        }
    }

    private func navLabel(title: String, icon: String, color: Color) -> some View {
        HStack(spacing: 6) {
            Image(systemName: icon)
                .font(.system(size: 14))
            Text(title)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
        }
        .foregroundStyle(color)
        .padding(.horizontal, MTSpacing.sm)
        .padding(.vertical, MTSpacing.xs)
        .background(color.opacity(0.12))
        .clipShape(Capsule())
    }

    // MARK: - Category Grid

    private var categoryGrid: some View {
        LazyVGrid(columns: [
            GridItem(.flexible(), spacing: MTSpacing.sm),
            GridItem(.flexible(), spacing: MTSpacing.sm),
            GridItem(.flexible(), spacing: MTSpacing.sm)
        ], spacing: MTSpacing.sm) {
            ForEach(InventoryItem.InventoryCategory.allCases, id: \.self) { category in
                let count = inventoryService.items.filter { $0.category == category }.count
                Button {
                    selectedCategory = selectedCategory == category ? nil : category
                } label: {
                    VStack(spacing: MTSpacing.xs) {
                        Image(systemName: category.icon)
                            .font(.system(size: 22))
                            .foregroundStyle(Color(hex: category.color))
                        Text(category.displayName)
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextPrimary)
                        Text("\(count)")
                            .font(MTTypography.headlineSmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, MTSpacing.sm)
                    .background(selectedCategory == category ? Color(hex: category.color).opacity(0.1) : Color.mtSurface)
                    .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
                    .overlay(
                        RoundedRectangle(cornerRadius: MTRadius.md)
                            .strokeBorder(selectedCategory == category ? Color(hex: category.color) : .clear, lineWidth: 1.5)
                    )
                }
            }
        }
    }

    // MARK: - Summary

    private var summarySection: some View {
        MTCard {
            HStack(spacing: MTSpacing.lg) {
                VStack(spacing: 4) {
                    Text(String(format: "%.0f PLN", totalValue))
                        .font(MTTypography.displaySmall)
                        .foregroundStyle(.mtTextPrimary)
                    Text("Wartość magazynu")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                }
                Spacer()
                VStack(spacing: 4) {
                    Text("\(inventoryService.items.count)")
                        .font(MTTypography.displaySmall)
                        .foregroundStyle(.mtTextPrimary)
                    Text("Pozycji")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                }
                Spacer()
                VStack(spacing: 4) {
                    Text("\(lowStockItems.count)")
                        .font(MTTypography.displaySmall)
                        .foregroundStyle(lowStockItems.isEmpty ? .mtTextPrimary : MTColors.warning)
                    Text("Niski stan")
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                }
            }
        }
    }

    // MARK: - Alerts

    private var alertsSection: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    Image(systemName: "exclamationmark.triangle.fill")
                        .foregroundStyle(MTColors.warning)
                    Text("Niski stan magazynowy")
                        .font(MTTypography.headlineSmall)
                }

                ForEach(lowStockItems) { item in
                    HStack {
                        Image(systemName: item.category.icon)
                            .foregroundStyle(Color(hex: item.category.color))
                            .frame(width: 24)
                        Text(item.productName)
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextPrimary)
                        Spacer()
                        Text("\(String(format: "%.0f", item.quantity)) \(item.unit)")
                            .font(MTTypography.bodySmall)
                            .fontWeight(.medium)
                            .foregroundStyle(MTColors.error)
                    }
                }
            }
        }
    }

    // MARK: - Movements

    private var movementsSection: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                MTSectionHeader("Ostatnie ruchy", action: "Wszystkie") {}

                if inventoryService.movements.isEmpty {
                    Text("Brak ruchów magazynowych")
                        .font(MTTypography.bodySmall)
                        .foregroundStyle(.mtTextSecondary)
                        .frame(maxWidth: .infinity, alignment: .center)
                        .padding(.vertical, MTSpacing.md)
                } else {
                    ForEach(inventoryService.movements.prefix(5)) { movement in
                        HStack(spacing: MTSpacing.sm) {
                            Image(systemName: movement.direction.icon)
                                .foregroundStyle(movement.direction == .in ? MTColors.success : MTColors.error)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(movement.productName)
                                    .font(MTTypography.bodySmall)
                                    .foregroundStyle(.mtTextPrimary)
                                if let date = movement.createdAt {
                                    Text(date, style: .relative)
                                        .font(MTTypography.caption)
                                        .foregroundStyle(.mtTextSecondary)
                                }
                            }
                            Spacer()
                            Text("\(movement.direction == .in ? "+" : "-")\(String(format: "%.0f", movement.quantity)) \(movement.unit)")
                                .font(MTTypography.bodySmall)
                                .fontWeight(.medium)
                                .foregroundStyle(movement.direction == .in ? MTColors.success : MTColors.error)
                        }
                    }
                }
            }
        }
    }

    // MARK: - Fuel Section

    private var fuelSection: some View {
        VStack(alignment: .leading, spacing: MTSpacing.sm) {
            MTSectionHeader("Zbiorniki paliwa")

            ForEach(inventoryService.fuelTanks) { tank in
                FuelTankCardView(tank: tank)
            }
        }
    }

    // MARK: - Computed

    private var totalValue: Double {
        inventoryService.items.compactMap(\.totalValue).reduce(0, +)
    }

    private var lowStockItems: [InventoryItem] {
        inventoryService.items.filter(\.isLowStock)
    }

    private var filteredItems: [InventoryItem] {
        guard let category = selectedCategory else { return inventoryService.items }
        return inventoryService.items.filter { $0.category == category }
    }

    private func seedDemo() {
        Task {
            if let farmId = farmService.currentFarm?.id {
                try? await inventoryService.seedDemoData(farmId: farmId)
            }
        }
    }
}

// MARK: - Fuel Tank Card

struct FuelTankCardView: View {
    let tank: FuelTank

    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    Image(systemName: "fuelpump.fill")
                        .foregroundStyle(MTColors.harvest500)
                    Text(tank.name)
                        .font(MTTypography.headlineSmall)
                        .foregroundStyle(.mtTextPrimary)
                    MTBadge(tank.fuelType.displayName, variant: .neutral)
                    Spacer()
                    if tank.isLow {
                        MTBadge("Niski", variant: .error, icon: "exclamationmark.triangle")
                    }
                }

                HStack(spacing: MTSpacing.lg) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(String(format: "%.0f L", tank.currentLevel))
                            .font(MTTypography.displaySmall)
                            .foregroundStyle(.mtTextPrimary)
                        Text("z \(String(format: "%.0f", tank.capacityLiters)) L")
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                    }

                    Spacer()

                    MTGauge(
                        value: tank.fillPercentage,
                        label: "",
                        unit: "%",
                        color: tank.isLow ? MTColors.error : MTColors.harvest500
                    )
                }

                ProgressView(value: tank.fillPercentage / 100)
                    .tint(tank.isLow ? MTColors.error : MTColors.harvest500)
            }
        }
    }
}

// MARK: - Add Stock Sheet

struct AddStockSheet: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @Environment(\.dismiss) private var dismiss
    @State private var productName = ""
    @State private var category: InventoryItem.InventoryCategory = .fertilizers
    @State private var quantity = ""
    @State private var unit = "kg"
    @State private var costPerUnit = ""
    @State private var isLoading = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Produkt") {
                    TextField("Nazwa produktu", text: $productName)
                    Picker("Kategoria", selection: $category) {
                        ForEach(InventoryItem.InventoryCategory.allCases, id: \.self) { cat in
                            Label(cat.displayName, systemImage: cat.icon)
                                .tag(cat)
                        }
                    }
                }

                Section("Ilość") {
                    HStack {
                        TextField("Ilość", text: $quantity)
                            .keyboardType(.decimalPad)
                        Picker("Jednostka", selection: $unit) {
                            Text("kg").tag("kg")
                            Text("L").tag("L")
                            Text("szt").tag("szt")
                            Text("t").tag("t")
                        }
                        .pickerStyle(.segmented)
                    }
                }

                Section("Koszt (opcjonalnie)") {
                    TextField("Koszt za jednostkę (PLN)", text: $costPerUnit)
                        .keyboardType(.decimalPad)
                }
            }
            .navigationTitle("Dodaj do magazynu")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Dodaj") {
                        // Add stock logic
                        dismiss()
                    }
                    .fontWeight(.semibold)
                    .disabled(productName.isEmpty || quantity.isEmpty)
                }
            }
        }
    }
}
