// Device text-to-speech for narration lines that have no recorded clip, as the
// web player reads them with the browser's voice: each such line is spoken when
// the playhead crosses its start. flutter_tts = AVSpeechSynthesizer (iOS/macOS),
// TextToSpeech (Android), speechSynthesis (web).
import 'package:flutter_tts/flutter_tts.dart';

/// What the player needs from a speech engine (tests pass a fake).
abstract class TsvgSpeech {
  Future<void> speak(String text, {required String lang, double rate = 1, double volume = 1});
  Future<void> stop();
}

/// The platform's own voices via flutter_tts.
class TsvgDeviceSpeech implements TsvgSpeech {
  FlutterTts? _tts;
  String? _lang;

  static String _locale(String lang) =>
      const {'en': 'en-US', 'gu': 'gu-IN', 'hi': 'hi-IN', 'mr': 'mr-IN', 'ta': 'ta-IN', 'te': 'te-IN', 'bn': 'bn-IN'}[lang] ?? lang;

  @override
  Future<void> speak(String text, {required String lang, double rate = 1, double volume = 1}) async {
    final tts = _tts ??= FlutterTts();
    final loc = _locale(lang);
    if (loc != _lang) {
      _lang = loc;
      await tts.setLanguage(loc);
    }
    await tts.setSpeechRate((0.5 * rate).clamp(0.0, 1.0).toDouble()); // flutter_tts: 0.5 ≈ normal speed
    await tts.setVolume(volume.clamp(0.0, 1.0).toDouble());
    await tts.speak(text);
  }

  @override
  Future<void> stop() async => _tts?.stop();
}
