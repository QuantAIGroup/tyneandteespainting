import Foundation
import RoomPlan
import simd

/// Everything we measure from a scan, in metres and square metres.
struct RoomMeasurements: Codable {
    struct WallSize: Codable {
        var widthM: Double
        var heightM: Double
    }

    /// Wall area with doors, windows and openings taken off
    var wallAreaSqm: Double
    /// Floor area (same as the ceiling for a flat ceiling)
    var ceilingAreaSqm: Double
    /// Skirting = room perimeter minus door and opening widths
    var skirtingM: Double
    /// Door frames (architrave), one side: 2 × height + width per door
    var doorTrimM: Double
    /// Window trim: full perimeter of each window
    var windowTrimM: Double
    var doorCount: Int
    var windowCount: Int
    var walls: [WallSize]

    static let empty = RoomMeasurements(wallAreaSqm: 0, ceilingAreaSqm: 0, skirtingM: 0, doorTrimM: 0, windowTrimM: 0, doorCount: 0, windowCount: 0, walls: [])

    init(wallAreaSqm: Double, ceilingAreaSqm: Double, skirtingM: Double, doorTrimM: Double, windowTrimM: Double, doorCount: Int, windowCount: Int, walls: [WallSize]) {
        self.wallAreaSqm = wallAreaSqm
        self.ceilingAreaSqm = ceilingAreaSqm
        self.skirtingM = skirtingM
        self.doorTrimM = doorTrimM
        self.windowTrimM = windowTrimM
        self.doorCount = doorCount
        self.windowCount = windowCount
        self.walls = walls
    }

    init(room: CapturedRoom) {
        func w(_ s: CapturedRoom.Surface) -> Double { Double(s.dimensions.x) }
        func h(_ s: CapturedRoom.Surface) -> Double { Double(s.dimensions.y) }

        let grossWalls = room.walls.reduce(0) { $0 + w($1) * h($1) }
        let holes = (room.doors + room.windows + room.openings).reduce(0) { $0 + w($1) * h($1) }
        let perimeter = room.walls.reduce(0) { $0 + w($1) }
        let gaps = (room.doors + room.openings).reduce(0) { $0 + w($1) }

        wallAreaSqm = Self.round2(max(0, grossWalls - holes))
        skirtingM = Self.round2(max(0, perimeter - gaps))
        doorTrimM = Self.round2(room.doors.reduce(0) { $0 + 2 * h($1) + w($1) })
        windowTrimM = Self.round2(room.windows.reduce(0) { $0 + 2 * (w($1) + h($1)) })
        doorCount = room.doors.count
        windowCount = room.windows.count
        walls = room.walls.map { WallSize(widthM: Self.round2(w($0)), heightM: Self.round2(h($0))) }

        // Ceiling area from the scanned floor shape (iOS 17+)
        let floorArea = room.floors.reduce(0.0) { total, floor in
            let polygon = Self.polygonArea(floor.polygonCorners)
            return total + (polygon > 0 ? polygon : Double(floor.dimensions.x * floor.dimensions.y))
        }
        ceilingAreaSqm = Self.round2(floorArea)
    }

    /// Area of a flat polygon in 3D, whichever way it faces.
    static func polygonArea(_ points: [simd_float3]) -> Double {
        guard points.count >= 3 else { return 0 }
        var sum = simd_float3.zero
        for i in points.indices {
            sum += simd_cross(points[i], points[(i + 1) % points.count])
        }
        return Double(simd_length(sum)) / 2
    }

    static func round2(_ x: Double) -> Double { (x * 100).rounded() / 100 }
}
