import XCTest
@testable import MeteoTrack

final class MeteoTrackTests: XCTestCase {

    // MARK: - Model Tests

    func testFarmCreation() {
        let farm = Farm(
            id: "farm-1",
            accountId: "acc-1",
            name: "Test Farm",
            producerCode: "123456789",
            totalAreaHectares: 100.5,
            fieldCount: 5,
            status: .active,
            billingProfile: nil,
            createdAt: Date(),
            updatedAt: Date()
        )

        XCTAssertEqual(farm.name, "Test Farm")
        XCTAssertEqual(farm.totalAreaHectares, 100.5)
        XCTAssertEqual(farm.fieldCount, 5)
        XCTAssertEqual(farm.status, .active)
    }

    func testFieldStatusDisplayNames() {
        XCTAssertEqual(Field.FieldStatus.active.displayName, "Aktywne")
        XCTAssertEqual(Field.FieldStatus.fallow.displayName, "Ugór")
        XCTAssertEqual(Field.FieldStatus.archived.displayName, "Zarchiwizowane")
        XCTAssertEqual(Field.FieldStatus.pending_review.displayName, "Do przeglądu")
    }

    func testFieldSoilCategoryDisplayNames() {
        XCTAssertEqual(Field.SoilCategory.czarnoziem.displayName, "Czarnoziem")
        XCTAssertEqual(Field.SoilCategory.glina_lekka.displayName, "Glina lekka")
        XCTAssertEqual(Field.SoilCategory.piasek_luzny.displayName, "Piasek luźny")
        XCTAssertEqual(Field.SoilCategory.torf.displayName, "Torf")
    }

    func testFreemiumUsageCalculation() {
        let usage = FreemiumUsage(
            totalHectares: 30,
            totalFields: 3,
            maxHectares: 50,
            maxFields: 5
        )

        XCTAssertEqual(usage.hectaresUsedPercent, 60.0)
        XCTAssertEqual(usage.fieldsUsedPercent, 60.0)
        XCTAssertFalse(usage.isAtLimit)
    }

    func testFreemiumUsageAtLimit() {
        let usage = FreemiumUsage(
            totalHectares: 50,
            totalFields: 5,
            maxHectares: 50,
            maxFields: 5
        )

        XCTAssertEqual(usage.hectaresUsedPercent, 100.0)
        XCTAssertTrue(usage.isAtLimit)
    }

    // MARK: - Inventory Tests

    func testInventoryCategoryIcons() {
        XCTAssertEqual(InventoryItem.InventoryCategory.seeds.icon, "leaf.fill")
        XCTAssertEqual(InventoryItem.InventoryCategory.fertilizers.icon, "drop.triangle.fill")
        XCTAssertEqual(InventoryItem.InventoryCategory.fuel.icon, "fuelpump.fill")
    }

    func testInventoryLowStockDetection() {
        let item = InventoryItem(
            id: "item-1", farmId: "farm-1",
            productName: "Saletra amonowa",
            category: .fertilizers,
            quantity: 50, unit: "kg",
            lowStockThreshold: 100,
            costPerUnit: 1.5,
            totalValue: 75,
            batchNumber: nil, expiryDate: nil,
            storageLocationId: nil, supplier: nil,
            status: nil, createdAt: nil, updatedAt: nil
        )

        XCTAssertTrue(item.isLowStock)
    }

    func testInventoryNormalStock() {
        let item = InventoryItem(
            id: "item-2", farmId: "farm-1",
            productName: "Superfosfat",
            category: .fertilizers,
            quantity: 500, unit: "kg",
            lowStockThreshold: 100,
            costPerUnit: 1.9,
            totalValue: 950,
            batchNumber: nil, expiryDate: nil,
            storageLocationId: nil, supplier: nil,
            status: nil, createdAt: nil, updatedAt: nil
        )

        XCTAssertFalse(item.isLowStock)
    }

    // MARK: - Fuel Tank Tests

    func testFuelTankFillPercentage() {
        let tank = FuelTank(
            id: "tank-1", farmId: "farm-1",
            name: "Zbiornik ON", fuelType: .diesel,
            capacityLiters: 5000, currentLevel: 1500,
            lowThreshold: 1000, costPerLiter: 5.5,
            status: nil, createdAt: nil, updatedAt: nil
        )

        XCTAssertEqual(tank.fillPercentage, 30.0)
        XCTAssertFalse(tank.isLow)
    }

    func testFuelTankLowLevel() {
        let tank = FuelTank(
            id: "tank-2", farmId: "farm-1",
            name: "Zbiornik benzyna", fuelType: .petrol,
            capacityLiters: 2000, currentLevel: 300,
            lowThreshold: 500, costPerLiter: 6.0,
            status: nil, createdAt: nil, updatedAt: nil
        )

        XCTAssertEqual(tank.fillPercentage, 15.0)
        XCTAssertTrue(tank.isLow)
    }

    // MARK: - GeoPolygon Tests

