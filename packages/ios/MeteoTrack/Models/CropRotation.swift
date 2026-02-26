import Foundation

struct CropRotationEntry: Codable, Identifiable {
    let id: String
    var fieldId: String
    var seasonYear: String
    var seasonType: SeasonType
    var cropName: String
    var cropVariety: String?
    var sowingDate: Date?
    var harvestDate: Date?
    var yieldTonnesPerHa: Double?
    var capCompliant: Bool?
    var notes: String?

    enum SeasonType: String, Codable {
        case main, cover, `catch`, stubble

        var displayName: String {
            switch self {
            case .main: return "Główny"
            case .cover: return "Okrywowy"
            case .catch: return "Międzyplon"
            case .stubble: return "Pożniwny"
            }
        }
    }
}

struct CropType: Codable, Identifiable {
    let id: String
    var name: String
    var group: CropGroup
    var isWinter: Bool
    var sowingMonths: [Int]
    var harvestMonths: [Int]
    var varieties: [CropVariety]
    var sortOrder: Int?

    enum CropGroup: String, Codable, CaseIterable {
        case cereals, oilseeds, root_crops, legumes, grasses, other

        var displayName: String {
            switch self {
            case .cereals: return "Zboża"
            case .oilseeds: return "Oleiste"
            case .root_crops: return "Okopowe"
            case .legumes: return "Strączkowe"
            case .grasses: return "Trawy"
            case .other: return "Inne"
            }
        }

        var icon: String {
            switch self {
            case .cereals: return "🌾"
            case .oilseeds: return "🌻"
            case .root_crops: return "🥔"
            case .legumes: return "🫘"
            case .grasses: return "🌿"
            case .other: return "🌱"
            }
        }
    }

    struct CropVariety: Codable, Identifiable {
        let id: String
        var name: String
        var breeder: String?
        var yearRegistered: Int?
    }
}

struct SeasonPlan: Codable, Identifiable {
    let id: String
    var accountId: String
    var farmId: String
    var season: String
    var status: PlanStatus
    var submittedBy: String?
    var submittedAt: Date?
    var reviewedBy: String?
    var reviewedAt: Date?
    var reviewComment: String?
    var activatedAt: Date?
    var completedAt: Date?
    var revertedAt: Date?
    var createdAt: Date?
    var updatedAt: Date?

    enum PlanStatus: String, Codable {
        case draft, review, approved, active, completed

        var displayName: String {
            switch self {
            case .draft: return "Szkic"
            case .review: return "Do przeglądu"
            case .approved: return "Zatwierdzone"
            case .active: return "Aktywne"
            case .completed: return "Zakończone"
            }
        }

        var badgeVariant: MTBadge.Variant {
            switch self {
            case .draft: return .neutral
            case .review: return .warning
            case .approved: return .info
            case .active: return .success
            case .completed: return .neutral
            }
        }

        var icon: String {
            switch self {
            case .draft: return "pencil"
            case .review: return "eye"
            case .approved: return "checkmark.seal"
            case .active: return "play.fill"
            case .completed: return "checkmark.circle.fill"
            }
        }
    }
}
