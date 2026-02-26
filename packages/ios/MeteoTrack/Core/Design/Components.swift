import SwiftUI

// MARK: - MTButton

struct MTButton: View {
    enum Style {
        case primary, secondary, outline, ghost, destructive
    }

    enum Size {
        case small, medium, large

        var height: CGFloat {
            switch self {
            case .small: return 36
            case .medium: return 44
            case .large: return 52
            }
        }

        var font: Font {
            switch self {
            case .small: return MTTypography.bodySmall
            case .medium: return MTTypography.headlineSmall
            case .large: return MTTypography.headlineMedium
            }
        }

        var horizontalPadding: CGFloat {
            switch self {
            case .small: return MTSpacing.sm
            case .medium: return MTSpacing.md
            case .large: return MTSpacing.lg
            }
        }
    }

    let title: String
    let icon: String?
    let style: Style
    let size: Size
    let isLoading: Bool
    let action: () -> Void

    init(
        _ title: String,
        icon: String? = nil,
        style: Style = .primary,
        size: Size = .medium,
        isLoading: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.icon = icon
        self.style = style
        self.size = size
        self.isLoading = isLoading
        self.action = action
    }

    var body: some View {
        Button(action: action) {
            HStack(spacing: MTSpacing.xs) {
                if isLoading {
                    ProgressView()
                        .tint(foregroundColor)
                        .scaleEffect(0.8)
                } else if let icon {
                    Image(systemName: icon)
                        .font(size.font)
                }
                Text(title)
                    .font(size.font)
                    .fontWeight(.semibold)
            }
            .padding(.horizontal, size.horizontalPadding)
            .frame(height: size.height)
            .frame(maxWidth: size == .large ? .infinity : nil)
            .foregroundStyle(foregroundColor)
            .background(backgroundColor)
            .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
            .overlay(
                RoundedRectangle(cornerRadius: MTRadius.md)
                    .strokeBorder(borderColor, lineWidth: style == .outline ? 1.5 : 0)
            )
        }
        .disabled(isLoading)
        .opacity(isLoading ? 0.7 : 1)
    }

    private var foregroundColor: Color {
        switch style {
        case .primary: return .white
        case .secondary: return MTColors.field700
        case .outline: return MTColors.field600
        case .ghost: return MTColors.field600
        case .destructive: return .white
        }
    }

    private var backgroundColor: Color {
        switch style {
        case .primary: return MTColors.field500
        case .secondary: return MTColors.field100
        case .outline: return .clear
        case .ghost: return .clear
        case .destructive: return MTColors.error
        }
    }

    private var borderColor: Color {
        switch style {
        case .outline: return MTColors.field300
        default: return .clear
        }
    }
}

// MARK: - MTCard

struct MTCard<Content: View>: View {
    let content: Content

    init(@ViewBuilder content: () -> Content) {
        self.content = content()
    }

    var body: some View {
        content
            .padding(MTSpacing.md)
            .background(Color.mtSurface)
            .clipShape(RoundedRectangle(cornerRadius: MTRadius.lg))
            .shadow(color: .black.opacity(0.04), radius: 8, x: 0, y: 2)
    }
}

// MARK: - MTBadge

struct MTBadge: View {
    enum Variant {
        case success, warning, error, info, neutral

        var backgroundColor: Color {
            switch self {
            case .success: return MTColors.success.opacity(0.15)
            case .warning: return MTColors.harvest100
            case .error: return MTColors.error.opacity(0.15)
            case .info: return MTColors.info.opacity(0.15)
            case .neutral: return MTColors.soil100
            }
        }

        var foregroundColor: Color {
            switch self {
            case .success: return MTColors.success
            case .warning: return MTColors.harvest700
            case .error: return MTColors.error
            case .info: return MTColors.info
            case .neutral: return MTColors.soil600
            }
        }
    }

    let text: String
    let variant: Variant
    let icon: String?

    init(_ text: String, variant: Variant = .neutral, icon: String? = nil) {
        self.text = text
        self.variant = variant
        self.icon = icon
    }

    var body: some View {
        HStack(spacing: 4) {
            if let icon {
                Image(systemName: icon)
                    .font(.system(size: 10, weight: .semibold))
            }
            Text(text)
                .font(MTTypography.caption)
                .fontWeight(.medium)
        }
        .padding(.horizontal, MTSpacing.xs)
        .padding(.vertical, MTSpacing.xxxs)
        .foregroundStyle(variant.foregroundColor)
        .background(variant.backgroundColor)
        .clipShape(Capsule())
    }
}

// MARK: - MTGauge

struct MTGauge: View {
    let value: Double
    let maxValue: Double
    let label: String
    let unit: String
    let color: Color

    init(value: Double, maxValue: Double = 100, label: String, unit: String = "", color: Color = MTColors.field400) {
        self.value = value
        self.maxValue = maxValue
        self.label = label
        self.unit = unit
        self.color = color
    }

    private var progress: Double {
        min(value / maxValue, 1.0)
    }

