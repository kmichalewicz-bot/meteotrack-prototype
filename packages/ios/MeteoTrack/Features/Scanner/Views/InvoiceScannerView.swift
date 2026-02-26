import SwiftUI
import VisionKit

struct InvoiceScannerView: View {
    @EnvironmentObject private var farmService: FarmService
    @State private var scannedImage: UIImage?
    @State private var showCamera = false
    @State private var showDocumentScanner = false
    @State private var isProcessing = false
    @State private var ocrResult: OCRResult?
    @State private var error: String?

    struct OCRResult {
        var vendorName: String
        var invoiceNumber: String
        var invoiceDate: String
        var amount: Double
        var items: [(name: String, quantity: String, price: String)]
    }

    var body: some View {
        ScrollView {
            VStack(spacing: MTSpacing.md) {
                // Header
                MTCard {
                    VStack(spacing: MTSpacing.md) {
                        Image(systemName: "doc.text.viewfinder")
                            .font(.system(size: 48))
                            .foregroundStyle(MTColors.field500)

                        Text("Skanowanie faktury")
                            .font(MTTypography.headlineLarge)
                            .foregroundStyle(.mtTextPrimary)

                        Text("Zeskanuj fakturę za nawozy, nasiona lub inne materiały. AI automatycznie rozpozna dane.")
                            .font(MTTypography.bodyMedium)
                            .foregroundStyle(.mtTextSecondary)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity)
                }

                // Scan buttons
                HStack(spacing: MTSpacing.md) {
                    scanButton(icon: "camera.fill", title: "Aparat", color: MTColors.field500) {
                        showDocumentScanner = true
                    }
                    scanButton(icon: "photo.on.rectangle", title: "Galeria", color: MTColors.info) {
                        // Pick from gallery
                    }
                }

                // Scanned image preview
                if let image = scannedImage {
                    MTCard {
                        VStack(spacing: MTSpacing.sm) {
                            Image(uiImage: image)
                                .resizable()
                                .scaledToFit()
                                .frame(maxHeight: 300)
                                .clipShape(RoundedRectangle(cornerRadius: MTRadius.md))

                            if isProcessing {
                                HStack(spacing: MTSpacing.xs) {
                                    ProgressView()
                                    Text("Rozpoznawanie danych...")
                                        .font(MTTypography.bodySmall)
                                        .foregroundStyle(.mtTextSecondary)
                                }
                            }
                        }
                    }
                }

                // OCR Results
                if let result = ocrResult {
                    ocrResultView(result)
                }

                // Error
                if let error {
                    MTCard {
                        HStack(spacing: MTSpacing.sm) {
                            Image(systemName: "exclamationmark.triangle.fill")
                                .foregroundStyle(MTColors.error)
                            Text(error)
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(MTColors.error)
                        }
                    }
                }

                // Instructions
                MTCard {
                    VStack(alignment: .leading, spacing: MTSpacing.sm) {
                        Text("Wskazówki")
                            .font(MTTypography.headlineSmall)

                        instructionRow(number: "1", text: "Umieść fakturę na płaskiej powierzchni")
                        instructionRow(number: "2", text: "Upewnij się, że cały dokument jest widoczny")
                        instructionRow(number: "3", text: "Zadbaj o dobre oświetlenie")
                        instructionRow(number: "4", text: "AI rozpozna: dostawcę, numer, datę, kwotę i pozycje")
                    }
                }
            }
            .padding(MTSpacing.md)
        }
        .background(Color.mtBackground)
        .navigationTitle("Skanuj fakturę")
        .sheet(isPresented: $showDocumentScanner) {
            DocumentScannerView { images in
                if let first = images.first {
                    scannedImage = first
                    processOCR()
                }
            }
        }
    }

    // MARK: - Scan Button

