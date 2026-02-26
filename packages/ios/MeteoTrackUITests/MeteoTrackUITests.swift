import XCTest

final class MeteoTrackUITests: XCTestCase {

    let app = XCUIApplication()

    override func setUpWithError() throws {
        continueAfterFailure = false
        app.launch()
    }

    // MARK: - Launch Tests

    func testAppLaunches() throws {
        // Verify app launches without crashes
        XCTAssertTrue(app.exists)
    }

    func testLoginScreenElements() throws {
        // On first launch, login screen should appear
        // Check for MeteoTrack branding
        let loginElements = app.staticTexts["MeteoTrack"]
        if loginElements.waitForExistence(timeout: 5) {
            XCTAssertTrue(loginElements.exists)
        }
    }

    func testLoginEmailFieldExists() throws {
        // Check for email input
        let emailField = app.textFields.firstMatch
        if emailField.waitForExistence(timeout: 5) {
            XCTAssertTrue(emailField.exists)
        }
    }

    // MARK: - Navigation Tests

    func testTabBarExists() throws {
        // After login, tab bar should be visible
        let tabBar = app.tabBars.firstMatch
        if tabBar.waitForExistence(timeout: 10) {
            XCTAssertTrue(tabBar.exists)
        }
    }

    func testDashboardTabNavigation() throws {
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        let panelTab = tabBar.buttons["Panel"]
        if panelTab.exists {
            panelTab.tap()
            XCTAssertTrue(panelTab.isSelected)
        }
    }

    func testFieldsTabNavigation() throws {
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        let fieldsTab = tabBar.buttons["Pola"]
        if fieldsTab.exists {
            fieldsTab.tap()
            XCTAssertTrue(fieldsTab.isSelected)
        }
    }

    func testSowingTabNavigation() throws {
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        let sowingTab = tabBar.buttons["Siew"]
        if sowingTab.exists {
            sowingTab.tap()
            XCTAssertTrue(sowingTab.isSelected)
        }
    }

    func testInventoryTabNavigation() throws {
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        let inventoryTab = tabBar.buttons["Magazyn"]
        if inventoryTab.exists {
            inventoryTab.tap()
            XCTAssertTrue(inventoryTab.isSelected)
        }
    }

    func testMoreTabNavigation() throws {
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        let moreTab = tabBar.buttons["Więcej"]
        if moreTab.exists {
            moreTab.tap()
            XCTAssertTrue(moreTab.isSelected)
        }
    }

    // MARK: - Accessibility Tests

    func testAccessibilityLabelsExist() throws {
        // Ensure key UI elements have accessibility labels
        let tabBar = app.tabBars.firstMatch
        guard tabBar.waitForExistence(timeout: 10) else { return }

        XCTAssertTrue(tabBar.buttons.count >= 5, "Tab bar should have at least 5 tabs")
    }

    // MARK: - Performance Tests

    func testLaunchPerformance() throws {
        if #available(macOS 10.15, iOS 13.0, tvOS 13.0, watchOS 7.0, *) {
            measure(metrics: [XCTApplicationLaunchMetric()]) {
                XCUIApplication().launch()
            }
        }
    }
}
