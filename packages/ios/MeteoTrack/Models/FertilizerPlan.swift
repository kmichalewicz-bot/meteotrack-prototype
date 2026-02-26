import Foundation

struct FertilizerPlan: Codable, Identifiable {
    let id: String
    var farmId: String
    var fieldId: String
    var fieldName: String
    var name: String
    var season: String
    var status: PlanState
    var strategy: String
    var products: [PlanProduct]
    var totalCostPerHa: Double
    var totalCost: Double
    var estimatedRoi: Double?
    var applicationWindows: [ApplicationWindow]?
    var createdAt: Date?
    var updatedAt: Date?

    enum PlanState: String, Codable {
        case draft, active, completed, archived

        var displayName: String {
            switch self {
            case .draft: return "Szkic"
            case .active: return "Aktywny"
            case .completed: return "Zakończony"
            case .archived: return "Archiwum"
            }
        }

        var badgeVariant: MTBadge.Variant {
            switch self {
            case .draft: return .neutral
            case .active: return .success
            case .completed: return .info
            case .archived: return .neutral
            }
        }
    }

    struct PlanProduct: Codable, Identifiable {
        var id: String { name }
        var name: String
        var type: String
        var dosePerHa: Double
        var unit: String
        var costPerUnit: Double
        var totalCostPerHa: Double
        var nutrients: [String: Double]?
    }

    struct ApplicationWindow: Codable, Identifiable {
        var id: String { "\(startDate)-\(endDate)" }
        var productName: String
        var startDate: String
        var endDate: String
        var notes: String?
    }
}