    private func scanButton(icon: String, title: String, color: Color, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            VStack(spacing: MTSpacing.sm) {
                Image(systemName: icon)
                    .font(.system(size: 32))
                    .foregroundStyle(color)
                Text(title)
                    .font(MTTypography.headlineSmall)
                    .foregroundStyle(.mtTextPrimary)
            }
            .frame(maxWidth: .infinity)
            .padding(MTSpacing.lg)
            .background(Color.mtSurface)
            .clipShape(RoundedRectangle(cornerRadius: MTRadius.lg))
            .shadow(color: .black.opacity(0.04), radius: 8, y: 2)
        }
    }

    // MARK: - OCR Result

    private func ocrResultView(_ result: OCRResult) -> some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.sm) {
                HStack {
                    Image(systemName: "checkmark.circle.fill")
                        .foregroundStyle(MTColors.success)
                    Text("Dane rozpoznane")
                        .font(MTTypography.headlineMedium)
                        .foregroundStyle(.mtTextPrimary)
                }

                Divider()

                resultRow(label: "Dostawca", value: result.vendorName)
                resultRow(label: "Nr faktury", value: result.invoiceNumber)
                resultRow(label: "Data", value: result.invoiceDate)
                resultRow(label: "Kwota", value: String(format: "%.2f PLN", result.amount))

                if !result.items.isEmpty {
                    Divider()
                    Text("Pozycje")
                        .font(MTTypography.headlineSmall)

                    ForEach(result.items.indices, id: \.self) { index in
                        let item = result.items[index]
                        HStack {
                            Text(item.name)
                                .font(MTTypography.bodySmall)
                                .foregroundStyle(.mtTextPrimary)
                            Spacer()
                            Text(item.quantity)
                                .font(MTTypography.caption)
                                .foregroundStyle(.mtTextSecondary)
                            Text(item.price)
                                .font(MTTypography.bodySmall)
                                .fontWeight(.medium)
                        }
                    }
                }

                Divider()

                HStack(spacing: MTSpacing.sm) {
                    MTButton("Dodaj fakturę", icon: "plus", size: .medium) {
                        // Create invoice
                    }
                    MTButton("Dodaj do magazynu", icon: "shippingbox", style: .secondary, size: .medium) {
                        // Add to inventory
                    }
                }
            }
        }
    }

    // MARK: - Helpers

    private func resultRow(label: String, value: String) -> some View {
        HStack {
            Text(label)
                .font(MTTypography.bodySmall)
                .foregroundStyle(.mtTextSecondary)
            Spacer()
            Text(value)
                .font(MTTypography.bodyMedium)
                .fontWeight(.medium)
                .foregroundStyle(.mtTextPrimary)
        }
    }

    private func instructionRow(number: String, text: String) -> some View {
        HStack(spacing: MTSpacing.sm) {
            Text(number)
                .font(MTTypography.caption)
                .fontWeight(.bold)
                .foregroundStyle(.white)
                .frame(width: 20, height: 20)
                .background(MTColors.field500)
                .clipShape(Circle())
            Text(text)
                .font(MTTypography.bodySmall)
                .foregroundStyle(.mtTextSecondary)
        }
    }

    private func processOCR() {
        isProcessing = true
        error = nil

        Task {
            do {
                // In production, this would upload the image and call ocrInvoice
                try await Task.sleep(nanoseconds: 2_000_000_000) // Simulate OCR
                ocrResult = OCRResult(
                    vendorName: "Agro-Centrum Sp. z o.o.",
                    invoiceNumber: "FV/2025/02/0042",
                    invoiceDate: "2025-02-08",
                    amount: 4250.00,
                    items: [
                        (name: "Saletra amonowa 34% 500kg", quantity: "2 szt", price: "1 500 PLN"),
                        (name: "Superfosfat potrójny 500kg", quantity: "1 szt", price: "1 900 PLN"),
                        (name: "Sól potasowa 60% 500kg", quantity: "1 szt", price: "850 PLN"),
                    ]
                )
            } catch {
                self.error = "Nie udało się rozpoznać dokumentu"
            }
            isProcessing = false
        }
    }
}

// MARK: - Document Scanner (VisionKit Wrapper)

struct DocumentScannerView: UIViewControllerRepresentable {
    let onScan: ([UIImage]) -> Void

    func makeUIViewController(context: Context) -> VNDocumentCameraViewController {
        let controller = VNDocumentCameraViewController()
        controller.delegate = context.coordinator
        return controller
    }

    func updateUIViewController(_ uiViewController: VNDocumentCameraViewController, context: Context) {}

    func makeCoordinator() -> Coordinator {
        Coordinator(onScan: onScan)
    }

    class Coordinator: NSObject, VNDocumentCameraViewControllerDelegate {
        let onScan: ([UIImage]) -> Void

        init(onScan: @escaping ([UIImage]) -> Void) {
            self.onScan = onScan
        }

        func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFinishWith scan: VNDocumentCameraScan) {
            var images: [UIImage] = []
            for i in 0..<scan.pageCount {
                images.append(scan.imageOfPage(at: i))
            }
            onScan(images)
            controller.dismiss(animated: true)
        }

        func documentCameraViewControllerDidCancel(_ controller: VNDocumentCameraViewController) {
            controller.dismiss(animated: true)
        }

        func documentCameraViewController(_ controller: VNDocumentCameraViewController, didFailWithError error: Error) {
            controller.dismiss(animated: true)
        }
    }
}
