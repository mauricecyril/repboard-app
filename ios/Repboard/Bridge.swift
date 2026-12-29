import EventKit
import EventKitUI
import UIKit
import UserNotifications
import WebKit

/// What the page may ask for. The page sees it as RepNative, as described by `Native` in src/tv/link.ts.
final class Bridge: NSObject, WKScriptMessageHandler, EKEventEditViewDelegate {
    private weak var page: WebController?
    private lazy var link = TvLink { [weak self] type, value in self?.page?.tell(type, value) }
    private let calendar = EKEventStore()

    init(_ page: WebController) { self.page = page }

    /// Calls go one way. The few that need an answer get it here, before the page starts.
    static func script(device: String) -> String {
        let name = (try? JSONSerialization.data(withJSONObject: [device])).flatMap { String(data: $0, encoding: .utf8) } ?? "[\"iPhone\"]"
        let calls = ["buzz", "keepAwake", "scan", "connect", "disconnect", "linkSend", "startHost", "hostSend", "saveFile", "saveBytes", "printPage", "calendarAdd", "remind", "remindAsk", "remindCheck"]
        return "(()=>{const p=(k,a)=>webkit.messageHandlers.rep.postMessage([k,...a]),n={isTv:()=>false,device:()=>\(name)[0]};for(const k of \(calls))n[k]=(...a)=>p(k,a);window.RepNative=n})()"
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let list = message.body as? [Any], let name = list.first as? String, let page else { return }
        let args = Array(list.dropFirst()), text = { (i: Int) -> String in i < args.count ? args[i] as? String ?? "" : "" }, number = { (i: Int) -> Double in i < args.count ? (args[i] as? NSNumber)?.doubleValue ?? 0 : 0 }
        switch name {
        case "buzz": UINotificationFeedbackGenerator().notificationOccurred(number(0) > 300 ? .warning : .success)
        case "keepAwake": UIApplication.shared.isIdleTimerDisabled = number(0) != 0
        case "scan": link.scan(number(0) != 0)
        case "connect": link.connect(text(0))
        case "disconnect": link.disconnect()
        case "linkSend": link.send(text(0))
        case "saveFile": share(text(0), Data(text(2).utf8))
        case "saveBytes": if let data = Data(base64Encoded: text(2)) { share(text(0), data) }
        case "printPage": printPage(text(0))
        case "calendarAdd": addEvent(text(0), text(1), number(2), number(3))
        case "remind": remind(text(0))
        case "remindAsk": UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound]) { ok, _ in page.tell("remind", ["ok": ok, "asked": true]) }
        case "remindCheck": UNUserNotificationCenter.current().getNotificationSettings { s in page.tell("remind", ["ok": s.authorizationStatus == .authorized, "asked": s.authorizationStatus == .denied]) }
        default: break
        }
    }

    /// The share sheet can save to Files, print, or send the file to another app.
    private func share(_ name: String, _ data: Data) {
        let safe = name.components(separatedBy: CharacterSet(charactersIn: "/\\:")).joined(separator: "-"), file = FileManager.default.temporaryDirectory.appendingPathComponent(safe.isEmpty ? "repboard" : safe)
        guard let page, (try? data.write(to: file)) != nil else { return }
        let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
        sheet.popoverPresentationController?.sourceView = page.view
        sheet.popoverPresentationController?.sourceRect = CGRect(x: page.view.bounds.midX, y: page.view.bounds.midY, width: 1, height: 1)
        page.present(sheet, animated: true)
    }
    private func printPage(_ title: String) {
        guard let page else { return }
        let job = UIPrintInteractionController.shared, info = UIPrintInfo(dictionary: nil)
        info.jobName = title; info.outputType = .general
        job.printInfo = info; job.printFormatter = page.web.viewPrintFormatter()
        if UIDevice.current.userInterfaceIdiom == .pad { job.present(from: CGRect(x: page.view.bounds.midX, y: page.view.bounds.midY, width: 1, height: 1), in: page.view, animated: true) } else { job.present(animated: true) }
    }

    private func addEvent(_ title: String, _ notes: String, _ from: Double, _ to: Double) {
        let show = { [weak self] in
            guard let self, let page = self.page else { return }
            let event = EKEvent(eventStore: self.calendar); event.title = title; event.notes = notes
            event.startDate = Date(timeIntervalSince1970: from / 1000); event.endDate = Date(timeIntervalSince1970: to / 1000)
            let editor = EKEventEditViewController(); editor.eventStore = self.calendar; editor.event = event; editor.editViewDelegate = self
            page.present(editor, animated: true)
        }
        // From iOS 17 the system's own editor needs no permission.
        if #available(iOS 17, *) { show() } else { calendar.requestAccess(to: .event) { ok, _ in if ok { DispatchQueue.main.async(execute: show) } } }
    }
    func eventEditViewController(_ controller: EKEventEditViewController, didCompleteWith action: EKEventEditViewAction) { controller.dismiss(animated: true) }

    /// Replaces every waiting reminder. iOS keeps at most 64.
    private func remind(_ json: String) {
        guard let list = (try? JSONSerialization.jsonObject(with: Data(json.utf8))) as? [[String: Any]] else { return }
        let center = UNUserNotificationCenter.current(); center.removeAllPendingNotificationRequests()
        for (i, item) in list.prefix(60).enumerated() {
            guard let at = (item["at"] as? NSNumber)?.doubleValue, at / 1000 > Date().timeIntervalSince1970 else { continue }
            let note = UNMutableNotificationContent(); note.title = item["title"] as? String ?? "Repboard"; note.body = item["text"] as? String ?? ""; note.sound = .default
            let when = Calendar.current.dateComponents([.year, .month, .day, .hour, .minute], from: Date(timeIntervalSince1970: at / 1000))
            center.add(UNNotificationRequest(identifier: "rep-\(i)", content: note, trigger: UNCalendarNotificationTrigger(dateMatching: when, repeats: false)))
        }
    }
}
