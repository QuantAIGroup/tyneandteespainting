import SwiftUI
import Security

enum Settings {
    static let defaultWebsite = "https://tyneandteespainting.vercel.app"
    static let appKeyAccount = "scan-app-key"

    static var websiteURL: String {
        UserDefaults.standard.string(forKey: "websiteURL") ?? defaultWebsite
    }
}

struct SettingsView: View {
    @Environment(\.dismiss) private var dismiss
    @AppStorage("websiteURL") private var websiteURL = Settings.defaultWebsite
    @State private var appKey = Keychain.get(Settings.appKeyAccount) ?? ""

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Website address", text: $websiteURL)
                        .keyboardType(.URL)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                } header: {
                    Text("Website")
                }
                Section {
                    SecureField("App key", text: $appKey)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                } header: {
                    Text("App key")
                } footer: {
                    Text("Must match SCAN_APP_KEY in Vercel → your project → Settings → Environment Variables. It's stored securely in the iPhone's Keychain.")
                }
            }
            .navigationTitle("Settings")
            .toolbar {
                Button("Save") {
                    Keychain.set(appKey.trimmingCharacters(in: .whitespacesAndNewlines), for: Settings.appKeyAccount)
                    dismiss()
                }
            }
        }
    }
}

/// Tiny wrapper around the iOS Keychain for one secret string.
enum Keychain {
    private static let service = "uk.co.tyneandteespainting.roomscan"

    static func get(_ account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne,
        ]
        var item: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &item) == errSecSuccess,
              let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func set(_ value: String, for account: String) {
        let base: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
        ]
        SecItemDelete(base as CFDictionary)
        guard !value.isEmpty else { return }
        var add = base
        add[kSecValueData as String] = Data(value.utf8)
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
        SecItemAdd(add as CFDictionary, nil)
    }
}
