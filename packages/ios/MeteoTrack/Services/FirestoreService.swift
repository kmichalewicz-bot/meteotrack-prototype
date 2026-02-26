import Foundation
import FirebaseFunctions

/// Generic service for calling Firebase Cloud Functions
@MainActor
final class CloudFunctionService: ObservableObject {
    static let shared = CloudFunctionService()

    private let functions = Functions.functions(region: "europe-west1")

    private init() {}

    // MARK: - Generic Call

    func call<T: Decodable>(_ name: String, data: [String: Any]? = nil) async throws -> T {
        let callable = functions.httpsCallable(name)
        let result: HTTPSCallableResult
        if let data {
            result = try await callable.call(data)
        } else {
            result = try await callable.call()
        }

        guard let responseData = result.data else {
            throw APIError.emptyResponse
        }

        let jsonData = try JSONSerialization.data(withJSONObject: responseData)
        let decoder = JSONDecoder()
        decoder.dateDecodingStrategy = .custom { decoder in
            let container = try decoder.singleValueContainer()
            if let isoString = try? container.decode(String.self) {
                let formatter = ISO8601DateFormatter()
                formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
                if let date = formatter.date(from: isoString) { return date }
                formatter.formatOptions = [.withInternetDateTime]
                if let date = formatter.date(from: isoString) { return date }
            }
            if let timestamp = try? container.decode([String: Any].self),
               let seconds = timestamp["_seconds"] as? TimeInterval {
                return Date(timeIntervalSince1970: seconds)
            }
            if let seconds = try? container.decode(Double.self) {
                return Date(timeIntervalSince1970: seconds)
            }
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "Invalid date format")
        }
        return try decoder.decode(T.self, from: jsonData)
    }

    func callVoid(_ name: String, data: [String: Any]? = nil) async throws {
        let callable = functions.httpsCallable(name)
        if let data {
            _ = try await callable.call(data)
        } else {
            _ = try await callable.call()
        }
    }

    func callRaw(_ name: String, data: [String: Any]? = nil) async throws -> Any? {
        let callable = functions.httpsCallable(name)
        let result: HTTPSCallableResult
        if let data {
            result = try await callable.call(data)
        } else {
            result = try await callable.call()
        }
        return result.data
    }
}

// MARK: - Decodable for Any

extension KeyedDecodingContainer {
    func decode(_ type: [String: Any].Type, forKey key: K) throws -> [String: Any] {
        let container = try self.nestedContainer(keyedBy: JSONCodingKeys.self, forKey: key)
        return try container.decode(type)
    }

    func decode(_ type: [String: Any].Type) throws -> [String: Any] {
        var dictionary = [String: Any]()
        for key in allKeys {
            if let value = try? decode(Bool.self, forKey: key) {
                dictionary[key.stringValue] = value
            } else if let value = try? decode(String.self, forKey: key) {
                dictionary[key.stringValue] = value
            } else if let value = try? decode(Int.self, forKey: key) {
                dictionary[key.stringValue] = value
            } else if let value = try? decode(Double.self, forKey: key) {
                dictionary[key.stringValue] = value
            }
        }
        return dictionary
    }
}

struct JSONCodingKeys: CodingKey {
    var stringValue: String
    init(stringValue: String) { self.stringValue = stringValue }
    var intValue: Int?
    init?(intValue: Int) { self.intValue = intValue; self.stringValue = "\(intValue)" }
}

enum APIError: LocalizedError {
    case emptyResponse
    case decodingError
    case networkError(String)
    case serverError(String)

    var errorDescription: String? {
        switch self {
        case .emptyResponse: return "Pusta odpowiedź serwera"
        case .decodingError: return "Błąd parsowania danych"
        case .networkError(let msg): return "Błąd sieci: \(msg)"
        case .serverError(let msg): return "Błąd serwera: \(msg)"
        }
    }
}
