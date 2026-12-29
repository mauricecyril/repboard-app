import Foundation
import Network

/// Finds Repboard on TVs and computers by Bonjour and talks to one over a WebSocket. Everything runs on the main queue.
final class TvLink {
    private let tell: (String, Any) -> Void
    private var browser: NWBrowser?
    private var found: [String: NWEndpoint] = [:]
    private var line: NWConnection?
    private var target: String?
    private var tries = 0

    init(_ tell: @escaping (String, Any) -> Void) { self.tell = tell }

    func scan(_ on: Bool) {
        browser?.cancel(); browser = nil
        guard on else { return }
        let b = NWBrowser(for: .bonjour(type: "_repboard._tcp", domain: nil), using: .tcp); browser = b
        b.browseResultsChangedHandler = { [weak self] results, _ in
            guard let self else { return }
            self.found = [:]
            for r in results { if case let .service(name, _, _, _) = r.endpoint { self.found[name] = r.endpoint } }
            self.tell("tvs", self.found.keys.sorted().map { ["id": "app:" + $0, "name": $0, "kind": "app"] })
        }
        b.start(queue: .main)
    }
    func connect(_ id: String) {
        close(); let name = id.replacingOccurrences(of: "app:", with: "", options: .anchored)
        guard found[name] != nil else { return state("off", "", "That TV is no longer on the network.") }
        target = name; tries = 0; open(name)
    }
    private func open(_ name: String) {
        guard let end = found[name] else { return lost(name) }
        state("connecting", name)
        let web = NWProtocolWebSocket.Options(); web.autoReplyPing = true; web.maximumMessageSize = 512 * 1024
        let how = NWParameters.tcp; how.defaultProtocolStack.applicationProtocols.insert(web, at: 0)
        let c = NWConnection(to: end, using: how); line = c
        c.stateUpdateHandler = { [weak self] s in
            guard let self, self.line === c else { return }
            switch s {
            case .ready: self.tries = 0; self.state("on", name); self.listen(c)
            case .failed, .cancelled: self.lost(name)
            case .waiting: c.cancel()
            default: break
            }
        }
        c.start(queue: .main)
    }
    private func listen(_ c: NWConnection) {
        c.receiveMessage { [weak self] data, context, _, error in
            guard let self, self.line === c else { return }
            if let data, let text = String(data: data, encoding: .utf8) { self.tell("msg", text) }
            let meta = context?.protocolMetadata(definition: NWProtocolWebSocket.definition) as? NWProtocolWebSocket.Metadata
            if error != nil || meta?.opcode == .close { c.cancel() } else { self.listen(c) }
        }
    }
    /// The TV keeps the class running, so a dropped connection is tried again quietly for a while.
    private func lost(_ name: String) {
        line = nil; guard target == name else { return }
        tries += 1; guard tries <= 5 else { target = nil; return state("off", "", "Lost the connection to \(name).") }
        state("connecting", name)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.8 * Double(tries)) { [weak self] in if let self, self.target == name, self.line == nil { self.open(name) } }
    }
    func send(_ text: String) {
        let meta = NWProtocolWebSocket.Metadata(opcode: .text), context = NWConnection.ContentContext(identifier: "text", metadata: [meta])
        line?.send(content: Data(text.utf8), contentContext: context, isComplete: true, completion: .idempotent)
    }
    func disconnect() { close(); state("off", "") }
    private func close() { target = nil; let c = line; line = nil; c?.cancel() }
    private func state(_ s: String, _ name: String, _ error: String = "") { tell("link", ["state": s, "name": name, "error": error]) }
}
