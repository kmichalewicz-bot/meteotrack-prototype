import Foundation

struct Farm: Codable, Identifiable {
    let id: String
    var accountId: String
    var name: String
    var producerCode: String?
    var totalAreaHectares: Double
    var fieldCount: Int
    var status: FarmStatus
    var billingProfile: BillingProfile?
    var createdAt: Date?
    var updatedAt: Date?

    enum FarmStatus: String, Codable {
        case active, archived
    }

    struct BillingProfile: Codable {
        var paymentType: String?
        var tier: String?
        var billingEmail: String?
        var nip: String?
        var companyName: String?
        var address: String?
    }
}

struct FreemiumUsage: Codable {
    let totalHectares: Double
    let totalFields: Int
    let maxHectares: Double
    let maxFields: Int

    var hectaresUsedPercent: Double {
        guard maxHectares > 0 else { return 0 }
        return (totalHectares / maxHectares) * 100
    }

    var fieldsUsedPercent: Double {
        guard maxFields > 0 else { return 0 }
        return (Double(totalFields) / Double(maxFields)) * 100
    }

    var isAtLimit: Bool {
        totalHectares >= maxHectares || totalFields >= maxFields
    }
}
