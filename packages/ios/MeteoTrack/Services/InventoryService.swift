import Foundation

@MainActor
final class InventoryService: ObservableObject {
    static let shared = InventoryService()

    @Published var items: [InventoryItem] = []
    @Published var movements: [StockMovement] = []
    @Published var fuelTanks: [FuelTank] = []
    @Published var storageLocations: [StorageLocation] = []
    @Published var invoices: [Invoice] = []
    @Published var isLoading = false
    @Published var error: String?

    private let api = CloudFunctionService.shared

    private init() {}

    // MARK: - Load All Inventory

    func loadInventory(farmId: String) async {
        isLoading = true
        error = nil
        do {
            if let result = try await api.callRaw("getInventory", data: ["farmId": farmId]) as? [String: Any] {
                if let itemsArray = result["items"] as? [[String: Any]] {
                    let data = try JSONSerialization.data(withJSONObject: itemsArray)
                    items = try JSONDecoder().decode([InventoryItem].self, from: data)
                }
                if let tanksArray = result["fuelTanks"] as? [[String: Any]] {
                    let data = try JSONSerialization.data(withJSONObject: tanksArray)
                    fuelTanks = try JSONDecoder().decode([FuelTank].self, from: data)
                }
                if let locationsArray = result["storageLocations"] as? [[String: Any]] {
                    let data = try JSONSerialization.data(withJSONObject: locationsArray)
                    storageLocations = try JSONDecoder().decode([StorageLocation].self, from: data)
                }
            }
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    // MARK: - Stock Operations

    func addStock(farmId: String, itemId: String, quantity: Double, notes: String?) async throws {
        var params: [String: Any] = ["farmId": farmId, "itemId": itemId, "quantity": quantity]
        if let notes { params["notes"] = notes }
        try await api.callVoid("addStock", data: params)
        await loadInventory(farmId: farmId)
    }

    func removeStock(farmId: String, itemId: String, quantity: Double, notes: String?) async throws {
        var params: [String: Any] = ["farmId": farmId, "itemId": itemId, "quantity": quantity]
        if let notes { params["notes"] = notes }
        try await api.callVoid("removeStock", data: params)
        await loadInventory(farmId: farmId)
    }

    // MARK: - Movements

    func loadMovements(farmId: String) async {
        do {
            if let result = try await api.callRaw("getStockMovements", data: ["farmId": farmId]) as? [String: Any],
               let movementsArray = result["movements"] as? [[String: Any]] {
                let data = try JSONSerialization.data(withJSONObject: movementsArray)
                movements = try JSONDecoder().decode([StockMovement].self, from: data)
            }
        } catch {
            self.error = error.localizedDescription
        }
    }

    // MARK: - Fuel

    func logRefueling(farmId: String, fuelTankId: String, quantity: Double, costPerLiter: Double?) async throws {
        var params: [String: Any] = ["farmId": farmId, "fuelTankId": fuelTankId, "quantity": quantity]
        if let costPerLiter { params["costPerLiter"] = costPerLiter }
        try await api.callVoid("logRefueling", data: params)
        await loadInventory(farmId: farmId)
    }

    func createFuelTank(farmId: String, name: String, fuelType: String, capacityLiters: Double) async throws {
        try await api.callVoid("createFuelTank", data: [
            "farmId": farmId, "name": name, "fuelType": fuelType, "capacityLiters": capacityLiters
        ])
        await loadInventory(farmId: farmId)
    }

    // MARK: - Invoices

    func loadInvoices(farmId: String) async {
        do {
            if let result = try await api.callRaw("getInvoices", data: ["farmId": farmId]) as? [String: Any],
               let invoicesArray = result["invoices"] as? [[String: Any]] {
                let data = try JSONSerialization.data(withJSONObject: invoicesArray)
                invoices = try JSONDecoder().decode([Invoice].self, from: data)
            }
        } catch {
            self.error = error.localizedDescription
        }
    }

    func approveInvoice(farmId: String, invoiceId: String) async throws {
        try await api.callVoid("approveInvoice", data: [
            "farmId": farmId, "invoiceId": invoiceId, "approvedBy": "ios-user"
        ])
        await loadInvoices(farmId: farmId)
    }

    // MARK: - Seed Demo Data

    func seedDemoData(farmId: String) async throws {
        try await api.callVoid("seedInventoryData", data: ["farmId": farmId])
        await loadInventory(farmId: farmId)
    }
}
