#include "Processor.h"
#include "Editor.h"
using namespace juce;

const Processor::P Processor::pars[nPar] { { "spannung", "Spannung", "macro", "sp" }, { "naehe", "Naehe", "macro", "na" }, { "dichte", "Dichte", "macro", "di" }, { "dreck", "Dreck", "macro", "dr" },
    { "echo", "Echo", "fx", "echo" }, { "hall", "Hall", "fx", "hall" }, { "chorus", "Chorus", "fx", "chorus" }, { "pump", "Pumpen", "fx", "pump" }, { "tape", "Bandleiern", "fx", "tape" }, { "bright", "Hoehen", "fx", "bright" }, { "swing", "Swing", "fx", "swing" }, { "human", "Menschlich", "fx", "human" }, { "vol", "Lautstaerke", "fx", "vol" } };

static String u (const char* s) { return String::fromUTF8 (s); }
AudioProcessor::BusesProperties Processor::buses() { auto b = BusesProperties().withOutput ("Summe", AudioChannelSet::stereo(), true); for (auto* n : { "Bass", "Akkorde", "Phrase", "Melodie" }) b = b.withOutput (n, AudioChannelSet::stereo(), false); return b; }

Processor::Processor() : AudioProcessor (buses())
{
    const qt::State d; for (int i = 0; i < nPar; ++i) addParameter (par[i] = new AudioParameterFloat (ParameterID (pars[i].id, 1), pars[i].name, NormalisableRange<float> (0, 1), (float) (i < 4 ? d.macro[i] : d.fx[i - 4]), AudioParameterFloatAttributes().withStringFromValueFunction ([i] (float v, int) { return i < 4 ? String (roundToInt ((v - .5f) * 200)) : String (roundToInt (v * 100)); })));
}
Processor::~Processor() { cancelPendingUpdate(); }

bool Processor::isBusesLayoutSupported (const BusesLayout& l) const
{
    if (l.getMainOutputChannelSet() != AudioChannelSet::stereo() || l.inputBuses.size() > 0) return false;
    for (int i = 1; i < l.outputBuses.size(); ++i) if (! l.outputBuses[i].isDisabled() && l.outputBuses[i] != AudioChannelSet::stereo()) return false;
    return true;
}
void Processor::prepareToPlay (double sr, int n) { engine.prepare (sr, n); std::fill (soloNotes, soloNotes + 128, 0); }
void Processor::readParams (qt::State& s) const { for (int i = 0; i < nPar; ++i) (i < 4 ? s.macro[i] : s.fx[i - 4]) = par[i]->get(); }
void Processor::push (const Cmd& c) { const SpinLock::ScopedLockType l (cmdLock); const auto w = cmdFifo.write (1); if (w.blockSize1) cmdBuf[(size_t) w.startIndex1] = c; }

