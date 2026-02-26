import SwiftUI

struct SettingsView: View {
    @EnvironmentObject private var authService: AuthService
    @EnvironmentObject private var farmService: FarmService
    @State private var selectedTab: SettingsTab = .profile
    @State private var showLogoutAlert = false

    enum SettingsTab: String, CaseIterable {
        case profile = "Profil"
        case farms = "Gospodarstwa"
        case plan = "Plan"

        var icon: String {
            switch self {
            case .profile: return "person"
            case .farms: return "building.2"
            case .plan: return "creditcard"
            }
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            // Tab picker
            Picker("", selection: $selectedTab) {
                ForEach(SettingsTab.allCases, id: \.self) { tab in
                    Label(tab.rawValue, systemImage: tab.icon).tag(tab)
                }
            }
            .pickerStyle(.segmented)
            .padding(MTSpacing.md)

            ScrollView {
                Group {
                    switch selectedTab {
                    case .profile:
                        profileTab
                    case .farms:
                        farmsTab
                    case .plan:
                        planTab
                    }
                }
                .padding(.horizontal, MTSpacing.md)
            }
        }
        .background(Color.mtBackground)
        .navigationTitle("Ustawienia")
        .alert("Wyloguj się?", isPresented: $showLogoutAlert) {
            Button("Anuluj", role: .cancel) {}
            Button("Wyloguj", role: .destructive) {
                Task { try? await authService.logout() }
            }
        }
    }

    // MARK: - Profile Tab

    private var profileTab: some View {
        VStack(spacing: MTSpacing.md) {
            // Avatar
            MTCard {
                VStack(spacing: MTSpacing.md) {
                    Image(systemName: "person.circle.fill")
                        .font(.system(size: 64))
                        .foregroundStyle(MTColors.field500)

                    VStack(spacing: 4) {
                        Text(authService.currentUser?.displayName ?? "Użytkownik")
                            .font(MTTypography.headlineLarge)
                            .foregroundStyle(.mtTextPrimary)
                        Text(authService.currentUser?.email ?? "")
                            .font(MTTypography.bodyMedium)
                            .foregroundStyle(.mtTextSecondary)
                        if let userType = authService.currentUser?.userType {
                            MTBadge(userType.displayName, variant: .info, icon: userType.icon)
                        }
                    }
                }
                .frame(maxWidth: .infinity)
            }

            // Details
            MTCard {
                VStack(spacing: MTSpacing.sm) {
                    settingsRow(icon: "envelope", title: "Email", value: authService.currentUser?.email ?? "—")
                    Divider()
                    settingsRow(icon: "phone", title: "Telefon", value: authService.currentUser?.phone ?? "Nie ustawiono")
                    Divider()
                    settingsRow(icon: "shield.checkered", title: "Weryfikacja", value: authService.currentUser?.verificationLevel.rawValue.capitalized ?? "Basic")
                    Divider()
                    settingsRow(icon: "lock.shield", title: "MFA", value: authService.currentUser?.mfaEnabled == true ? "Włączone" : "Wyłączone")
                }
            }

            // Actions
            MTCard {
                VStack(spacing: MTSpacing.sm) {
                    Button {
                        // Edit profile
                    } label: {
                        settingsActionRow(icon: "pencil", title: "Edytuj profil", color: MTColors.field500)
                    }
                    Divider()
                    Button {
                        // Change email
                    } label: {
                        settingsActionRow(icon: "envelope.badge", title: "Zmień email", color: MTColors.info)
                    }
                    Divider()
                    Button {
                        // Change phone
                    } label: {
                        settingsActionRow(icon: "phone.badge.plus", title: "Zmień telefon", color: MTColors.info)
                    }
                }
            }

            // App settings
            MTCard {
                VStack(spacing: MTSpacing.sm) {
                    HStack {
                        Image(systemName: "moon.fill")
                            .foregroundStyle(MTColors.soil500)
                            .frame(width: 24)
                        Text("Tryb ciemny")
                            .font(MTTypography.bodyMedium)
                        Spacer()
                        Text("Systemowy")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Divider()
                    HStack {
                        Image(systemName: "globe")
                            .foregroundStyle(MTColors.soil500)
                            .frame(width: 24)
                        Text("Język")
                            .font(MTTypography.bodyMedium)
                        Spacer()
                        Text("Polski")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Divider()
                    HStack {
                        Image(systemName: "bell.fill")
                            .foregroundStyle(MTColors.soil500)
                            .frame(width: 24)
                        Text("Powiadomienia")
                            .font(MTTypography.bodyMedium)
                        Spacer()
                        Text("Włączone")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                }
            }

            // Logout
            MTButton("Wyloguj się", icon: "rectangle.portrait.and.arrow.right", style: .destructive, size: .large) {
                showLogoutAlert = true
            }

            // Version
            Text("MeteoTrack v2.0.0 (1)")
                .font(MTTypography.caption)
                .foregroundStyle(.mtTextTertiary)
                .padding(.bottom, MTSpacing.md)
        }
    }

    // MARK: - Farms Tab

    private var farmsTab: some View {
        VStack(spacing: MTSpacing.md) {
            ForEach(farmService.farms) { farm in
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.sm) {
                        HStack {
                            Image(systemName: "building.2.fill")
                                .foregroundStyle(MTColors.field500)
                            Text(farm.name)
                                .font(MTTypography.headlineMedium)
                                .foregroundStyle(.mtTextPrimary)
                            Spacer()
                            MTBadge(farm.status.rawValue.capitalized, variant: farm.status == .active ? .success : .neutral)
                        }

                        HStack(spacing: MTSpacing.lg) {
                            VStack(alignment: .leading, spacing: 2) {
                                Text("\(farm.fieldCount)")
                                    .font(MTTypography.headlineSmall)
                                Text("Pola")
                                    .font(MTTypography.caption)
                                    .foregroundStyle(.mtTextSecondary)
                            }
                            VStack(alignment: .leading, spacing: 2) {
                                Text(String(format: "%.1f ha", farm.totalAreaHectares))
                                    .font(MTTypography.headlineSmall)
                                Text("Powierzchnia")
                                    .font(MTTypography.caption)
                                    .foregroundStyle(.mtTextSecondary)
                            }
                            if let code = farm.producerCode {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(code)
                                        .font(MTTypography.headlineSmall)
                                    Text("Kod producenta")
                                        .font(MTTypography.caption)
                                        .foregroundStyle(.mtTextSecondary)
                                }
                            }
                        }
                    }
                }
            }

            MTButton("Dodaj gospodarstwo", icon: "plus", style: .outline, size: .large) {
                // Add farm
            }
        }
    }

