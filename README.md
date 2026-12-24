# QU4RT3TT

Vier Stimmen, die einander zuhören. Eine Taste dirigiert Bass, Akkorde, Phrase und Melodie.
Mac-App, Audio Unit und VST3 (Universal Binary, ab macOS 11).

## Installieren
**Selbst bauen:** im Terminal `bash "Build QU4RT3TT.command"`. Das Skript baut, prüft und installiert alles.

**Fertiges Paket** (Releases, `QU4RT3TT-macOS.zip`):
- `QU4RT3TT.app` nach `Programme`
- `QU4RT3TT.component` nach `~/Library/Audio/Plug-Ins/Components`
- `QU4RT3TT.vst3` nach `~/Library/Audio/Plug-Ins/VST3`
- Die Builds sind nicht notarisiert. Einmalig im Terminal: `xattr -dr com.apple.quarantine <Pfad>`

## In der DAW
- **Weiße Tasten unter C4 (Note 60):** Akkorde I bis VII (C bis H, in jeder Oktave). **Ab C4:** Solo in der Tonart.
- **Mit der DAW starten** (Leiste unten): Die Akkordfolge läuft mit dem Transport. Aus: Es klingt nur, was du per MIDI spielst.
- **MIDI-Ausgang:** gibt die erzeugten Noten aus, Kanal 1 Bass, 2 Akkorde, 3 Phrase, 4 Melodie, 10 Kick.
- **MIDI in die DAW ziehen:** vier Spuren samt Kick, mit Bogen das ganze Stück über 32 Takte.
- **Einzelausgänge:** Bass, Akkorde, Phrase und Melodie je als eigener Stereo-Ausgang. Hall, Echo und Chorus bleiben auf der Summe.
- **Automation:** Spannung, Nähe, Dichte, Dreck und alle Summeneffekte. Das Modulationsrad steuert die Spannung.

## Aufbau
- `Source/Music.h` Harmonie, Zusammenspiel, Makros, Bogen. `Source/Engine.h` Klang, Takt, Effekte.
- `ui/src` Oberfläche, `tools/build_ui.py` baut daraus `ui/index.html` und `ui/app.js`.
- `tests` vergleicht jede Note mit dem Browser-Prototyp und prüft Takt, Klänge, Ausgänge und Speichern.

JUCE 8 (AGPLv3 oder JUCE-Lizenz), three.js (MIT), Schrift Geist (OFL).
