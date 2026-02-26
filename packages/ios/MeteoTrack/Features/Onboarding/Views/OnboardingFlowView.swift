import SwiftUI

struct OnboardingFlowView: View {
    @EnvironmentObject private var authService: AuthService
    @State private var currentStep = 0
    @State private var farmName = ""
    @State private var producerCode = ""
    @State private var selectedRole: MTUser.UserType = .farmer
    @State private var isLoading = false

    private let steps = ["Powitanie", "Kim jesteś", "Twoje gospodarstwo", "Gotowe"]

    var body: some View {
        VStack(spacing: 0) {
            // Progress bar
            HStack(spacing: MTSpacing.xxs) {
                ForEach(0..<steps.count, id: \.self) { index in
                    Capsule()
                        .fill(index <= currentStep ? MTColors.field500 : MTColors.soil200)
                        .frame(height: 4)
                }
            }
            .padding(.horizontal, MTSpacing.lg)
            .padding(.top, MTSpacing.md)

            // Step content
            TabView(selection: $currentStep) {
                welcomeStep.tag(0)
                roleStep.tag(1)
                farmStep.tag(2)
                readyStep.tag(3)
            }
            .tabViewStyle(.page(indexDisplayMode: .never))
            .animation(.easeInOut, value: currentStep)
        }
        .background(Color.mtBackground)
    }

    // MARK: - Step 1: Welcome

    private var welcomeStep: some View {
        VStack(spacing: MTSpacing.xl) {
            Spacer()

            VStack(spacing: MTSpacing.lg) {
                Image(systemName: "leaf.fill")
                    .font(.system(size: 72))
                    .foregroundStyle(MTColors.field500)

                Text("Witaj w MeteoTrack")
                    .font(MTTypography.displayLarge)
                    .foregroundStyle(.mtTextPrimary)

                Text("Platforma inteligencji glebowej.\nPomożemy Ci zarabiać 400 zł/ha więcej.")
                    .font(MTTypography.bodyLarge)
                    .foregroundStyle(.mtTextSecondary)
                    .multilineTextAlignment(.center)
            }

            Spacer()

            featureRow(icon: "chart.line.uptrend.xyaxis", title: "Analiza gleby", desc: "Precyzyjne dane o Twojej glebie")
            featureRow(icon: "map.fill", title: "Zarządzanie polami", desc: "Wszystkie pola w jednym miejscu")
            featureRow(icon: "leaf.arrow.circlepath", title: "Plan siewu", desc: "Optymalizacja zmianowania")

            Spacer()

            MTButton("Rozpocznij", icon: "arrow.right", size: .large) {
                withAnimation { currentStep = 1 }
            }
            .padding(.horizontal, MTSpacing.lg)
            .padding(.bottom, MTSpacing.xl)
        }
    }

    // MARK: - Step 2: Role Selection

    private var roleStep: some View {
        VStack(spacing: MTSpacing.xl) {
            VStack(spacing: MTSpacing.sm) {
                Text("Kim jesteś?")
                    .font(MTTypography.displayMedium)
                    .foregroundStyle(.mtTextPrimary)
                Text("Wybierz swoją rolę w platformie")
                    .font(MTTypography.bodyMedium)
                    .foregroundStyle(.mtTextSecondary)
            }
            .padding(.top, MTSpacing.xxl)

            VStack(spacing: MTSpacing.sm) {
                ForEach([MTUser.UserType.farmer, .advisor, .company, .partner], id: \.rawValue) { role in
                    Button {
                        selectedRole = role
                    } label: {
                        HStack(spacing: MTSpacing.md) {
                            Image(systemName: role.icon)
                                .font(.system(size: 24))
                                .frame(width: 48, height: 48)
                                .background(selectedRole == role ? MTColors.field100 : MTColors.soil50)
                                .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
                                .foregroundStyle(selectedRole == role ? MTColors.field600 : MTColors.soil400)

                            VStack(alignment: .leading, spacing: 2) {
                                Text(role.displayName)
                                    .font(MTTypography.headlineSmall)
                                    .foregroundStyle(.mtTextPrimary)
                                Text(roleDescription(role))
                                    .font(MTTypography.bodySmall)
                                    .foregroundStyle(.mtTextSecondary)
                            }

                            Spacer()

                            if selectedRole == role {
                                Image(systemName: "checkmark.circle.fill")
                                    .foregroundStyle(MTColors.field500)
                            }
                        }
                        .padding(MTSpacing.md)
                        .background(Color.mtSurface)
                        .clipShape(RoundedRectangle(cornerRadius: MTRadius.lg))
                        .overlay(
                            RoundedRectangle(cornerRadius: MTRadius.lg)
                                .strokeBorder(selectedRole == role ? MTColors.field400 : Color.clear, lineWidth: 2)
                        )
                    }
                }
            }
            .padding(.horizontal, MTSpacing.lg)

            Spacer()

            HStack(spacing: MTSpacing.md) {
                MTButton("Wstecz", style: .ghost) {
                    withAnimation { currentStep = 0 }
                }
                MTButton("Dalej", icon: "arrow.right", size: .large) {
                    withAnimation { currentStep = 2 }
                }
            }
            .padding(.horizontal, MTSpacing.lg)
            .padding(.bottom, MTSpacing.xl)
        }
    }

