import SwiftUI

struct ResultView: View {
    @State var m: RoomMeasurements

    @State private var customerName = ""
    @State private var postcode = ""
    @State private var roomName = "Living room"
    @State private var notes = ""
    @State private var coats = 2
    @State private var includeCeiling = true
    @State private var includeSkirting = false
    @State private var sending = false
    @State private var message: String?
    @State private var sentOK = false

    private var quote: Quote {
        Quote(m: m, coats: coats, includeCeiling: includeCeiling, includeSkirting: includeSkirting)
    }

    var body: some View {
        Form {
            Section("Customer") {
                TextField("Customer name", text: $customerName)
                TextField("Postcode", text: $postcode)
                    .textInputAutocapitalization(.characters)
                TextField("Room (e.g. Front bedroom)", text: $roomName)
            }

            Section("Job") {
                Stepper("Coats: \(coats)", value: $coats, in: 1...5)
                Toggle("Paint the ceiling", isOn: $includeCeiling)
                Toggle("Add skirting (£5.50/m)", isOn: $includeSkirting)
            }

            Section {
                numberRow("Walls", value: $m.wallAreaSqm, unit: "m²")
                numberRow("Ceiling", value: $m.ceilingAreaSqm, unit: "m²")
            } header: {
                Text("Areas – tap a number to adjust")
            } footer: {
                Text("Wall area already has doors and windows taken off.")
            }

            Section("Trim lengths") {
                numberRow("Skirting", value: $m.skirtingM, unit: "m")
                numberRow("Door frames (\(m.doorCount))", value: $m.doorTrimM, unit: "m")
                numberRow("Window trim (\(m.windowCount))", value: $m.windowTrimM, unit: "m")
            }

            Section {
                LabeledContent("Walls", value: litresText(quote.wallLitres))
                if includeCeiling {
                    LabeledContent("Ceiling", value: litresText(quote.ceilingLitres))
                }
            } header: {
                Text("Paint needed")
            } footer: {
                Text("Based on 12 m² per litre per coat plus 10% extra. Check the coverage on the tin – some paints differ.")
            }

            Section("Price") {
                LabeledContent("\(fmt(quote.paintedAreaSqm)) m² × £5.50", value: Quote.money(quote.labourPence))
                if includeSkirting {
                    LabeledContent("Skirting \(fmt(m.skirtingM)) m × £5.50", value: Quote.money(quote.skirtingPence))
                }
                LabeledContent {
                    Text(Quote.money(quote.totalPence)).font(.title2.bold()).foregroundStyle(Brand.blue)
                } label: {
                    Text("Total").font(.headline)
                }
            }

            Section("Notes") {
                TextField("Anything else about the job", text: $notes, axis: .vertical)
                    .lineLimit(3...6)
            }

            Section {
                Button {
                    Task { await send() }
                } label: {
                    HStack {
                        if sending { ProgressView() }
                        Text(sentOK ? "Sent ✓" : "Send to website")
                    }
                    .frame(maxWidth: .infinity)
                }
                .disabled(sending || roomName.trimmingCharacters(in: .whitespaces).isEmpty)

                ShareLink(item: summary) {
                    Label("Share quote", systemImage: "square.and.arrow.up")
                }
            }

            if let message {
                Section { Text(message).foregroundStyle(sentOK ? .green : .red) }
            }
        }
        .navigationTitle("Room quote")
        .scrollDismissesKeyboard(.interactively)
    }

    private func numberRow(_ label: String, value: Binding<Double>, unit: String) -> some View {
        LabeledContent(label) {
            HStack(spacing: 4) {
                TextField("0", value: value, format: .number.precision(.fractionLength(0...2)))
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                Text(unit).foregroundStyle(.secondary)
            }
            .frame(maxWidth: 140)
        }
    }

    private func fmt(_ x: Double) -> String { String(format: "%.2f", x) }
    private func litresText(_ l: Double) -> String { l > 0 ? "\(String(format: "%.1f", l)) L  (\(Quote.tins(l)))" : "–" }

    private var summary: String {
        var lines = [
            "Tyne & Tees Painting – \(roomName)",
            customerName.isEmpty ? nil : "Customer: \(customerName) \(postcode)",
            "Walls: \(fmt(m.wallAreaSqm)) m²",
            includeCeiling ? "Ceiling: \(fmt(m.ceilingAreaSqm)) m²" : nil,
            "Coats: \(coats)",
            "Paint: walls \(litresText(quote.wallLitres))" + (includeCeiling ? ", ceiling \(litresText(quote.ceilingLitres))" : ""),
            "Skirting: \(fmt(m.skirtingM)) m · Door frames: \(fmt(m.doorTrimM)) m · Window trim: \(fmt(m.windowTrimM)) m",
            "Total: \(Quote.money(quote.totalPence))",
        ].compactMap { $0 }
        if !notes.isEmpty { lines.append("Notes: \(notes)") }
        return lines.joined(separator: "\n")
    }

    private func send() async {
        sending = true
        message = nil
        defer { sending = false }
        let upload = ScanUpload(
            customerName: customerName, customerPostcode: postcode, roomName: roomName, notes: notes,
            coats: coats, includeCeiling: includeCeiling, includeSkirting: includeSkirting,
            wallAreaSqm: m.wallAreaSqm, ceilingAreaSqm: m.ceilingAreaSqm, skirtingM: m.skirtingM,
            doorTrimM: m.doorTrimM, windowTrimM: m.windowTrimM, doorCount: m.doorCount, windowCount: m.windowCount,
            walls: m.walls
        )
        do {
            try await Uploader.send(upload)
            sentOK = true
            message = "Saved to your website – see Admin → Room scans."
        } catch {
            sentOK = false
            message = error.localizedDescription
        }
    }
}
