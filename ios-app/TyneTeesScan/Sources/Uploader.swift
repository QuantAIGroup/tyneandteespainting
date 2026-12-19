import Foundation

/// What the app sends to /api/room-scans (keys become snake_case).
struct ScanUpload: Encodable {
    var customerName: String
    var customerPostcode: String
    var roomName: String
    var notes: String
    var coats: Int
    var includeCeiling: Bool
    var includeSkirting: Bool
    var wallAreaSqm: Double
    var ceilingAreaSqm: Double
    var skirtingM: Double
    var doorTrimM: Double
    var windowTrimM: Double
    var doorCount: Int
    var windowCount: Int
    var walls: [RoomMeasurements.WallSize]
}

enum UploadError: LocalizedError {
    case notSetUp
    case server(String)

    var errorDescription: String? {
        switch self {
        case .notSetUp: return "Add your website address and app key in Settings (the gear icon) first."
        case .server(let text): return text
        }
    }
}

enum Uploader {
    static func send(_ upload: ScanUpload) async throws {
        let base = Settings.websiteURL.trimmingCharacters(in: CharacterSet(charactersIn: "/ "))
        guard let key = Keychain.get(Settings.appKeyAccount), !key.isEmpty,
              let url = URL(string: base + "/api/room-scans") else {
            throw UploadError.notSetUp
        }

        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("Bearer \(key)", forHTTPHeaderField: "Authorization")
        let encoder = JSONEncoder()
        encoder.keyEncodingStrategy = .convertToSnakeCase
        request.httpBody = try encoder.encode(upload)

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw UploadError.server("No reply from the website.") }
        if !(200..<300).contains(http.statusCode) {
            let text = (try? JSONDecoder().decode([String: String].self, from: data))?["error"]
            throw UploadError.server(text ?? "The website replied with error \(http.statusCode).")
        }
    }
}
