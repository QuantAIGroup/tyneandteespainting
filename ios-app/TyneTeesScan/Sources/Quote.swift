import Foundation

/// Prices and paint maths. Keep in step with the website's
/// src/lib/room-scan.ts (the website re-checks every price).
enum Pricing {
    /// £5.50 per m² of wall and ceiling, in pence
    static let ratePencePerSqm = 550.0
    /// Skirting at £5.50 per metre, in pence
    static let skirtingPencePerMetre = 550.0
    /// Typical emulsion coverage, m² per litre per coat
    static let coverageSqmPerLitre = 12.0
    /// Extra 10% for waste and touch-ups
    static let wasteFactor = 1.1
}

struct Quote {
    let paintedAreaSqm: Double
    let wallLitres: Double
    let ceilingLitres: Double
    let labourPence: Int
    let skirtingPence: Int
    var totalPence: Int { labourPence + skirtingPence }

    init(m: RoomMeasurements, coats: Int, includeCeiling: Bool, includeSkirting: Bool) {
        let walls = RoomMeasurements.round2(m.wallAreaSqm)
        let ceiling = includeCeiling ? RoomMeasurements.round2(m.ceilingAreaSqm) : 0
        paintedAreaSqm = RoomMeasurements.round2(walls + ceiling)
        wallLitres = Quote.litres(area: walls, coats: coats)
        ceilingLitres = Quote.litres(area: ceiling, coats: coats)
        labourPence = Int((paintedAreaSqm * Pricing.ratePencePerSqm).rounded())
        skirtingPence = includeSkirting ? Int((RoomMeasurements.round2(m.skirtingM) * Pricing.skirtingPencePerMetre).rounded()) : 0
    }

    /// Litres for an area, rounded up to the nearest 0.1 L
    static func litres(area: Double, coats: Int) -> Double {
        guard area > 0 else { return 0 }
        let l = area * Double(coats) * Pricing.wasteFactor / Pricing.coverageSqmPerLitre
        return ((l * 1000).rounded() / 100).rounded(.up) / 10
    }

    /// Fewest 5 L and 2.5 L tins, e.g. "1 × 5 L + 1 × 2.5 L"
    static func tins(_ litres: Double) -> String {
        guard litres > 0 else { return "–" }
        var five = Int((litres / 5).rounded(.down))
        let rest = litres - Double(five) * 5
        var twoHalf = 0
        if rest > 2.5 { five += 1 } else if rest > 0 { twoHalf = 1 }
        var parts: [String] = []
        if five > 0 { parts.append("\(five) × 5 L") }
        if twoHalf > 0 { parts.append("\(twoHalf) × 2.5 L") }
        return parts.joined(separator: " + ")
    }

    static func money(_ pence: Int) -> String {
        (Double(pence) / 100).formatted(.currency(code: "GBP").locale(Locale(identifier: "en_GB")))
    }
}
