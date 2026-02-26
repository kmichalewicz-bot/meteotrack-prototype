import Foundation

// MARK: - Poznań School Fertilization Plan

struct FertilizationPlanPoznan: Codable, Identifiable {
    let id: String
    var crop: String
    var season: String
    var plannedYield: Double
    var labMethod: String
    var soilCategory: String
    var status: PoznanPlanStatus
    var fieldSummary: PoznanDoseSummary
    var sampleCalculations: [PoznanSampleCalc]
    var limingRequirement: PoznanLimingRequirement?
    var createdAt: Date?
    var updatedAt: Date?

    enum CodingKeys: String, CodingKey {
        case id = "planId"
        case crop, season, plannedYield, labMethod, soilCategory, status
        case fieldSummary, sampleCalculations, limingRequirement
        case createdAt, updatedAt
    }
}

enum PoznanPlanStatus: String, Codable {
    case draft, calculated, approved, archived

    var displayName: String {
        switch self {
        case .draft: return "Szkic"
        case .calculated: return "Obliczony"
        case .approved: return "Zatwierdzony"
        case .archived: return "Archiwum"
        }
    }

    var badgeVariant: MTBadge.Variant {
        switch self {
        case .draft: return .neutral
        case .calculated: return .info
        case .approved: return .success
        case .archived: return .neutral
        }
    }
}

struct PoznanDoseSummary: Codable {
    var P2O5: Double
    var K2O: Double
    var MgO: Double
    var CaO: Double
}

struct PoznanNutrientCalcData: Codable {
    var uptake: Double
    var uptakeCorrected: Double
    var naturalLosses: Double
    var totalDemand: Double
    var naturalInflow: Double
    var fertilizerInflow: Double
    var totalInflow: Double
    var boundaryNumber: Double
    var delta: Double
    var soilCorrectionPercent: Double
    var doseBeforeCorrection: Double
    var doseFinal: Double
}

struct PoznanSampleCalc: Codable, Identifiable {
    var id: String { sampleId }
    var sampleId: String
    var P2O5: PoznanNutrientCalcData
    var K2O: PoznanNutrientCalcData
    var MgO: PoznanNutrientCalcData
    var limingDose: Double?
}

struct PoznanLimingRequirement: Codable {
    var need: String
    var displayName: String
    var doseCaOTonPerHa: Double
}
