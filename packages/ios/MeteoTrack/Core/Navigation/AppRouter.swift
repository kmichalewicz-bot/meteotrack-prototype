import SwiftUI

@MainActor
final class AppRouter: ObservableObject {
    @Published var selectedTab: Tab = .dashboard
    @Published var colorScheme: ColorScheme? = nil

    enum Tab: String, CaseIterable {
        case dashboard = "Panel"
        case fields = "Pola"
        case sowing = "Siew"
        case inventory = "Magazyn"
        case more = "Więcej"

        var icon: String {
            switch self {
            case .dashboard: return "square.grid.2x2"
            case .fields: return "map"
            case .sowing: return "leaf"
            case .inventory: return "shippingbox"
            case .more: return "ellipsis.circle"
            }
        }

        var selectedIcon: String {
            switch self {
            case .dashboard: return "square.grid.2x2.fill"
            case .fields: return "map.fill"
            case .sowing: return "leaf.fill"
            case .inventory: return "shippingbox.fill"
            case .more: return "ellipsis.circle.fill"
            }
        }
    }
}

// MARK: - Main Tab View

struct MainTabView: View {
    @EnvironmentObject private var router: AppRouter
    @StateObject private var farmService = FarmService.shared
    @StateObject private var inventoryService = InventoryService.shared

    var body: some View {
        TabView(selection: $router.selectedTab) {
            NavigationStack {
                DashboardView()
            }
            .tabItem {
                Label(AppRouter.Tab.dashboard.rawValue,
                      systemImage: router.selectedTab == .dashboard
                      ? AppRouter.Tab.dashboard.selectedIcon
                      : AppRouter.Tab.dashboard.icon)
            }
            .tag(AppRouter.Tab.dashboard)

            NavigationStack {
                FieldsListView()
            }
            .tabItem {
                Label(AppRouter.Tab.fields.rawValue,
                      systemImage: router.selectedTab == .fields
                      ? AppRouter.Tab.fields.selectedIcon
                      : AppRouter.Tab.fields.icon)
            }
            .tag(AppRouter.Tab.fields)

            NavigationStack {
                SowingPlanView()
            }
            .tabItem {
                Label(AppRouter.Tab.sowing.rawValue,
                      systemImage: router.selectedTab == .sowing
                      ? AppRouter.Tab.sowing.selectedIcon
                      : AppRouter.Tab.sowing.icon)
            }
            .tag(AppRouter.Tab.sowing)

            NavigationStack {
                InventoryDashboardView()
            }
            .tabItem {
                Label(AppRouter.Tab.inventory.rawValue,
                      systemImage: router.selectedTab == .inventory
                      ? AppRouter.Tab.inventory.selectedIcon
                      : AppRouter.Tab.inventory.icon)
            }
            .tag(AppRouter.Tab.inventory)

            NavigationStack {
                MoreMenuView()
            }
            .tabItem {
                Label(AppRouter.Tab.more.rawValue,
                      systemImage: router.selectedTab == .more
                      ? AppRouter.Tab.more.selectedIcon
                      : AppRouter.Tab.more.icon)
            }
            .tag(AppRouter.Tab.more)
        }
        .environmentObject(farmService)
        .environmentObject(inventoryService)
        .task {
            await farmService.loadFarms()
        }
    }
}

// MARK: - More Menu

struct MoreMenuView: View {
    var body: some View {
        List {
            NavigationLink(destination: WeatherView()) {
                Label("Pogoda", systemImage: "cloud.sun.fill")
            }
            NavigationLink(destination: PlansListView()) {
                Label("Plany nawożenia", systemImage: "doc.text.fill")
            }
            NavigationLink(destination: ApprovalsView()) {
                Label("Zatwierdzenia", systemImage: "checkmark.seal.fill")
            }
            NavigationLink(destination: InvoiceScannerView()) {
                Label("Skanuj fakturę", systemImage: "doc.text.viewfinder")
            }
            NavigationLink(destination: SettingsView()) {
                Label("Ustawienia", systemImage: "gearshape.fill")
            }
        }
        .navigationTitle("Więcej")
    }
}
