import SwiftUI
import MapKit

struct FieldsListView: View {
    @EnvironmentObject private var farmService: FarmService
    @State private var viewMode: ViewMode = .list
    @State private var searchText = ""
    @State private var showAddField = false
    @State private var selectedField: Field?

    enum ViewMode: String, CaseIterable {
        case list, grid, map

        var icon: String {
            switch self {
            case .list: return "list.bullet"
            case .grid: return "square.grid.2x2"
            case .map: return "map"
            }
        }
    }

    private var filteredFields: [Field] {
        if searchText.isEmpty { return farmService.fields }
        return farmService.fields.filter {
            $0.name.localizedCaseInsensitiveContains(searchText) ||
            ($0.currentCropName ?? "").localizedCaseInsensitiveContains(searchText)
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            // View mode picker
            Picker("Widok", selection: $viewMode) {
                ForEach(ViewMode.allCases, id: \.self) { mode in
                    Image(systemName: mode.icon)
                        .tag(mode)
                }
            }
            .pickerStyle(.segmented)
            .padding(.horizontal, MTSpacing.md)
            .padding(.vertical, MTSpacing.xs)

            // Content
            Group {
                switch viewMode {
                case .list:
                    fieldsList
                case .grid:
                    fieldsGrid
                case .map:
                    fieldsMap
                }
            }
        }
        .background(Color.mtBackground)
        .navigationTitle("Pola")
        .searchable(text: $searchText, prompt: "Szukaj pól...")
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button { showAddField = true } label: {
                    Image(systemName: "plus")
                }
            }
        }
        .sheet(isPresented: $showAddField) {
            AddFieldSheet()
        }
        .sheet(item: $selectedField) { field in
            NavigationStack {
                FieldDetailView(field: field)
            }
        }
        .task {
            if let farmId = farmService.currentFarm?.id {
                await farmService.loadFields(farmId: farmId)
            }
        }
    }

    // MARK: - List View

    private var fieldsList: some View {
        Group {
            if filteredFields.isEmpty {
                MTEmptyState(
                    icon: "map",
                    title: "Brak pól",
                    message: "Dodaj swoje pierwsze pole aby rozpocząć",
                    actionTitle: "Dodaj pole"
                ) { showAddField = true }
            } else {
                List(filteredFields) { field in
                    Button { selectedField = field } label: {
                        FieldRowView(field: field)
                    }
                    .listRowInsets(EdgeInsets(top: 8, leading: 16, bottom: 8, trailing: 16))
                }
                .listStyle(.plain)
            }
        }
    }

    // MARK: - Grid View

    private var fieldsGrid: some View {
        ScrollView {
            LazyVGrid(columns: [
                GridItem(.flexible(), spacing: MTSpacing.sm),
                GridItem(.flexible(), spacing: MTSpacing.sm)
            ], spacing: MTSpacing.sm) {
                ForEach(filteredFields) { field in
                    Button { selectedField = field } label: {
                        FieldCardView(field: field)
                    }
                }
            }
            .padding(MTSpacing.md)
        }
    }

    // MARK: - Map View

    private var fieldsMap: some View {
        Map {
            ForEach(filteredFields) { field in
                if let centroid = field.centroid {
                    Annotation(field.name, coordinate: centroid.clLocation) {
                        VStack(spacing: 2) {
                            Circle()
                                .fill(Color(hex: field.color))
                                .frame(width: 32, height: 32)
                                .overlay(
                                    Image(systemName: "leaf.fill")
                                        .font(.system(size: 14))
                                        .foregroundStyle(.white)
                                )
                            Text(field.name)
                                .font(MTTypography.caption)
                                .fontWeight(.medium)
                                .foregroundStyle(.mtTextPrimary)
                                .padding(.horizontal, 6)
                                .padding(.vertical, 2)
                                .background(.ultraThinMaterial)
                                .clipShape(Capsule())
                        }
                    }
                }
            }
        }
        .mapStyle(.hybrid(elevation: .realistic))
    }
}

// MARK: - Field Row

struct FieldRowView: View {
    let field: Field

    var body: some View {
        HStack(spacing: MTSpacing.sm) {
            RoundedRectangle(cornerRadius: 4)
                .fill(Color(hex: field.color))
                .frame(width: 6, height: 48)

            VStack(alignment: .leading, spacing: 4) {
                HStack {
                    Text(field.name)
                        .font(MTTypography.headlineSmall)
                        .foregroundStyle(.mtTextPrimary)
                    MTBadge(field.status.displayName, variant: field.status.badgeVariant)
                }
                HStack(spacing: MTSpacing.sm) {
                    Label("\(String(format: "%.1f", field.areaHectares)) ha", systemImage: "square.dashed")
                    if let crop = field.currentCropName {
                        Label(crop, systemImage: "leaf")
                    }
                    if let soil = field.soilCategory {
                        Label(soil.displayName, systemImage: "square.3.layers.3d.down.left")
                    }
                }
                .font(MTTypography.caption)
                .foregroundStyle(.mtTextSecondary)
            }

            Spacer()

            Image(systemName: "chevron.right")
                .font(.system(size: 12))
                .foregroundStyle(MTColors.textTertiary)
        }
    }
}

// MARK: - Field Card

struct FieldCardView: View {
    let field: Field

    var body: some View {
        MTCard {
            VStack(alignment: .leading, spacing: MTSpacing.xs) {
                HStack {
                    Circle()
                        .fill(Color(hex: field.color))
                        .frame(width: 12, height: 12)
                    Text(field.name)
                        .font(MTTypography.headlineSmall)
                        .foregroundStyle(.mtTextPrimary)
                        .lineLimit(1)
                }

                HStack {
                    Text("\(String(format: "%.1f", field.areaHectares)) ha")
                        .font(MTTypography.displaySmall)
                        .foregroundStyle(.mtTextPrimary)
                    Spacer()
                }

                if let crop = field.currentCropName {
                    MTBadge(crop, variant: .success, icon: "leaf")
                }

                MTBadge(field.status.displayName, variant: field.status.badgeVariant)
            }
        }
    }
}

// MARK: - Add Field Sheet

struct AddFieldSheet: View {
    @EnvironmentObject private var farmService: FarmService
    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var selectedSoil: Field.SoilCategory?
    @State private var isLoading = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Podstawowe informacje") {
                    TextField("Nazwa pola", text: $name)
                    Picker("Typ gleby", selection: $selectedSoil) {
                        Text("Wybierz...").tag(nil as Field.SoilCategory?)
                        ForEach(Field.SoilCategory.allCases, id: \.self) { soil in
                            Text(soil.displayName).tag(soil as Field.SoilCategory?)
                        }
                    }
                }

                Section {
                    Text("Granice pola będziesz mógł dodać w widoku szczegółowym lub importując plik GML.")
                        .font(MTTypography.bodySmall)
                        .foregroundStyle(.mtTextSecondary)
                }
            }
            .navigationTitle("Nowe pole")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Anuluj") { dismiss() }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    Button("Dodaj") { addField() }
                        .fontWeight(.semibold)
                        .disabled(name.isEmpty || isLoading)
                }
            }
        }
    }

    private func addField() {
        isLoading = true
        Task {
            do {
                try await farmService.createField(
                    farmId: farmService.currentFarm?.id ?? "",
                    name: name,
                    soilCategory: selectedSoil?.rawValue
                )
                dismiss()
            } catch {
                isLoading = false
            }
        }
    }
}
