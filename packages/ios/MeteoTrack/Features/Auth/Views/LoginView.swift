import SwiftUI

struct LoginView: View {
    @EnvironmentObject private var authService: AuthService
    @State private var email = ""
    @State private var showVerification = false
    @State private var isLoading = false
    @State private var error: String?

    var body: some View {
        ZStack {
            // Background gradient
            LinearGradient(
                colors: [MTColors.field700, MTColors.field500, MTColors.soil600],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(spacing: MTSpacing.xxl) {
                    Spacer()
                        .frame(height: 60)

                    // Logo
                    VStack(spacing: MTSpacing.md) {
                        Image(systemName: "leaf.fill")
                            .font(.system(size: 56))
                            .foregroundStyle(.white)
                            .shadow(color: .black.opacity(0.2), radius: 8)

                        Text("MeteoTrack")
                            .font(.system(size: 40, weight: .bold, design: .serif))
                            .foregroundStyle(.white)

                        Text("Soil Intelligence Platform")
                            .font(MTTypography.bodyMedium)
                            .foregroundStyle(.white.opacity(0.8))
                    }

                    Spacer()
                        .frame(height: 20)

                    // Login card
                    VStack(spacing: MTSpacing.lg) {
                        VStack(alignment: .leading, spacing: MTSpacing.xxs) {
                            Text("Zaloguj się")
                                .font(MTTypography.displaySmall)
                                .foregroundStyle(MTColors.textPrimary)
                            Text("Podaj swój email aby kontynuować")
                                .font(MTTypography.bodyMedium)
                                .foregroundStyle(MTColors.textSecondary)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)

                        MTTextField(
                            label: "Email",
                            placeholder: "twoj@email.pl",
                            icon: "envelope",
                            text: $email,
                            keyboardType: .emailAddress
                        )

                        if let error {
                            HStack(spacing: MTSpacing.xs) {
                                Image(systemName: "exclamationmark.triangle.fill")
                                Text(error)
                            }
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(MTColors.error)
                            .padding(MTSpacing.sm)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .background(MTColors.error.opacity(0.1))
                            .clipShape(RoundedRectangle(cornerRadius: MTRadius.sm))
                        }

                        MTButton("Wyślij kod", icon: "paperplane.fill", size: .large, isLoading: isLoading) {
                            sendCode()
                        }

                        // Divider
                        HStack {
                            Rectangle()
                                .fill(MTColors.soil200)
                                .frame(height: 1)
                            Text("lub")
                                .font(MTTypography.caption)
                                .foregroundStyle(MTColors.textTertiary)
                            Rectangle()
                                .fill(MTColors.soil200)
                                .frame(height: 1)
                        }

                        // SSO Button
                        MTButton("Zaloguj przez SSO", icon: "building.2", style: .outline, size: .large) {
                            // SSO flow - would open WorkOS
                        }
                    }
                    .padding(MTSpacing.lg)
                    .background(.white)
                    .clipShape(RoundedRectangle(cornerRadius: MTRadius.xl))
                    .shadow(color: .black.opacity(0.1), radius: 20, y: 10)
                    .padding(.horizontal, MTSpacing.lg)

                    // Footer
                    VStack(spacing: MTSpacing.xs) {
                        Text("\"400 zł od hektara więcej\"")
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(.white.opacity(0.7))
                            .italic()
                    }

                    Spacer()
                }
            }
        }
        .sheet(isPresented: $showVerification) {
            VerifyCodeView(email: email)
        }
    }

    private func sendCode() {
        guard !email.isEmpty, email.contains("@") else {
            error = "Podaj prawidłowy adres email"
            return
        }

        isLoading = true
        error = nil

        Task {
            do {
                try await authService.sendAuthCode(email: email)
                isLoading = false
                showVerification = true
            } catch {
                self.error = "Nie udało się wysłać kodu. Spróbuj ponownie."
                isLoading = false
            }
        }
    }
}

// MARK: - Verify Code View

struct VerifyCodeView: View {
    @EnvironmentObject private var authService: AuthService
    @Environment(\.dismiss) private var dismiss
    let email: String

    @State private var code = ""
    @State private var isLoading = false
    @State private var error: String?
    @FocusState private var isCodeFocused: Bool

    var body: some View {
        NavigationStack {
            VStack(spacing: MTSpacing.xl) {
                Spacer()

                VStack(spacing: MTSpacing.md) {
                    Image(systemName: "envelope.open.fill")
                        .font(.system(size: 48))
                        .foregroundStyle(MTColors.field500)

                    Text("Sprawdź swoją skrzynkę")
                        .font(MTTypography.displaySmall)

                    Text("Wysłaliśmy 6-cyfrowy kod na\n\(email)")
                        .font(MTTypography.bodyMedium)
                        .foregroundStyle(MTColors.textSecondary)
                        .multilineTextAlignment(.center)
                }

                // Code input
                VStack(spacing: MTSpacing.md) {
                    TextField("000000", text: $code)
                        .keyboardType(.numberPad)
                        .font(.system(size: 32, weight: .bold, design: .monospaced))
                        .multilineTextAlignment(.center)
                        .frame(height: 60)
                        .background(MTColors.soil50)
                        .clipShape(RoundedRectangle(cornerRadius: MTRadius.lg))
                        .focused($isCodeFocused)
                        .onChange(of: code) { _, newValue in
                            code = String(newValue.prefix(6).filter(\.isNumber))
                            if code.count == 6 {
                                verifyCode()
                            }
                        }

                    if let error {
                        Text(error)
                            .font(MTTypography.bodySmall)
                            .foregroundStyle(MTColors.error)
                    }
                }
                .padding(.horizontal, MTSpacing.xl)

                MTButton("Zweryfikuj", size: .large, isLoading: isLoading) {
                    verifyCode()
                }
                .padding(.horizontal, MTSpacing.lg)
                .disabled(code.count != 6)

                Button("Wyślij kod ponownie") {
                    Task {
                        try? await authService.sendAuthCode(email: email)
                    }
                }
                .font(MTTypography.bodyMedium)
                .foregroundStyle(MTColors.field500)

                Spacer()
            }
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
            }
            .onAppear { isCodeFocused = true }
        }
    }

    private func verifyCode() {
        isLoading = true
        error = nil
        Task {
            do {
                try await authService.verifyAuthCode(email: email, code: code)
                dismiss()
            } catch {
                self.error = "Nieprawidłowy kod. Spróbuj ponownie."
                self.isLoading = false
            }
        }
    }
}
