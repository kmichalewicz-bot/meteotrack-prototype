import SwiftUI

// MARK: - MeteoTrack Design System
// Matching the web app's soil-inspired color palette

enum MTColors {
    // Primary - Soil Browns
    static let soil50  = Color(hex: "FDF8F1")
    static let soil100 = Color(hex: "F5E6D0")
    static let soil200 = Color(hex: "E8CBA0")
    static let soil300 = Color(hex: "D4A56E")
    static let soil400 = Color(hex: "C4874A")
    static let soil500 = Color(hex: "A0673B")
    static let soil600 = Color(hex: "7D4F2E")
    static let soil700 = Color(hex: "5E3A22")
    static let soil800 = Color(hex: "3B2515")
    static let soil900 = Color(hex: "1E1209")

    // Secondary - Field Greens
    static let field50  = Color(hex: "F0F9F0")
    static let field100 = Color(hex: "D4EED4")
    static let field200 = Color(hex: "A8DCA8")
    static let field300 = Color(hex: "6DC46D")
    static let field400 = Color(hex: "3B9B3B")
    static let field500 = Color(hex: "3B6933")
    static let field600 = Color(hex: "2D5127")
    static let field700 = Color(hex: "1F3A1B")
    static let field800 = Color(hex: "132410")
    static let field900 = Color(hex: "0A1308")

    // Accent - Harvest Golds
    static let harvest50  = Color(hex: "FFFBEB")
    static let harvest100 = Color(hex: "FEF3C7")
    static let harvest200 = Color(hex: "FDE68A")
    static let harvest300 = Color(hex: "FCD34D")
    static let harvest400 = Color(hex: "FBBF24")
    static let harvest500 = Color(hex: "F59E0B")
    static let harvest600 = Color(hex: "D97706")
    static let harvest700 = Color(hex: "B45309")
    static let harvest800 = Color(hex: "92400E")
    static let harvest900 = Color(hex: "78350F")

    // Semantic
    static let success = Color(hex: "22C55E")
    static let warning = Color(hex: "F59E0B")
    static let error   = Color(hex: "EF4444")
    static let info    = Color(hex: "3B82F6")

    // Background
    static let background = Color(hex: "FAFAF7")
    static let backgroundDark = Color(hex: "1A1A17")
    static let surface = Color.white
    static let surfaceDark = Color(hex: "2A2A24")

    // Text
    static let textPrimary = Color(hex: "1E1209")
    static let textSecondary = Color(hex: "6B6560")
    static let textTertiary = Color(hex: "9E9891")
}

enum MTTypography {
    static let displayLarge = Font.system(size: 34, weight: .bold, design: .serif)
    static let displayMedium = Font.system(size: 28, weight: .bold, design: .serif)
    static let displaySmall = Font.system(size: 22, weight: .bold, design: .serif)
    static let headlineLarge = Font.system(size: 20, weight: .semibold)
    static let headlineMedium = Font.system(size: 17, weight: .semibold)
    static let headlineSmall = Font.system(size: 15, weight: .semibold)
    static let bodyLarge = Font.system(size: 17, weight: .regular)
    static let bodyMedium = Font.system(size: 15, weight: .regular)
    static let bodySmall = Font.system(size: 13, weight: .regular)
    static let caption = Font.system(size: 12, weight: .regular)
    static let overline = Font.system(size: 11, weight: .medium).uppercaseSmallCaps()
}

enum MTSpacing {
    static let xxxs: CGFloat = 2
    static let xxs: CGFloat = 4
    static let xs: CGFloat = 8
    static let sm: CGFloat = 12
    static let md: CGFloat = 16
    static let lg: CGFloat = 24
    static let xl: CGFloat = 32
    static let xxl: CGFloat = 48
    static let xxxl: CGFloat = 64
}

enum MTRadius {
    static let sm: CGFloat = 8
    static let md: CGFloat = 12
    static let lg: CGFloat = 16
    static let xl: CGFloat = 24
    static let full: CGFloat = 999
}

// MARK: - Color hex initializer

extension Color {
    init(hex: String) {
        let hex = hex.trimmingCharacters(in: CharacterSet.alphanumerics.inverted)
        var int: UInt64 = 0
        Scanner(string: hex).scanHexInt64(&int)
        let a, r, g, b: UInt64
        switch hex.count {
        case 6:
            (a, r, g, b) = (255, int >> 16, int >> 8 & 0xFF, int & 0xFF)
        case 8:
            (a, r, g, b) = (int >> 24, int >> 16 & 0xFF, int >> 8 & 0xFF, int & 0xFF)
        default:
            (a, r, g, b) = (255, 0, 0, 0)
        }
        self.init(
            .sRGB,
            red: Double(r) / 255,
            green: Double(g) / 255,
            blue: Double(b) / 255,
            opacity: Double(a) / 255
        )
    }
}

// MARK: - Adaptive Colors

extension Color {
    static var mtBackground: Color {
        Color(UIColor { traitCollection in
            traitCollection.userInterfaceStyle == .dark
                ? UIColor(MTColors.backgroundDark)
                : UIColor(MTColors.background)
        })
    }

    static var mtSurface: Color {
        Color(UIColor { traitCollection in
            traitCollection.userInterfaceStyle == .dark
                ? UIColor(MTColors.surfaceDark)
                : UIColor(MTColors.surface)
        })
    }

    static var mtTextPrimary: Color {
        Color(UIColor { traitCollection in
            traitCollection.userInterfaceStyle == .dark
                ? UIColor(MTColors.soil100)
                : UIColor(MTColors.textPrimary)
        })
    }

    static var mtTextSecondary: Color {
        Color(UIColor { traitCollection in
            traitCollection.userInterfaceStyle == .dark
                ? UIColor(MTColors.soil300)
                : UIColor(MTColors.textSecondary)
        })
    }
}
