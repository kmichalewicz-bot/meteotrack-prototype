import Foundation

@MainActor
final class FertilizationPlanService: ObservableObject {
    static let shared = FertilizationPlanService()

    @Published var plans: [FertilizationPlanPoznan] = []
    @Published var isLoading = false
    @Published var errorMessage: String?

    private let api = CloudFunctionService.shared

    private init() {}

    // MARK: - List Plans

    func loadPlans(farmId: String? = nil, fieldId: String? = nil) async {
        isLoading = true
        errorMessage = nil
        do {
            var data: [String: Any] = [:]
            if let farmId { data["farmId"] = farmId }
            if let fieldId { data["fieldId"] = fieldId }

            struct ListResponse: Decodable {
                let plans: [FertilizationPlanPoznan]
            }
            let response: ListResponse = try await api.call("listFertilizationPlans", data: data)
            plans = response.plans
        } catch {
            errorMessage = error.localizedDescription
        }
        isLoading = false
    }

    // MARK: - Get Plan

    func getPlan(planId: String) async -> FertilizationPlanPoznan? {
        do {
            struct GetResponse: Decodable {
                let plan: FertilizationPlanPoznan
            }
            let response: GetResponse = try await api.call("getFertilizationPlan", data: ["planId": planId])
            return response.plan
        } catch {
            errorMessage = error.localizedDescription
            return nil
        }
    }

    // MARK: - Create Plan

    func createPlan(
        fieldId: String,
        season: String,
        crop: String,
        plannedYield: Double,
        labMethod: String,
        soilCategory: String
    ) async -> String? {
        do {
            struct CreateResponse: Decodable {
                let planId: String
            }
            let response: CreateResponse = try await api.call("createFertilizationPlan", data: [
                "fieldId": fieldId,
                "season": season,
                "crop": crop,
                "plannedYield": plannedYield,
                "labMethod": labMethod,
                "soilCategory": soilCategory,
            ])
            return response.planId
        } catch {
            errorMessage = error.localizedDescription
            return nil
        }
    }

    // MARK: - Add Samples

    func addSamples(
        planId: String,
        samples: [[String: Any]]
    ) async -> Bool {
        do {
            try await api.callVoid("addSamplesToPlan", data: [
                "planId": planId,
                "samples": samples,
            ])
            return true
        } catch {
            errorMessage = error.localizedDescription
            return false
        }
    }

    // MARK: - Calculate

    func calculatePlan(planId: String) async -> FertilizationPlanPoznan? {
        do {
            struct CalcResponse: Decodable {
                let plan: FertilizationPlanPoznan
            }
            let response: CalcResponse = try await api.call("calculateFertilizationPlan", data: [
                "planId": planId,
            ])
            return response.plan
        } catch {
            errorMessage = error.localizedDescription
            return nil
        }
    }

    // MARK: - Available Crops

    func getAvailableCrops() async -> [(id: String, name: String)] {
        do {
            struct CropItem: Decodable { let id: String; let name: String }
            struct CropsResponse: Decodable { let crops: [CropItem] }
            let response: CropsResponse = try await api.call("getAvailableCrops")
            return response.crops.map { ($0.id, $0.name) }
        } catch {
            return []
        }
    }
}