void Processor::processBlock (AudioBuffer<float>& buf, MidiBuffer& midi)
{
    ScopedNoDenormals nd; buf.clear(); const int n = buf.getNumSamples(); if (n == 0) return;
    { const SpinLock::ScopedTryLockType l (stLock); if (l.isLocked() && hasNext) { engine.S = next; hasNext = false; } }
    readParams (engine.S); engine.follow = follow; engine.midiOut = midiOut;

    { const auto r = cmdFifo.read (cmdFifo.getNumReady()); r.forEach ([&] (int i) { const auto& c = cmdBuf[(size_t) i];
        switch (c.k) { case Cmd::press: engine.press (c.a, true, 1); break; case Cmd::release: engine.release (c.a); break; case Cmd::play: engine.play (c.a); break; case Cmd::stop: engine.stop(); break; case Cmd::solo: engine.solo (c.a, c.b, c.c, c.x, c.y); break; case Cmd::soloOff: engine.soloOff (c.a); break; } }); }

    // Tasten: weiße Tasten unter C4 (Note 60) dirigieren I bis VII, ab C4 spielen sie ein Solo in der Tonart
    static const int white[] { 0, -1, 1, -1, 2, 3, -1, 4, -1, 5, -1, 6 };
    for (const auto m : midi)
    {
        const auto msg = m.getMessage(); const int note = msg.getNoteNumber(), w = msg.isNoteOnOrOff() ? white[note % 12] : -1;
        if (msg.isAllNotesOff() || msg.isAllSoundOff()) { engine.stop(); for (int i = 0; i < 128; ++i) engine.soloOff (1000 + i); }
        if (msg.isController() && msg.getControllerNumber() == 1) { wheel = .5f + (float) msg.getControllerValue() / 254.f; triggerAsyncUpdate(); }
        if (w < 0) continue;
        if (note < 60) { if (msg.isNoteOn()) engine.press (w, false, msg.getFloatVelocity(), m.samplePosition); else engine.release (w); }
        else { engine.soloOff (1000 + note); if (msg.isNoteOn()) engine.solo (1000 + note, qt::Melody, engine.scaleNote (w + 7 * (note / 12 - 5)), 60, .3 + .7 * msg.getFloatVelocity()); }
    }
    midi.clear();

    qt::Host h; if (auto* ph = getPlayHead()) if (auto pos = ph->getPosition()) if (pos->getIsPlaying() && pos->getPpqPosition()) { h.playing = wrapperType != wrapperType_Standalone; h.pos16 = *pos->getPpqPosition() * 4; h.bpm = pos->getBpm().orFallback (0); }
    float* out[10] {}; for (int b = 0; b < getBusCount (false) && b < 5; ++b) { auto* bus = getBus (false, b); const bool on = bus && bus->isEnabled() && bus->getNumberOfChannels() == 2; if (b) engine.auxOn[b - 1] = on; if (on) { const int c = getChannelIndexInProcessBlockBuffer (false, b, 0); if (c + 1 < buf.getNumChannels()) { out[b * 2] = buf.getWritePointer (c); out[b * 2 + 1] = buf.getWritePointer (c + 1); } else if (b) engine.auxOn[b - 1] = false; } }
    engine.process (out, n, h);
    for (int i = 0; i < engine.nMo; ++i) { const auto& e = engine.mo[(size_t) i]; if (midiOut || e.vel == 0) midi.addEvent (e.vel ? MidiMessage::noteOn (e.ch, e.note, (uint8) e.vel) : MidiMessage::noteOff (e.ch, e.note), jlimit (0, n - 1, e.at)); }
    { const auto w = uiFifo.write (jmin (engine.nUi, uiFifo.getFreeSpace())); int k = 0; w.forEach ([&] (int i) { uiBuf[(size_t) i] = engine.ui[(size_t) k++]; }); }
    clockOn = engine.clock(); hostOn = h.playing; loopOn = engine.loopActive(); degNow = engine.degree(); slotNow = engine.slot(); bpmNow = engine.bpmNow;
}

void Processor::handleAsyncUpdate() { const float w = wheel.exchange (-1); if (w >= 0) par[0]->setValueNotifyingHost (w); }

