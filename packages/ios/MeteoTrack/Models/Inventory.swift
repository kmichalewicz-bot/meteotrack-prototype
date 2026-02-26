import Foundation

struct InventoryItem: Codable, Identifiable {
    let id: String
    var farmId: String
    var productName: String
    var category: InventoryCategory
    var quantity: Double
    var unit: String
    var lowStockThreshold: Double?
    var costPerUnit: Double?
    var totalValue: Double?
    var batchNumber: String?
    var expiryDate: Date?
    var storageLocationId: String?
    var supplier: String?
    var status: String?
    var createdAt: Date?
    var updatedAt: Date?

    var isLowStock: Bool {
        guard let threshold = lowStockThreshold else { return false }
        return quantity <= threshold
    }

    enum InventoryCategory: String, Codable, CaseIterable {
        case seeds = "seeds"
        case fertilizers = "fertilizers"
        case pesticides = "pesticides"
        case fuel = "fuel"
        case spare_parts = "spare_parts"
        case other = "other"

        var displayName: String {
            switch self {
            case .seeds: return "Nasiona"
            case .fertilizers: return "Nawozy"
            case .pesticides: return "Środki ochrony"
            case .fuel: return "Paliwo"
            case .spare_parts: return "Części zamienne"
            case .other: return "Inne"
            }
        }

        var icon: String {
            switch self {
            case .seeds: return "leaf.fill"
            case .fertilizers: return "drop.triangle.fill"
            case .pesticides: return "shield.fill"
            case .fuel: return "fuelpump.fill"
            case .spare_parts: return "wrench.and.screwdriver.fill"
            case .other: return "shippingbox.fill"
            }
        }

        var color: String {
            switch self {
            case .seeds: return "#22C55E"
            case .fertilizers: return "#3B82F6"
            case .pesticides: return "#EF4444"
            case .fuel: return "#F59E0B"
            case .spare_parts: return "#8B5CF6"
            case .other: return "#6B7280"
            }
        }
    }
}

struct StockMovement: Codable, Identifiable {
    let id: String
    var itemId: String
    var productName: String
    var direction: MovementDirection
    var quantity: Double
    var unit: String
    var notes: String?
    var performedBy: String?
    var createdAt: Date?

    enum MovementDirection: String, Codable {
        case `in`, out

        var displayName: String {
            switch self {
            case .in: return "Przyjęcie"
            case .out: return "Wydanie"
            }
        }

        var icon: String {
            switch self {
            case .in: return "arrow.down.circle.fill"
            case .out: return "arrow.up.circle.fill"
            }
        }
    }
}

struct FuelTank: Codable, Identifiable {
    let id: String
    var farmId: String
    var name: String
    var fuelType: FuelType
    var capacityLiters: Double
    var currentLevel: Double
    var lowThreshold: Double?
    var costPerLiter: Double?
    var status: String?
    var createdAt: Date?
    var updatedAt: Date?

    var fillPercentage: Double {
        guard capacityLiters > 0 else { return 0 }
        return (currentLevel / capacityLiters) * 100
    }

    var isLow: Bool {
        guard let threshold = lowThreshold else { return fillPercentage < 20 }
        return currentLevel <= threshold
    }

    enum FuelType: String, Codable, CaseIterable {
        case diesel = "diesel"
        case petrol = "petrol"
        case adblue = "adblue"

        var displayName: String {
            switch self {
            case .diesel: return "Diesel"
            case .petrol: return "Benzyna"
            case .adblue: return "AdBlue"
            }
        }
    }
}

struct Refueling: Codable, Identifiable {
    let id: String
    var fuelTankId: String
    var quantity: Double
    var costPerLiter: Double?
    var totalCost: Double?
    var date: Date?
    var createdAt: Date?
}

struct StorageLocation: Codable, Identifiable {
    let id: String
    var farmId: String
    var name: String
    var locationCode: String?
    var addressLine1: String?
    var city: String?
    var postalCode: String?
    var status: String?
}

struct Invoice: Codable, Identifiable {
    let id: String
    var farmId: String
    var vendorName: String
    var invoiceNumber: String
    var invoiceDate: Date?
    var amount: Double
    var status: InvoiceStatus
    var items: [InvoiceItem]?
    var approvedBy: String?
    var rejectedBy: String?
    var rejectionReason: String?
    var createdAt: Date?

    enum InvoiceStatus: String, Codable {
        case pending, approved, rejected

        var displayName: String {
            switch self {
            case .pending: return "Oczekująca"
            case .approved: return "Zatwierdzona"
            case .rejected: return "Odrzucona"
            }
        }

        var badgeVariant: MTBadge.Variant {
            switch self {
            case .pending: return .warning
            case .approved: return .success
            case .rejected: return .error
            }
        }
    }

    struct InvoiceItem: Codable {
        var name: String
        var quantity: Double?
        var unit: String?
        var unitPrice: Double?
        var totalPrice: Double?
    }
}
