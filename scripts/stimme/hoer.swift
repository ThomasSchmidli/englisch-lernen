import Speech
import AVFoundation
// hoer <sprache> <dateien…>: schreibt «Datei<TAB>Text»
let a = Array(CommandLine.arguments.dropFirst()); let sem = DispatchSemaphore(value:0)
Task {
  for f in a.dropFirst() {
    do {
      let t = SpeechTranscriber(locale: Locale(identifier:a[0]), preset:.transcription)
      let an = SpeechAnalyzer(modules:[t]); let file = try AVAudioFile(forReading: URL(fileURLWithPath:f))
      async let s: String = { var o=""; for try await r in t.results { o += String(r.text.characters) }; return o }()
      if let e = try await an.analyzeSequence(from:file) { try await an.finalizeAndFinish(through:e) } else { await an.cancelAndFinishNow() }
      print("\(f)\t\(try await s)")
    } catch { print("\(f)\tFEHLER \(error)") }
  }
  sem.signal()
}
sem.wait()
