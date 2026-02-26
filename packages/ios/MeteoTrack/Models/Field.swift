import Foundation
import CoreLocation

struct Field: Codable, Identifiable {
    let id: String
    var farmId: String
    var accountId: String
    var name: String
    var displayColor: String?
    var status: FieldStatus
    var boundary: GeoPolygon?
    var boundarySource: BoundarySource?
    var areaHectares: Double
    var centroid: GeoPoint?
    var cadastralParcelIds: [String]
    var soilCategory: SoilCategory?
    var currentCropName: String?
    var currentCropVariety: String?
    var previousCropName: String?
    var createdAt: Date?
    var updatedAt: Date?

    enum FieldStatus: String, Codable {
        case active, fallow, archived, pending_review

        var displayName: String {
            switch self {
            case .active: return "Aktywne"
            case .fallow: return "Ugór"
            case .archived: return "Zarchiwizowane"
            case .pending_review: return "Do przeglądu"
            }
        }

        var badgeVariant: MTBadge.Variant {
            switch self {
            case .active: return .success
            case .fallow: return .warning
            case .archived: return .neutral
            case .pending_review: return .info
            }
        }
    }

    enum BoundarySource: String, Codable {
        case drawn, imported_gml, imported_lpis, uploaded_boundary, system_generated

        var displayName: String {
            switch self {
            case .drawn: return "Rysowane"
            case .imported_gml: return "Import GML"
            case .imported_lpis: return "LPIS"
            case .uploaded_boundary: return "Upload"
            case .system_generated: return "Automatyczne"
            }
        }
    }

    enum SoilCategory: String, Codable, CaseIterable {
        case glina_lekka, glina_srednia, glina_ciezka
        case piasek_gliniasty, piasek_luzny
        case czarnoziem, torf, less, redzina

        var displayName: String {
            switch self {
            case .glina_lekka: return "Glina lekka"
            case .glina_srednia: return "Glina średnia"
            case .glina_ciezka: return "Glina ciężka"
            case .piasek_gliniasty: return "Piasek gliniasty"
            case .piasek_luzny: return "Piasek luźny"
            case .czarnoziem: return "Czarnoziem"
            case .torf: return "Torf"
            case .less: return "Less"
            case .redzina: return "Rędzina"
            }
        }
    }

    var color: String {
        displayColor ?? "#3B9B3B"
    }
}

struct GeoPolygon: Codable {
    let type: String
    let coordinates: [[[Double]]]

    init(coordinates: [[[Double]]]) {
        self.type = "Polygon"
        self.coordinates = coordinates
    }

    var clLocationCoordinates: [CLLocationCoordinate2D] {
        guard let ring = coordinates.first else { return [] }
        return ring.map { CLLocationCoordinate2D(latitude: $0[1], longitude: $0[0]) }
    }
}

struct GeoPoint: Codable {
    let latitude: Double
    let longitude: Double

    var clLocation: CLLocationCoordinate2D {
        CLLocationCoordinate2D(latitude: latitude, longitude: longitude)
    }
}
