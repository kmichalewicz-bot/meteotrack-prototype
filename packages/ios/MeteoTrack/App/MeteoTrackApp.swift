import SwiftUI
import FirebaseCore
import FirebaseAuth

@main
struct MeteoTrackApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var delegate
    @StateObject private var authService = AuthService.shared
    @StateObject private var appRouter = AppRouter()

    var body: some Scene {
        WindowGroup {
            Group {
                switch authService.authState {
                case .loading:
                    SplashView()
                case .unauthenticated:
                    LoginView()
                case .needsOnboarding:
                    OnboardingFlowView()
                case .authenticated:
                    MainTabView()
                }
            }
            .environmentObject(authService)
            .environmentObject(appRouter)
            .tint(MTColors.field500)
            .preferredColorScheme(appRouter.colorScheme)
        }
    }
}

// MARK: - App Delegate

class AppDelegate: NSObject, UIApplicationDelegate {
    func application(
        _ application: UIApplication,
        didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
    ) -> Bool {
        FirebaseApp.configure()
        return true
    }
}

// MARK: - Splash Screen

struct SplashView: View {
    @State private var scale = 0.8
    @State private var opacity = 0.0

    var body: some View {
        ZStack {
            MTColors.field600
                .ignoresSafeArea()

            VStack(spacing: MTSpacing.md) {
                Image(systemName: "leaf.fill")
                    .font(.system(size: 64))
                    .foregroundStyle(.white)
                    .scaleEffect(scale)

                Text("MeteoTrack")
                    .font(.system(size: 36, weight: .bold, design: .serif))
                    .foregroundStyle(.white)

                Text("Soil Intelligence Platform")
                    .font(MTTypography.bodyMedium)
                    .foregroundStyle(.white.opacity(0.8))
            }
            .opacity(opacity)
        }
        .onAppear {
            withAnimation(.easeOut(duration: 0.6)) {
                scale = 1.0
                opacity = 1.0
            }
        }
    }
}