// ---- Zustand
static int indexOf (const String& s, std::initializer_list<const char*> l) { int i = 0; for (auto* x : l) { if (s == u (x)) return i; ++i; } return 0; }
bool Processor::parse (const var& v, qt::State& s)
{
    if (! v.isObject() || (int) v["v"] != 1 || ! v["parts"].isObject()) return false;
    static const std::pair<const char*, std::array<int, 7>> modes[] { { "Moll", { 0, 2, 3, 5, 7, 8, 10 } }, { "Dur", { 0, 2, 4, 5, 7, 9, 11 } }, { "Dorisch", { 0, 2, 3, 5, 7, 9, 10 } }, { "Mixolydisch", { 0, 2, 4, 5, 7, 9, 10 } }, { "Lydisch", { 0, 2, 4, 6, 7, 9, 11 } }, { "Phrygisch", { 0, 1, 3, 5, 7, 8, 10 } }, { "Harmonisch Moll", { 0, 2, 3, 5, 7, 8, 11 } } };
    static const std::pair<const char*, std::vector<int>> cols[] { { "Klar", { 0, 2, 4 } }, { "Samt", { 0, 2, 4, 6 } }, { "Neun", { 0, 2, 4, 6, 8 } }, { "Schwebend", { 0, 3, 4 } }, { "Offen", { 0, 4, 8 } }, { "Nacht", { 0, 2, 6, 8 } } };
    auto num = [] (const var& o, const char* k, double d) { const auto x = o[k]; const double y = x.isVoid() || x.isUndefined() ? d : (double) x; return std::isfinite (y) ? y : d; }; auto bit = [] (const var& o, const char* k, bool d) { const auto x = o[k]; return x.isVoid() ? d : (bool) x; };
    s.root = jlimit (0, 11, (int) num (v, "root", 9)); for (auto& m : modes) if (v["mode"].toString() == m.first) std::copy (m.second.begin(), m.second.end(), s.scale);
    for (auto& c : cols) if (v["color"].toString() == c.first) { s.colN = (int) c.second.size(); std::copy (c.second.begin(), c.second.end(), s.col); s.offen = String (c.first) == "Offen"; }
    s.bpm = jlimit (40.0, 240.0, num (v, "bpm", 104)); s.latch = bit (v, "latch", true); s.kick = bit (v, "kick", false); s.lean = bit (v, "lean", true); s.link = bit (v, "link", true); s.arc = bit (v, "arc", false);
    for (int i = 0; i < 8; ++i) { const auto a = v["prog"]; s.prog[i] = a.isArray() && i < a.size() ? jlimit (-1, 6, (int) a[i]) : -1; }
    static const char* keys[] { "bass", "chord", "phrase", "melody" };
    for (int k = 0; k < qt::NP; ++k)
    {
        const auto q = v["parts"][keys[k]]; if (! q.isObject()) return false; auto& p = s.parts[k]; auto f = [&] (const char* n, double d) { return jlimit (0.0, 1.0, num (q, n, d)); };
        p.eng = indexOf (q["eng"].toString(), { "analog", "fm", "glas", "chor", "zupf" }); const auto mo = q["mo"].toString();
        p.mo = k == qt::Bass ? indexOf (mo, { "Liegend", "Puls", "Oktaven", "Synkope", "Galopp" }) : k == qt::Chord ? indexOf (mo, { "Fl\xc3\xa4" "che", "Anschlag", "Sto\xc3\x9f", "Achtel", "Offbeat", "Gitarre", "Arp auf", "Arp ab", "Arp Zickzack" }) : 0;
        p.cut = f ("cut", .5); p.res = f ("res", .1); p.att = f ("att", 0); p.rel = f ("rel", .3); p.wide = f ("wide", .1); p.col = f ("col", .2); p.drive = f ("drive", 0); p.sus = f ("sus", .8); p.x = jlimit (-1.0, 1.0, num (q, "x", 0)); p.z = f ("z", .3); p.glide = f ("glide", 0); p.strum = f ("strum", 0); p.oct = jlimit (-2, 2, (int) num (q, "oct", 0)); p.mute = bit (q, "mute", false);
    }
    auto notes = [&] (const char* n, qt::Note* o) { const auto a = v[n]; for (int i = 0; i < 32; ++i) { const auto e = a.isArray() && i < a.size() ? a[i] : var(); o[i] = e.isObject() ? qt::Note { jlimit (-14, 28, (int) num (e, "d", 0)), jlimit (0.0, 32.0, num (e, "l", 1)) } : qt::Note {}; } }; notes ("phrase", s.phrase); notes ("melody", s.melody);
    for (int d = 0; d < 7; ++d) { const auto c = v["chords"][Identifier (String (d))]; s.chN[d] = c.isArray() ? jmin (8, c.size()) : 0; for (int i = 0; i < s.chN[d]; ++i) s.ch[d][i] = jlimit (0, 13, (int) c[i]); s.flip[d] = (bool) v["flip"][Identifier (String (d))]; }
    for (int i = 0; i < nPar; ++i) { double& t = i < 4 ? s.macro[i] : s.fx[i - 4]; t = jlimit (0.0, 1.0, num (v[pars[i].group], pars[i].key, t)); }
    return true;
}
void Processor::setJson (const String& t)
{
    const auto v = JSON::parse (t); qt::State s; if (! parse (v, s)) return;
    for (int i = 0; i < nPar; ++i) { const float x = (float) (i < 4 ? s.macro[i] : s.fx[i - 4]); if (std::abs (par[i]->get() - x) > .0005f) { par[i]->beginChangeGesture(); par[i]->setValueNotifyingHost (x); par[i]->endChangeGesture(); } }
    { const ScopedLock l (jsonLock); json = v; } { const SpinLock::ScopedLockType l (stLock); next = s; hasNext = true; }
}
String Processor::getJson() const
{
    const ScopedLock l (jsonLock); if (! json.isObject()) return {}; auto c = json.clone();
    for (int i = 0; i < nPar; ++i) if (auto* o = c[pars[i].group].getDynamicObject()) o->setProperty (pars[i].key, std::round (par[i]->get() * 10000.0) / 10000.0);
    return JSON::toString (c, true);
}
void Processor::getStateInformation (MemoryBlock& m)
{
    auto* o = new DynamicObject(); var r (o); o->setProperty ("app", "QU4RT3TT"); o->setProperty ("state", getJson()); o->setProperty ("follow", follow.load()); o->setProperty ("midiOut", midiOut.load()); o->setProperty ("w", editorW); o->setProperty ("h", editorH);
    Array<var> a; for (auto* p : par) a.add (p->get()); o->setProperty ("par", a); const auto t = JSON::toString (r, true); m.replaceAll (t.toRawUTF8(), t.getNumBytesAsUTF8());
}
void Processor::setStateInformation (const void* d, int n)
{
    const auto r = JSON::parse (String::fromUTF8 (static_cast<const char*> (d), n)); if (r["app"].toString() != "QU4RT3TT") return;
    follow = (bool) r["follow"]; midiOut = (bool) r["midiOut"]; editorW = jlimit (900, 2600, (int) r["w"]); editorH = jlimit (640, 1800, (int) r["h"]); setJson (r["state"].toString());
    if (const auto a = r["par"]; a.isArray()) for (int i = 0; i < nPar && i < a.size(); ++i) par[i]->setValueNotifyingHost ((float) a[i]); ++stateVersion;
}

