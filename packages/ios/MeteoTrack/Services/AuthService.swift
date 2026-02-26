import Foundation
import FirebaseAuth
import FirebaseFunctions
import Combine

enum AuthState {
    case loading
    case unauthenticated
    case needsOnboarding
    case authenticated
}

@MainActor
final class AuthService: ObservableObject {
    static let shared = AuthService()

    @Published var authState: AuthState = .loading
    @Published var currentUser: MTUser?
    @Published var firebaseUser: FirebaseAuth.User?
    @Published var error: String?

    private var authListener: AuthStateDidChangeListenerHandle?
    private let functions = Functions.functions(region: "europe-west1")

    private init() {
        listenToAuthChanges()
    }

    // MARK: - Auth State Listener

    private func listenToAuthChanges() {
        authListener = Auth.auth().addStateDidChangeListener { [weak self] _, user in
            Task { @MainActor in
                guard let self else { return }
                self.firebaseUser = user
                if let user {
                    await self.fetchProfile(uid: user.uid)
                } else {
                    self.currentUser = nil
                    self.authState = .unauthenticated
                }
            }
        }
    }

    // MARK: - Send Auth Code (Magic Link)

    func sendAuthCode(email: String) async throws {
        let callable = functions.httpsCallable("sendAuthCode")
        _ = try await callable.call(["email": email])
    }

    // MARK: - Verify Auth Code

    func verifyAuthCode(email: String, code: String) async throws {
        let callable = functions.httpsCallable("verifyAuthCode")
        let result = try await callable.call(["email": email, "code": code])

        guard let data = result.data as? [String: Any],
              let customToken = data["customToken"] as? String else {
            throw AuthError.invalidResponse
        }

        let authResult = try await Auth.auth().signIn(withCustomToken: customToken)
        self.firebaseUser = authResult.user
        await fetchProfile(uid: authResult.user.uid)
    }

    // MARK: - Fetch Profile

    func fetchProfile(uid: String? = nil) async {
        do {
            let callable = functions.httpsCallable("getProfile")
            var params: [String: Any] = [:]
            if let uid { params["uid"] = uid }
            let result = try await callable.call(params)

            if let data = result.data as? [String: Any] {
                let jsonData = try JSONSerialization.data(withJSONObject: data)
                let decoder = JSONDecoder()
                decoder.dateDecodingStrategy = .iso8601
                let user = try decoder.decode(MTUser.self, from: jsonData)
                self.currentUser = user

                if user.farmMemberships.isEmpty {
                    self.authState = .needsOnboarding
                } else {
                    self.authState = .authenticated
                }
            } else {
                self.authState = .needsOnboarding
            }
        } catch {
            self.authState = .needsOnboarding
        }
    }

    // MARK: - Update Profile

    func updateProfile(displayName: String?, photoUrl: String?) async throws {
        let callable = functions.httpsCallable("updateUserProfile")
        var params: [String: Any] = [:]
        if let displayName { params["displayName"] = displayName }
        if let photoUrl { params["photoUrl"] = photoUrl }
        _ = try await callable.call(params)
        await fetchProfile()
    }

    // MARK: - Phone Verification

    func sendPhoneVerification(phone: String) async throws {
        let callable = functions.httpsCallable("sendPhoneVerification")
        _ = try await callable.call(["phone": phone])
    }

    func confirmPhoneVerification(code: String) async throws {
        let callable = functions.httpsCallable("confirmPhoneVerification")
        _ = try await callable.call(["code": code])
        await fetchProfile()
    }

    // MARK: - Logout

    func logout() async throws {
        let callable = functions.httpsCallable("authLogout")
        _ = try? await callable.call()
        try Auth.auth().signOut()
        self.currentUser = nil
        self.authState = .unauthenticated
    }

    // MARK: - Complete Onboarding

    func completeOnboarding() {
        authState = .authenticated
    }
}

enum AuthError: LocalizedError {
    case invalidResponse
    case notAuthenticated

    var errorDescription: String? {
        switch self {
        case .invalidResponse: return "Nieprawidłowa odpowiedź serwera"
        case .notAuthenticated: return "Nie jesteś zalogowany"
        }
    }
}
