#!/bin/bash
# QU4RT3TT – Mac-Builder: baut App, AU und VST3, prüft und installiert sie, startet die App.
# Start im Terminal:  bash "Build QU4RT3TT.command"
# Braucht nur die kostenlosen Command Line Tools, CMake holt er bei Bedarf selbst.
set -uo pipefail
cd "$(dirname "$0")" || exit 1
B="$PWD/build-mac"; LOG="$B/builder.log"; mkdir -p "$B"; : > "$LOG"
C=$'\e[38;2;242;193;75m'; DIM=$'\e[2m'; X=$'\e[0m'
step(){ echo "${C}●${X} $*"; }
die(){ echo; echo "${C}✕ $*${X}"; echo "${DIM}Protokoll: $LOG${X}"; read -n1 -rsp "Taste drücken zum Schließen …"; exit 1; }
run(){ local t="$1"; shift; "$@" >>"$LOG" 2>&1 & local p=$! s=$SECONDS; while kill -0 $p 2>/dev/null; do printf "\r  %s ${DIM}%ds${X}  " "$t" $((SECONDS-s)); sleep .5; done; wait $p; local r=$?; printf "\r\033[K"; return $r; }
echo; echo "  QU4RT3TT  ${DIM}Mac-Builder${X}"; echo
if ! xcrun --find clang++ >/dev/null 2>&1; then xcode-select --install >/dev/null 2>&1; die "Bitte die Command Line Tools im Fenster installieren und den Builder danach neu starten."; fi
CMAKE="$(command -v cmake || true)"
for c in /Applications/CMake.app/Contents/bin/cmake /opt/homebrew/bin/cmake /usr/local/bin/cmake "$B/.tools/bin/cmake"; do [ -z "$CMAKE" ] && [ -x "$c" ] && CMAKE="$c"; done
if [ -z "$CMAKE" ]; then
    run "lade CMake" /usr/bin/python3 -m venv "$B/.tools" || die "Python-Umgebung nicht möglich."
    run "lade CMake" "$B/.tools/bin/pip" install -q cmake || die "CMake-Download fehlgeschlagen (Internet?)."
    CMAKE="$B/.tools/bin/cmake"
fi
[ -d .git ] && { step "Neuesten Stand holen"; git pull --ff-only >>"$LOG" 2>&1 || echo "  ${DIM}kein Update möglich, baue vorhandenen Stand${X}"; }
step "Konfigurieren ${DIM}(beim ersten Mal wird JUCE geladen)${X}"
run "konfiguriere" "$CMAKE" -S . -B "$B/cmake" -G "Unix Makefiles" -DCMAKE_BUILD_TYPE=Release -DCMAKE_OSX_ARCHITECTURES="$(uname -m)" || die "Konfiguration fehlgeschlagen."
step "Bauen ${DIM}(erstes Mal einige Minuten)${X}"
run "baue" "$CMAKE" --build "$B/cmake" --target QU4RT3TT_All --parallel "$(sysctl -n hw.ncpu)" || die "Build fehlgeschlagen. Schick mir die letzten Zeilen aus dem Protokoll."
step "Installieren"
A="$B/cmake/QU4RT3TT_artefacts/Release"; P="$HOME/Library/Audio/Plug-Ins"; mkdir -p "$P/Components" "$P/VST3" "$HOME/Applications"
put(){ rm -rf "$2"; ditto "$1" "$2" && codesign --force --deep -s - "$2" >>"$LOG" 2>&1 || die "Konnte $2 nicht installieren."; }
put "$A/AU/QU4RT3TT.component" "$P/Components/QU4RT3TT.component"
put "$A/VST3/QU4RT3TT.vst3" "$P/VST3/QU4RT3TT.vst3"
put "$A/Standalone/QU4RT3TT.app" "$HOME/Applications/QU4RT3TT.app"
killall -9 AudioComponentRegistrar >/dev/null 2>&1
if run "prüfe Audio Unit" auval -v aumu Qu4t B3LK; then echo "  Audio Unit geprüft"; else echo "  ${DIM}auval meldet ein Problem, siehe Protokoll${X}"; fi
echo; echo "${C}●${X} Fertig. QU4RT3TT startet."; open "$HOME/Applications/QU4RT3TT.app"