MemoryBlock Processor::midiFile() const
{
    qt::State s; { const ScopedLock l (jsonLock); if (! parse (json, s)) return {}; } readParams (s); std::vector<int> bars; for (int d : s.prog) if (d >= 0) bars.push_back (d); if (bars.empty()) bars.push_back (jmax (0, degNow.load()));
    const size_t len = s.arc ? 32 : bars.size() % 2 ? bars.size() * 2 : bars.size(), n0 = bars.size(); while (bars.size() < len) bars.push_back (bars[bars.size() % n0]);
    MidiFile f; f.setTicksPerQuarterNote (480); MidiMessageSequence t[6]; t[0].addEvent (MidiMessage::tempoMetaEvent (roundToInt (6e7 / s.bpm))); t[0].addEvent (MidiMessage::timeSignatureMetaEvent (4, 4));
    static const char* names[] { "Bass", "Akkorde", "Phrase", "Melodie", "Kick" }; for (int k = 0; k < 5; ++k) t[k + 1].addEvent (MidiMessage::textMetaEvent (3, names[k])); const double end = (double) len * 1920;
    for (size_t b = 0; b < len; ++b)
    {
        const auto M = qt::Music::mac (s, s.arc ? (int) b : -1); qt::Events ev;
        for (int i = 0; i < 16; ++i)
        {
            const double at = ((double) b * 16 + i) * 120; if (i % 4 == 0 && (s.kick || M.kick)) { t[5].addEvent (MidiMessage::noteOn (10, 36, (uint8) 110), at); t[5].addEvent (MidiMessage::noteOff (10, 36), at + 60); }
            qt::Music { s, M }.events ((int) (b * 16 + (size_t) i) % 32, bars[b], i == 0 && (b == 0 || bars[b - 1] != bars[b]), ev);
            for (int j = 0; j < ev.n; ++j) { const auto& e = ev.e[(size_t) j]; if (s.parts[e.k].mute) continue; const double a = std::round (at + (i % 2 ? s.fx[qt::Swing] * 72 : 0) + e.o * s.bpm / 60 * 480); const int note = jlimit (0, 127, e.m); t[e.k + 1].addEvent (MidiMessage::noteOn (e.k + 1, note, (uint8) jlimit (1, 127, roundToInt (e.v * 110))), a); t[e.k + 1].addEvent (MidiMessage::noteOff (e.k + 1, note), jmin (end, a + jmax (20.0, e.l * 120))); }
        }
    }
    for (int k = 0; k < 6; ++k) { if (k == 5 && t[5].getNumEvents() < 2) continue; t[k].addEvent (MidiMessage::endOfTrack(), end); t[k].sort(); t[k].updateMatchedPairs(); f.addTrack (t[k]); }
    MemoryOutputStream o; f.writeTo (o); return o.getMemoryBlock();
}

AudioProcessorEditor* Processor::createEditor() { return new Editor (*this); }
AudioProcessor* JUCE_CALLTYPE createPluginFilter() { return new Processor(); }