    // MARK: - Plan Tab

    private var planTab: some View {
        VStack(spacing: MTSpacing.md) {
            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.md) {
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text("Plan Darmowy")
                                .font(MTTypography.displaySmall)
                                .foregroundStyle(.mtTextPrimary)
                            Text("Aktywny")
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(MTColors.success)
                        }
                        Spacer()
                        Image(systemName: "leaf.fill")
                            .font(.system(size: 32))
                            .foregroundStyle(MTColors.field400)
                    }

                    Divider()

                    VStack(spacing: MTSpacing.sm) {
                        usageRow(title: "Pola", used: farmService.farms.reduce(0) { $0 + $1.fieldCount }, max: 5)
                        usageRow(title: "Powierzchnia", used: Int(farmService.farms.reduce(0) { $0 + $1.totalAreaHectares }), max: 50, unit: "ha")
                    }
                }
            }

            MTCard {
                VStack(alignment: .leading, spacing: MTSpacing.sm) {
                    Text("Funkcje planu")
                        .font(MTTypography.headlineMedium)

                    planFeature(icon: "map", title: "Zarządzanie polami", included: true)
                    planFeature(icon: "leaf", title: "Plan siewu", included: true)
                    planFeature(icon: "shippingbox", title: "Magazyn", included: true)
                    planFeature(icon: "chart.bar", title: "Raporty zaawansowane", included: false)
                    planFeature(icon: "person.badge.shield.checkmark", title: "Doradztwo AI", included: false)
                    planFeature(icon: "cart", title: "Marketplace nawozów", included: false)
                }
            }

            MTButton("Ulepsz plan", icon: "arrow.up.circle", size: .large) {
                // Upgrade
            }
        }
    }

    // MARK: - Helpers

    private func settingsRow(icon: String, title: String, value: String) -> some View {
        HStack {
            Image(systemName: icon)
                .foregroundStyle(MTColors.soil400)
                .frame(width: 24)
            Text(title)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextSecondary)
            Spacer()
            Text(value)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextPrimary)
        }
    }

    private func settingsActionRow(icon: String, title: String, color: Color) -> some View {
        HStack {
            Image(systemName: icon)
                .foregroundStyle(color)
                .frame(width: 24)
            Text(title)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextPrimary)
            Spacer()
            Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(.mtTextTertiary)
        }
    }

    private func usageRow(title: String, used: Int, max: Int, unit: String = "") -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(title)
                    .font(MTTypography.bodySmall)
                    .foregroundStyle(.mtTextSecondary)
                Spacer()
                Text("\(used)\(unit.isEmpty ? "" : " \(unit)") / \(max)\(unit.isEmpty ? "" : " \(unit)")")
                    .font(MTTypography.bodySmall)
                    .fontWeight(.medium)
                    .foregroundStyle(.mtTextPrimary)
            }
            ProgressView(value: Double(used) / Double(max))
                .tint(Double(used) / Double(max) > 0.8 ? MTColors.warning : MTColors.field500)
        }
    }

    private func planFeature(icon: String, title: String, included: Bool) -> some View {
        HStack(spacing: MTSpacing.sm) {
            Image(systemName: icon)
                .foregroundStyle(included ? MTColors.field500 : MTColors.textTertiary)
                .frame(width: 24)
            Text(title)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(included ? .mtTextPrimary : .mtTextTertiary)
            Spacer()
            Image(systemName: included ? "checkmark.circle.fill" : "lock.fill")
                .foregroundStyle(included ? MTColors.success : MTColors.textTertiary)
        }
    }
}