    var body: some View {
        VStack(spacing: MTSpacing.xs) {
            ZStack {
                Circle()
                    .stroke(color.opacity(0.15), lineWidth: 8)
                Circle()
                    .trim(from: 0, to: progress)
                    .stroke(color, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                    .rotationEffect(.degrees(-90))
                    .animation(.easeInOut(duration: 0.8), value: progress)
                VStack(spacing: 0) {
                    Text(String(format: "%.1f", value))
                        .font(MTTypography.headlineMedium)
                        .foregroundStyle(.mtTextPrimary)
                    if !unit.isEmpty {
                        Text(unit)
                            .font(MTTypography.caption)
                            .foregroundStyle(.mtTextSecondary)
                    }
                }
            }
            .frame(width: 72, height: 72)

            Text(label)
                .font(MTTypography.caption)
                .foregroundStyle(.mtTextSecondary)
        }
    }
}

// MARK: - MTStatCard

struct MTStatCard: View {
    let title: String
    let value: String
    let unit: String
    let icon: String
    let color: Color
    let trend: Double?

    init(title: String, value: String, unit: String = "", icon: String, color: Color = MTColors.field500, trend: Double? = nil) {
        self.title = title
        self.value = value
        self.unit = unit
        self.icon = icon
        self.color = color
        self.trend = trend
    }

    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.xs) {
                HStack {
                    Image(systemName: icon)
                        .font(.system(size: 16))
                        .foregroundStyle(color)
                        .frame(width: 32, height: 32)
                        .background(color.opacity(0.12))
                        .clipShape(RoundedRectangle(cornerRadius: MTRadius.sm))
                    Spacer()
                    if let trend {
                        HStack(spacing: 2) {
                            Image(systemName: trend >= 0 ? "arrow.up.right" : "arrow.down.right")
                                .font(.system(size: 10, weight: .bold))
                            Text("\(abs(trend), specifier: "%.1f")%")
                                .font(MTTypography.caption)
                                .fontWeight(.semibold)
                        }
                        .foregroundStyle(trend >= 0 ? MTColors.success : MTColors.error)
                    }
                }

                VStack(alignment: .leading, spacing: 2) {
                    HStack(alignment: .lastTextBaseline, spacing: 4) {
                        Text(value)
                            .font(MTTypography.displaySmall)
                            .foregroundStyle(.mtTextPrimary)
                        if !unit.isEmpty {
                            Text(unit)
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextSecondary)
                        }
                    }
                    Text(title)
                        .font(MTTypography.caption)
                        .foregroundStyle(.mtTextSecondary)
                }
            }
        }
    }
}

// MARK: - MTEmptyState

struct MTEmptyState: View {
    let icon: String
    let title: String
    let message: String
    let actionTitle: String?
    let action: (() -> Void)?

    init(icon: String, title: String, message: String, actionTitle: String? = nil, action: (() -> Void)? = nil) {
        self.icon = icon
        self.title = title
        self.message = message
        self.actionTitle = actionTitle
        self.action = action
    }

    var body: some View {
        VStack(spacing: MTSpacing.md) {
            Image(systemName: icon)
                .font(.system(size: 48))
                .foregroundStyle(MTColors.soil300)
            Text(title)
                .font(MTTypography.headlineMedium)
                .foregroundStyle(.mtTextPrimary)
            Text(message)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextSecondary)
                .multilineTextAlignment(.center)
            if let actionTitle, let action {
                MTButton(actionTitle, icon: "plus", action: action)
                    .padding(.top, MTSpacing.xs)
            }
        }
        .padding(MTSpacing.xxl)
    }
}

// MARK: - MTTextField

struct MTTextField: View {
    let label: String
    let placeholder: String
    let icon: String?
    @Binding var text: String
    var keyboardType: UIKeyboardType = .default

    var body: some View {
        VStack(alignment: .leading, spacing: MTSpacing.xxs) {
            Text(label)
                .font(MTTypography.bodySmall)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextSecondary)

            HStack(spacing: MTSpacing.xs) {
                if let icon {
                    Image(systemName: icon)
                        .foregroundStyle(MTColors.soil400)
                        .frame(width: 20)
                }
                TextField(placeholder, text: $text)
                    .keyboardType(keyboardType)
                    .font(MTTypography.bodyLarge)
            }
            .padding(.horizontal, MTSpacing.sm)
            .padding(.vertical, MTSpacing.sm)
            .background(Color.mtSurface)
            .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))
            .overlay(
                RoundedRectangle(cornerRadius: MTRadius.md)
                    .strokeBorder(MTColors.soil200, lineWidth: 1)
            )
        }
    }
}

// MARK: - MTSectionHeader

struct MTSectionHeader: View {
    let title: String
    let action: String?
    let onAction: (() -> Void)?

    init(_ title: String, action: String? = nil, onAction: (() -> Void)? = nil) {
        self.title = title
        self.action = action
        self.onAction = onAction
    }

    var body: some View {
        HStack {
            Text(title)
                .font(MTTypography.headlineMedium)
                .foregroundStyle(.mtTextPrimary)
            Spacer()
            if let action, let onAction {
                Button(action: onAction) {
                    Text(action)
                        .font(MTTypography.bodySmall)
                        .fontWeight(.medium)
                        .foregroundStyle(MTColors.field500)
                }
            }
        }
    }
}

// MARK: - MTLoadingView

struct MTLoadingView: View {
    let message: String

    init(_ message: String = "Wczytywanie...") {
        self.message = message
    }

    var body: some View {
        VStack(spacing: MTSpacing.md) {
            ProgressView()
                .scaleEffect(1.2)
                .tint(MTColors.field500)
            Text(message)
                .font(MTTypography.bodyMedium)
                .foregroundStyle(.mtTextSecondary)
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color.mtBackground)
    }
}
