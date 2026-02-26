#!/bin/bash
set -e

echo "🌱 MeteoTrack iOS — Setup"
echo "========================="

# Check for Xcode
if ! command -v xcodebuild &> /dev/null; then
    echo "❌ Xcode is not installed. Please install Xcode from the App Store."
    exit 1
fi

echo "✅ Xcode $(xcodebuild -version | head -1 | awk '{print $2}')"

# Check/install XcodeGen
if ! command -v xcodegen &> /dev/null; then
    echo "📦 Installing XcodeGen..."
    if command -v brew &> /dev/null; then
        brew install xcodegen
    else
        echo "❌ Homebrew not found. Install XcodeGen manually:"
        echo "   brew install xcodegen"
        exit 1
    fi
fi

echo "✅ XcodeGen $(xcodegen version)"

# Check for GoogleService-Info.plist
if [ ! -f "MeteoTrack/Resources/GoogleService-Info.plist" ]; then
    echo ""
    echo "⚠️  GoogleService-Info.plist not found!"
    echo "   Download it from Firebase Console → Project Settings → iOS app"
    echo "   Place it in: MeteoTrack/Resources/GoogleService-Info.plist"
    echo ""
fi

# Check for Mapbox token
if [ -z "$MAPBOX_ACCESS_TOKEN" ]; then
    echo "⚠️  MAPBOX_ACCESS_TOKEN not set."
    echo "   Add to ~/.netrc or set environment variable for Mapbox maps."
    echo ""
fi

# Generate Xcode project
echo "🔧 Generating Xcode project..."
xcodegen generate

echo ""
echo "✅ Project generated successfully!"
echo ""
echo "Next steps:"
echo "  1. Add GoogleService-Info.plist from Firebase Console"
echo "  2. Open MeteoTrack.xcodeproj in Xcode"
echo "  3. Set your Development Team in Signing & Capabilities"
echo "  4. Select your device/simulator and hit ⌘R"
echo ""
echo "For TestFlight:"
echo "  1. Set version in project.yml (MARKETING_VERSION)"
echo "  2. Archive: Product → Archive"
echo "  3. Upload to App Store Connect"
echo ""
echo "🌾 Happy farming!"
