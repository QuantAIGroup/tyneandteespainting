import SwiftUI
import RoomPlan

/// Full-screen LiDAR scan using Apple's RoomPlan.
struct ScanScreen: View {
    var onComplete: (RoomMeasurements) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var isScanning = true
    @State private var result: CapturedRoom?
    @State private var errorText: String?

    var body: some View {
        ZStack {
            RoomCaptureRepresentable(
                isScanning: $isScanning,
                onFinished: { result = $0 },
                onError: { errorText = $0.localizedDescription }
            )
            .ignoresSafeArea()

            VStack {
                HStack {
                    Button("Cancel") { dismiss() }
                        .buttonStyle(.bordered)
                    Spacer()
                    if isScanning {
                        Button("Done") { isScanning = false }
                            .buttonStyle(.borderedProminent)
                    }
                }
                .padding()

                Spacer()

                if let errorText {
                    Text(errorText)
                        .padding()
                        .background(.red.opacity(0.85), in: RoundedRectangle(cornerRadius: 12))
                        .foregroundStyle(.white)
                        .padding()
                }

                if let result {
                    Button {
                        onComplete(RoomMeasurements(room: result))
                        dismiss()
                    } label: {
                        Label("Get quote", systemImage: "sterlingsign.circle")
                            .frame(maxWidth: .infinity)
                    }
                    .buttonStyle(.borderedProminent)
                    .controlSize(.large)
                    .padding(24)
                } else if !isScanning && errorText == nil {
                    ProgressView("Measuring the room…")
                        .padding()
                        .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 12))
                        .padding(.bottom, 40)
                }
            }
        }
    }
}

/// Wraps Apple's RoomCaptureView so SwiftUI can show it.
struct RoomCaptureRepresentable: UIViewRepresentable {
    @Binding var isScanning: Bool
    var onFinished: (CapturedRoom) -> Void
    var onError: (Error) -> Void

    func makeCoordinator() -> Coordinator { Coordinator(parent: self) }

    func makeUIView(context: Context) -> RoomCaptureView {
        let view = RoomCaptureView(frame: .zero)
        view.delegate = context.coordinator
        view.captureSession.run(configuration: RoomCaptureSession.Configuration())
        return view
    }

    func updateUIView(_ uiView: RoomCaptureView, context: Context) {
        context.coordinator.parent = self
        if !isScanning && context.coordinator.running {
            context.coordinator.running = false
            uiView.captureSession.stop() // RoomPlan then processes the scan and calls didPresent
        }
    }

    static func dismantleUIView(_ uiView: RoomCaptureView, coordinator: Coordinator) {
        if coordinator.running { uiView.captureSession.stop() }
    }

    final class Coordinator: NSObject, RoomCaptureViewDelegate {
        var parent: RoomCaptureRepresentable
        var running = true

        init(parent: RoomCaptureRepresentable) { self.parent = parent }

        // RoomCaptureViewDelegate requires NSCoding; we never archive it.
        required init?(coder: NSCoder) { return nil }
        func encode(with coder: NSCoder) {}

        func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool {
            true
        }

        func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
            DispatchQueue.main.async {
                if let error {
                    self.parent.onError(error)
                } else {
                    self.parent.onFinished(processedResult)
                }
            }
        }
    }
}
