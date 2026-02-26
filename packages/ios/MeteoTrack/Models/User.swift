import Foundation

struct MTUser: Codable, Identifiable {
    let id: String
    var email: String
    var phone: String?
    var displayName: String?
    var photoUrl: String?
    var userType: UserType
    var accountStatus: AccountStatus
    var verificationLevel: VerificationLevel
    var mfaEnabled: Bool
    var farmMemberships: [FarmMembership]
    var createdAt: Date?
    var lastLoginAt: Date?

    enum UserType: String, Codable, CaseIterable {
        case farmer = "farmer"
        case advisor = "advisor"
        case company = "company"
        case partner = "partner"
        case staff = "staff"
        case family = "family"

        var displayName: String {
            switch self {
            case .farmer: return "Rolnik"
            case .advisor: return "Doradca"
            case .company: return "Firma"
            case .partner: return "Partner"
            case .staff: return "Pracownik"
            case .family: return "Rodzina"
            }
        }

        var icon: String {
            switch self {
            case .farmer: return "person.crop.rectangle"
            case .advisor: return "person.badge.shield.checkmark"
            case .company: return "building.2"
            case .partner: return "handshake"
            case .staff: return "person.badge.key"
            case .family: return "person.2"
            }
        }
    }

    enum AccountStatus: String, Codable {
        case active, suspended, deleted
    }

    enum VerificationLevel: String, Codable {
        case basic, full
    }
}

struct FarmMembership: Codable, Identifiable {
    var id: String { farmId }
    let farmId: String
    let farmName: String
    let role: FarmRole
    let joinedAt: Date?

    enum FarmRole: String, Codable {
        case owner, manager, worker, viewer

        var displayName: String {
            switch self {
            case .owner: return "Właściciel"
            case .manager: return "Zarządca"
            case .worker: return "Pracownik"
            case .viewer: return "Obserwator"
            }
        }
    }
}
