import SwiftUI
import RoomPlan

@main
struct TyneTeesScanApp: App {
    var body: some Scene {
        WindowGroup {
            HomeView()
                .tint(Brand.blue)
        }
    }
}

enum Brand {
    /// Royal blue from the logo, #0012DA
    static let blue = Color(red: 0, green: 18 / 255, blue: 218 / 255)
}

struct HomeView: View {
    @State private var showScanner = false
    @State private var showSettings = false
    @State private var measurements: RoomMeasurements?
    @State private var showResult = false

    private var lidarAvailable: Bool { RoomCaptureSession.isSupported }

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                Spacer()
                Image(systemName: "cube.transparent")
                    .font(.system(size: 72))
                    .foregroundStyle(Brand.blue)
                Text("Tyne & Tees\nRoom Scan")
                    .font(.largeTitle.bold())
                    .multilineTextAlignment(.center)
                Text("Walk slowly round the room pointing the camera at the walls. The scan measures walls, ceiling, doors, windows and skirting.")
                    .multilineTextAlignment(.center)
                    .foregroundStyle(.secondary)
                    .padding(.horizontal)

                if lidarAvailable {
                    Button {
                        showScanner = true
                    } label: {
                        Label("Scan a room", systemImage: "viewfinder")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                } else {
                    Text("This device has no LiDAR sensor. Room scanning needs an iPhone 12 Pro or newer Pro model, or an iPad Pro.")
                        .font(.callout)
                        .multilineTextAlignment(.center)
                        .padding()
                        .background(.yellow.opacity(0.2), in: RoundedRectangle(cornerRadius: 12))
                }

                Button("Enter measurements by hand") {
                    measurements = RoomMeasurements.empty
                    showResult = true
                }
                Spacer()
            }
            .padding(24)
            .toolbar {
                Button { showSettings = true } label: { Image(systemName: "gearshape") }
            }
            .fullScreenCover(isPresented: $showScanner) {
                ScanScreen { result in
                    measurements = result
                    showResult = true
                }
            }
            .sheet(isPresented: $showSettings) { SettingsView() }
            .navigationDestination(isPresented: $showResult) {
                if let measurements { ResultView(m: measurements) }
            }
        }
    }
}