    func testGeoPolygonCoordinateConversion() {
        let polygon = GeoPolygon(coordinates: [
            [[16.9, 52.4], [17.0, 52.4], [17.0, 52.5], [16.9, 52.5], [16.9, 52.4]]
        ])

        let coords = polygon.clLocationCoordinates
        XCTAssertEqual(coords.count, 5)
        XCTAssertEqual(coords[0].latitude, 52.4, accuracy: 0.001)
        XCTAssertEqual(coords[0].longitude, 16.9, accuracy: 0.001)
    }

    func testGeoPointConversion() {
        let point = GeoPoint(latitude: 52.4, longitude: 16.9)
        let clLocation = point.clLocation

        XCTAssertEqual(clLocation.latitude, 52.4, accuracy: 0.001)
        XCTAssertEqual(clLocation.longitude, 16.9, accuracy: 0.001)
    }

    // MARK: - Crop Rotation Tests

    func testSeasonPlanStatuses() {
        XCTAssertEqual(SeasonPlan.PlanStatus.draft.displayName, "Szkic")
        XCTAssertEqual(SeasonPlan.PlanStatus.review.displayName, "Do przeglądu")
        XCTAssertEqual(SeasonPlan.PlanStatus.approved.displayName, "Zatwierdzone")
        XCTAssertEqual(SeasonPlan.PlanStatus.active.displayName, "Aktywne")
        XCTAssertEqual(SeasonPlan.PlanStatus.completed.displayName, "Zakończone")
    }

    func testCropGroups() {
        XCTAssertEqual(CropType.CropGroup.cereals.displayName, "Zboża")
        XCTAssertEqual(CropType.CropGroup.oilseeds.displayName, "Oleiste")
        XCTAssertEqual(CropType.CropGroup.root_crops.displayName, "Okopowe")
        XCTAssertEqual(CropType.CropGroup.legumes.displayName, "Strączkowe")
    }

    // MARK: - Invoice Tests

    func testInvoiceStatusBadge() {
        XCTAssertEqual(Invoice.InvoiceStatus.pending.displayName, "Oczekująca")
        XCTAssertEqual(Invoice.InvoiceStatus.approved.displayName, "Zatwierdzona")
        XCTAssertEqual(Invoice.InvoiceStatus.rejected.displayName, "Odrzucona")
    }

    // MARK: - Weather Tests

    func testWeatherConditionIcons() {
        XCTAssertEqual(WeatherCondition.sunny.icon, "sun.max.fill")
        XCTAssertEqual(WeatherCondition.rain.icon, "cloud.rain.fill")
        XCTAssertEqual(WeatherCondition.snow.icon, "snowflake")
        XCTAssertEqual(WeatherCondition.thunderstorm.icon, "cloud.bolt.rain.fill")
    }

    func testWeatherConditionDisplayNames() {
        XCTAssertEqual(WeatherCondition.sunny.displayName, "Słonecznie")
        XCTAssertEqual(WeatherCondition.partly_cloudy.displayName, "Częściowe zachmurzenie")
        XCTAssertEqual(WeatherCondition.rain_heavy.displayName, "Ulewny deszcz")
    }

    // MARK: - User Type Tests

    func testUserTypeDisplayNames() {
        XCTAssertEqual(MTUser.UserType.farmer.displayName, "Rolnik")
        XCTAssertEqual(MTUser.UserType.advisor.displayName, "Doradca")
        XCTAssertEqual(MTUser.UserType.company.displayName, "Firma")
        XCTAssertEqual(MTUser.UserType.partner.displayName, "Partner")
    }

    func testFarmMembershipRoles() {
        XCTAssertEqual(FarmMembership.FarmRole.owner.displayName, "Właściciel")
        XCTAssertEqual(FarmMembership.FarmRole.manager.displayName, "Zarządca")
        XCTAssertEqual(FarmMembership.FarmRole.worker.displayName, "Pracownik")
        XCTAssertEqual(FarmMembership.FarmRole.viewer.displayName, "Obserwator")
    }

    // MARK: - String Validation Tests

    func testEmailValidation() {
        XCTAssertTrue("test@example.com".isValidEmail)
        XCTAssertTrue("user.name@domain.pl".isValidEmail)
        XCTAssertFalse("not-an-email".isValidEmail)
        XCTAssertFalse("@domain.com".isValidEmail)
        XCTAssertFalse("".isValidEmail)
    }

    func testNIPValidation() {
        // Valid NIP
        XCTAssertTrue("5261040828".isValidNIP)
        // Invalid NIP
        XCTAssertFalse("1234567890".isValidNIP)
        XCTAssertFalse("12345".isValidNIP)
        XCTAssertFalse("".isValidNIP)
    }

    // MARK: - Double Formatting Tests

    func testHectaresFormatting() {
        XCTAssertEqual((100.5).formattedHectares, "100.5 ha")
        XCTAssertEqual((0.0).formattedHectares, "0.0 ha")
    }

    func testDecimalFormatting() {
        XCTAssertEqual((42.567).formattedDecimal, "42.6")
        XCTAssertEqual((0.0).formattedDecimal, "0.0")
    }
}
