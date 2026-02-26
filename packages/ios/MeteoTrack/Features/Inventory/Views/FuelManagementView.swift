import SwiftUI

struct FuelManagementView: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @State private var showAddTank = false
    @State private var showRefueling = false
    @State private var selectedTank: FuelTank?

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Summary
                MTCard {
                    HStack(spacing: MTSpacing.lg) {
                        VStack(spacing: 4) {
                            Text("\(inventoryService.fuelTanks.count)")
                                .font(MTTypography.displaySmall)
                            Text("Zbiorniki")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        Spacer()
                        VStack(spacing: 4) {
                            Text(String(format: "%.0f L", totalFuel))
                                .font(MTTypography.displaySmall)
                            Text("Łączny stan")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                        }
                        Spacer()
                        VStack(spacing: 4) {
                            Text(String(format: "%.0f L", totalCapacity))
                                .font(MTTypography.displaySmall)
                            Text("Pojemność")
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                        }
                    }
                }

                // Tank cards
                ForEach(inventoryService.fuelTanks) { tank in
                    Button {
                        selectedTank = tank
                        showRefueling = true
                    } label: {
                        FuelTankCardView(tank: tank)
                    }
                }

                if inventoryService.fuelTanks.isEmpty {
                    MTEmptyState(
                        icon: "fuelpump",
                        title: "Brak zbiorników",
                        message: "Dodaj zbiornik paliwa aby śledzić zużycie",
                        actionTitle: "Dodaj zbiornik"
                    ) { showAddTank = true }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Paliwo")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showAddTank = true } label: {
                    Image(systemName: "plus")
                }
            }
        }
        .sheet(isPresented: $showAddTank) {
            AddFuelTankSheet()
        }
        .sheet(isPresented: $showRefueling) {
            if let tank = selectedTank {
                RefuelingSheet(tank: tank)
            }
        }
    }

    private var totalFuel: Double {
        inventoryService.fuelTanks.reduce(0) { $0 + $1.currentLevel }
    }

    private var totalCapacity: Double {
        inventoryService.fuelTanks.reduce(0) { $0 + $1.capacityLiters }
    }
}

// MARK: - Add Fuel Tank Sheet

struct AddFuelTankSheet: View {
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var fuelType: FuelTank.FuelType = .diesel
    @State private var capacity = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("Zbiornik") {
                    TextField("Nazwa", text: $name)
                    Picker("Typ paliwa", selection: $fuelType) {
                        ForEach(FuelTank.FuelType.allCases, id: \.self) { type in
                            Text(type.displayName).tag(type)
                        }
                    }
                    TextField("Pojemność (L)", text: $capacity)
                        .keyboardType(.numberPad)
                }
            }
            .navigationTitle("Nowy zbiornik")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Dodaj") {
                        Task {
                            if let farmId = farmService.currentFarm?.id,
                               let cap = Double(capacity) {
                                try? await inventoryService.createFuelTank(
                                    farmId: farmId, name: name,
                                    fuelType: fuelType.rawValue, capacityLiters: cap
                                )
                            }
                            dismiss()
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(name.isEmpty || capacity.isEmpty)
                }
            }
        }
    }
}

// MARK: - Refueling Sheet

struct RefuelingSheet: View {
    let tank: FuelTank
    @EnvironmentObject private var farmService: FarmService
    @EnvironmentObject private var inventoryService: InventoryService
    @Environment(\.dismiss) private var dismiss
    @State private var quantity = ""
    @State private var costPerLiter = ""

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    HStack {
                        Text("Zbiornik")
                        Spacer()
                        Text(tank.name)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    HStack {
                        Text("Aktualny stan")
                        Spacer()
                        Text(String(format: "%.0f / %.0f L", tank.currentLevel, tank.capacityLiters))
                            .foregroundStyle(.mtTextSecondary)
                    }
                }

                Section("Tankowanie") {
                    TextField("Ilość (L)", text: $quantity)
                        .keyboardType(.decimalPad)
                    TextField("Cena za litr (PLN)", text: $costPerLiter)
                        .keyboardType(.decimalPad)
                }

                if let qty = Double(quantity), let price = Double(costPerLiter) {
                    Section("Podsumowanie") {
                        HStack {
                            Text("Koszt całkowity")
                            Spacer()
                            Text(String(format: "%.2f PLN", qty * price))
                                .fontWeight(.semibold)
                        }
                    }
                }
            }
            .navigationTitle("Tankowanie")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Zapisz") {
                        Task {
                            if let farmId = farmService.currentFarm?.id,
                               let qty = Double(quantity) {
                                try? await inventoryService.logRefueling(
                                    farmId: farmId, fuelTankId: tank.id,
                                    quantity: qty,
                                    costPerLiter: Double(costPerLiter)
                                )
                            }
                            dismiss()
                        }
                    }
                    .fontWeight(.semibold)
                    .disabled(quantity.isEmpty)
                }
            }
        }
    }
}
