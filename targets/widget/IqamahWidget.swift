import SwiftUI
import WidgetKit

private let appGroup = "group.com.iqamah.app"

struct NextJamaatEntry: TimelineEntry {
  let date: Date
  let label: String
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> NextJamaatEntry {
    NextJamaatEntry(date: Date(), label: "Iqamah")
  }

  func getSnapshot(in context: Context, completion: @escaping (NextJamaatEntry) -> Void) {
    completion(NextJamaatEntry(date: Date(), label: readLabel()))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<NextJamaatEntry>) -> Void) {
    let entry = NextJamaatEntry(date: Date(), label: readLabel())
    let refresh = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
    completion(Timeline(entries: [entry], policy: .after(refresh)))
  }

  private func readLabel() -> String {
    UserDefaults(suiteName: appGroup)?.string(forKey: "widget_next") ?? "Iqamah"
  }
}

struct IqamahWidgetView: View {
  var entry: Provider.Entry

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text("Iqamah")
        .font(.caption)
        .foregroundStyle(Color(red: 0.06, green: 0.30, blue: 0.27))
      Text(entry.label)
        .font(.headline)
        .foregroundStyle(Color(red: 0.07, green: 0.15, blue: 0.12))
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .padding()
    .containerBackground(Color(red: 0.965, green: 0.957, blue: 0.933), for: .widget)
  }
}

struct IqamahWidget: Widget {
  let kind = "IqamahWidget"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: Provider()) { entry in
      IqamahWidgetView(entry: entry)
    }
    .configurationDisplayName("Next jamaat")
    .description("The next jamaat from masjids you saved.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct IqamahWidgetBundle: WidgetBundle {
  var body: some Widget {
    IqamahWidget()
  }
}
