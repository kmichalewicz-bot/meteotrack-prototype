import Foundation

@MainActor
final class FarmService: ObservableObject {
    static let shared = FarmService()

    @Published var farms: [Farm] = []
    @Published var currentFarm: Farm?
    @Published var fields: [Field] = []
    @Published var isLoading = false
    @Published var error: String?

    private let api = CloudFunctionService.shared

    private init() {}

    // MARK: - Farms

    func loadFarms() async {
        isLoading = true
        error = nil
        do {
            let result: [String: Any]? = try await api.callRaw("listFarms") as? [String: Any]
            if let farmsArray = result?["farms"] as? [[String: Any]] {
                let data = try JSONSerialization.data(withJSONObject: farmsArray)
                let decoder = JSONDecoder()
                decoder.dateDecodingStrategy = .iso8601
                farms = try decoder.decode([Farm].self, from: data)
                if currentFarm == nil, let first = farms.first {
                    currentFarm = first
                }
            }
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func createFarm(name: String, producerCode: String? = nil) async throws {
        var params: [String: Any] = ["name": name]
        if let producerCode { params["producerCode"] = producerCode }
        try await api.callVoid("createFarm", data: params)
        await loadFarms()
    }

    func updateFarm(farmId: String, name: String?, producerCode: String?) async throws {
        var params: [String: Any] = ["farmId": farmId]
        if let name { params["name"] = name }
        if let producerCode { params["producerCode"] = producerCode }
        try await api.callVoid("updateFarm", data: params)
        await loadFarms()
    }

    // MARK: - Fields

    func loadFields(farmId: String) async {
        isLoading = true
        error = nil
        do {
            let result = try await api.callRaw("listFields", data: ["farmId": farmId])
            if let fieldsArray = (result as? [String: Any])?["fields"] as? [[String: Any]] {
                let data = try JSONSerialization.data(withJSONObject: fieldsArray)
                let decoder = JSONDecoder()
                decoder.dateDecodingStrategy = .iso8601
                fields = try decoder.decode([Field].self, from: data)
            }
        } catch {
            self.error = error.localizedDescription
        }
        isLoading = false
    }

    func createField(farmId: String, name: String, soilCategory: String? = nil) async throws {
        var params: [String: Any] = ["farmId": farmId, "name": name]
        if let soilCategory { params["soilCategory"] = soilCategory }
        try await api.callVoid("createField", data: params)
        await loadFields(farmId: farmId)
    }

    func deleteField(fieldId: String) async throws {
        try await api.callVoid("deleteField", data: ["fieldId": fieldId])
        if let farmId = currentFarm?.id {
            await loadFields(farmId: farmId)
        }
    }

    func getFieldDetail(fieldId: String) async throws -> [String: Any] {
        guard let result = try await api.callRaw("getFieldDetail", data: ["fieldId": fieldId]) as? [String: Any] else {
            throw APIError.emptyResponse
        }
        return result
    }

    func getFreemiumUsage() async throws -> FreemiumUsage {
        return try await api.call("getFreemiumUsage")
    }

    // MARK: - Crop Rotation

    func recordCropRotation(fieldId: String, seasonYear: String, cropName: String, cropVariety: String? = nil) async throws {
        var params: [String: Any] = [
            "fieldId": fieldId,
            "seasonYear": seasonYear,
            "seasonType": "main",
            "cropName": cropName
        ]
        if let cropVariety { params["cropVariety"] = cropVariety }
        try await api.callVoid("recordCropRotation", data: params)
    }

    func listCropTypes() async throws -> [CropType] {
        guard let result = try await api.callRaw("listCropTypes") as? [String: Any],
              let types = result["cropTypes"] as? [[String: Any]] else {
            return []
        }
        let data = try JSONSerialization.data(withJSONObject: types)
        return try JSONDecoder().decode([CropType].self, from: data)
    }

    // MARK: - Season Plans

    func getSeasonPlan(farmId: String, season: String) async throws -> SeasonPlan {
        return try await api.call("getSeasonPlan", data: ["farmId": farmId, "season": season])
    }

    func submitSeasonPlanForReview(farmId: String, season: String) async throws {
        try await api.callVoid("submitSeasonPlanForReview", data: ["farmId": farmId, "season": season])
    }
}