    // MARK: - Step 3: Farm Creation

    private var farmStep: some View {
        VStack(spacing: MTSpacing.xl) {
            VStack(spacing: MTSpacing.sm) {
                Text("Twoje gospodarstwo")
                    .font(MTTypography.displayMedium)
                    .foregroundStyle(.mtTextPrimary)
                Text("Podaj podstawowe dane")
                    .font(MTTypography.bodyMedium)
                    .foregroundStyle(.mtTextSecondary)
            }
            .padding(.top, MTSpacing.xxl)

            VStack(spacing: MTSpacing.md) {
                MTTextField(label: "Nazwa gospodarstwa", placeholder: "np. Gospodarstwo Kowalski", icon: "house", text: $farmName)
                MTTextField(label: "Kod producenta (opcjonalne)", placeholder: "np. 123456789", icon: "number", text: $producerCode)
            }
            .padding(.horizontal, MTSpacing.lg)

            // Info card
            MTCard {
                HStack(spacing: MTSpacing.sm) {
                    Image(systemName: "info.circle.fill")
                        .foregroundStyle(MTColors.info)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("Plan darmowy")
                            .font(MTTypography.headlineSmall)
                        Text("Do 5 pól i 50 ha za darmo")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.mtTextSecondary)
                    }
                    Spacer()
                }
            }
            .padding(.horizontal, MTSpacing.lg)

            Spacer()

            HStack(spacing: MTSpacing.md) {
                MTButton("Wstecz", style: .ghost) {
                    withAnimation { currentStep = 1 }
                }
                MTButton("Utwórz", icon: "plus", size: .large, isLoading: isLoading) {
                    createFarm()
                }
            }
            .padding(.horizontal, MTSpacing.lg)
            .padding(.bottom, MTSpacing.xl)
        }
    }

    // MARK: - Step 4: Ready

    private var readyStep: some View {
        VStack(spacing: MTSpacing.xl) {
            Spacer()

            VStack(spacing: MTSpacing.lg) {
                Image(systemName: "checkmark.circle.fill")
                    .font(.system(size: 72))
                    .foregroundStyle(MTColors.success)

                Text("Gotowe!")
                    .font(MTTypography.displayLarge)
                    .foregroundStyle(.mtTextPrimary)

                Text("Twoje gospodarstwo zostało utworzone.\nMożesz teraz zacząć dodawać pola.")
                    .font(MTTypography.bodyLarge)
                    .foregroundStyle(.mtTextSecondary)
                    .multilineTextAlignment(.center)
            }

            Spacer()

            MTButton("Przejdź do aplikacji", icon: "arrow.right", size: .large) {
                authService.completeOnboarding()
            }
            .padding(.horizontal, MTSpacing.lg)
            .padding(.bottom, MTSpacing.xl)
        }
    }

    // MARK: - Helpers

    private func featureRow(icon: String, title: String, desc: String) -> some View {
        HStack(spacing: MTSpacing.md) {
            Image(systemName: icon)
                .font(.system(size: 20))
                .foregroundStyle(MTColors.field500)
                .frame(width: 44, height: 44)
                .background(MTColors.field100)
                .clipShape(Circle())
            VStack(alignment: .leading, spacing: 2) {
                Text(title)
                    .font(MTTypography.headlineSmall)
                    .foregroundStyle(.mtTextPrimary)
                Text(desc)
                    .font(MTTypography.bodySmall)
                    .foregroundStyle(.mtTextSecondary)
            }
            Spacer()
        }
        .padding(.horizontal, MTSpacing.lg)
    }

    private func roleDescription(_ role: MTUser.UserType) -> String {
        switch role {
        case .farmer: return "Zarządzam własnym gospodarstwem"
        case .advisor: return "Doradzam rolnikom"
        case .company: return "Reprezentuję firmę rolniczą"
        case .partner: return "Jestem partnerem platformy"
        default: return ""
        }
    }

    private func createFarm() {
        guard !farmName.isEmpty else { return }
        isLoading = true
        Task {
            do {
                try await FarmService.shared.createFarm(
                    name: farmName,
                    producerCode: producerCode.isEmpty ? nil : producerCode
                )
                await authService.fetchProfile()
                withAnimation { currentStep = 3 }
            } catch {
                // Show error
            }
            isLoading = false
        }
    }
}
