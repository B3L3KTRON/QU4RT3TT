#include "../Source/Processor.h"
#include <iostream>
using namespace juce;
static int bad = 0; static void check (bool ok, const String& t) { std::cout << (ok ? "  ok    " : "  FEHLER ") << t << std::endl; if (! ok) ++bad; }
struct Head : AudioPlayHead { double ppq = 0, bpm = 120; bool on = false; Optional<PositionInfo> getPosition() const override { PositionInfo i; i.setIsPlaying (on); i.setPpqPosition (ppq); i.setBpm (bpm); return i; } };
struct Rig
{
    Processor p; Head h; double sr; int bs; std::vector<std::pair<int64, MidiMessage>> midi; int64 pos = 0; bool nan = false; float peak = 0;
    explicit Rig (double r = 48000, int b = 256) : sr (r), bs (b) { p.setPlayHead (&h); p.enableAllBuses(); auto l = p.getBusesLayout(); for (int i = 1; i < l.outputBuses.size(); ++i) l.outputBuses.getReference (i) = AudioChannelSet::disabled(); p.setBusesLayout (l); p.setRateAndBufferSizeDetails (r, b); p.prepareToPlay (r, b); }
    double run (double sec, MidiBuffer in = {}, std::vector<float>* rec = nullptr) { double e = 0; int64 n = 0; AudioBuffer<float> b (p.getTotalNumOutputChannels(), bs); for (int i = 0; i < sec * sr / bs; ++i) { p.processBlock (b, in); for (const auto m : in) midi.push_back ({ pos + m.samplePosition, m.getMessage() }); in.clear(); for (int c = 0; c < b.getNumChannels(); ++c) for (int j = 0; j < bs; ++j) { const float x = b.getSample (c, j); if (! std::isfinite (x)) nan = true; peak = jmax (peak, std::abs (x)); if (c < 2) e += (double) x * x; if (rec && c == 0) rec->push_back (x); } n += bs * 2; pos += bs; if (h.on) h.ppq += bs / sr * h.bpm / 60; } return std::sqrt (e / (double) n); }
};
static double dB (double x) { return Decibels::gainToDecibels (x, -160.0); }

int main (int argc, char** argv)
{
    ScopedJuceInitialiser_GUI gui; const auto cases = JSON::parse (File (QT_DATA).getChildFile ("events.json"));
    std::cout << "Musiklogik gegen den Prototyp" << std::endl;
    {
        int notes = 0, wrong = 0; String first; for (int c = 0; c < cases.size(); ++c)
        {
            const auto& k = cases[c]; qt::State s; if (! Processor::parse (k["state"], s)) { ++wrong; continue; } const auto M = qt::Music::mac (s, (int) k["ab"]); const qt::Music mu { s, M };
            for (int i = 0; i < 32; ++i) { qt::Events ev; mu.events (i, (int) k["deg"], i == 3, ev); const auto want = k["ev"][i]; bool ok = ev.n == want.size(); for (int j = 0; ok && j < ev.n; ++j) { const auto& e = ev.e[(size_t) j]; const auto& w = want[j]; ok = e.k == (int) w[0] && e.m == (int) w[1] && std::abs (e.l - (double) w[2]) < 2e-6 && std::abs (e.v - (double) w[3]) < 2e-6 && std::abs (e.o - (double) w[4]) < 2e-6; } notes += want.size(); if (! ok) { ++wrong; if (first.isEmpty()) first = "Fall " + String (c) + " Schritt " + String (i) + ": " + String (ev.n) + " statt " + String (want.size()) + " " + JSON::toString (want, true); } }
        }
        check (wrong == 0 && notes > 9000, String (notes) + " Noten aus " + String (cases.size()) + " Zustaenden identisch" + (wrong ? ", Abweichungen: " + String (wrong) + ", " + first : String()));
    }
    auto base = cases[0]["state"].clone(); // Grundzustand wie im Prototyp
    { auto* o = base.getDynamicObject(); o->setProperty ("arc", false); o->setProperty ("mode", "Moll"); o->setProperty ("root", 9); o->setProperty ("color", "Samt"); o->setProperty ("chords", var (new DynamicObject())); o->setProperty ("flip", var (new DynamicObject())); o->setProperty ("bpm", 104); o->setProperty ("latch", true); o->setProperty ("prog", Array<var> { 0, 5, 2, 6, -1, -1, -1, -1 });
      for (auto* k : { "sp", "na", "di", "dr" }) base["macro"].getDynamicObject()->setProperty (k, .5); for (auto* k : { "bass", "chord", "phrase", "melody" }) { auto* q = base["parts"][k].getDynamicObject(); q->setProperty ("mute", false); q->setProperty ("oct", 0); } }
    using C = Processor::Cmd;
    std::cout << "Spielen" << std::endl;
    {
        Rig r; r.p.setJson (JSON::toString (base)); check (r.run (.3) < 1e-6, "still ohne Taste"); r.p.push ({ C::play, 0 }); const double a = r.run (6); check (a > .02 && ! r.nan, "Schleife klingt, " + String (dB (a), 1) + " dB RMS, Spitze " + String (r.peak, 2)); check (r.peak < 1, "keine Uebersteuerung"); r.p.push ({ C::stop }); r.run (7); check (r.run (.3) < 2e-4, "nach Stopp wieder still");
        r.p.push ({ C::press, 4 }); r.p.push ({ C::release, 4 }); check (r.run (2) > .01, "Halten laeuft nach dem Loslassen weiter"); r.p.push ({ C::press, 4 }); r.run (7); check (r.run (.3) < 2e-4, "gleiche Taste stoppt");
        MidiBuffer m; m.addEvent (MidiMessage::noteOn (1, 48, (uint8) 100), 10); check (r.run (1, m) > .01, "MIDI C3 spielt Akkord I"); MidiBuffer f; f.addEvent (MidiMessage::noteOff (1, 48), 0); r.run (7, f); check (r.run (.3) < 2e-4, "Taste los: Stopp");
        MidiBuffer so; so.addEvent (MidiMessage::noteOn (1, 64, (uint8) 100), 0); check (r.run (.5, so) > .003, "Solo ab C4"); MidiBuffer sf; sf.addEvent (MidiMessage::noteOff (1, 64), 0); r.run (7, sf); check (r.run (.3) < 2e-4, "Solo endet"); check (! r.nan, "keine ungueltigen Werte");
    }
    std::cout << "DAW-Takt" << std::endl;
    {
        Rig r (48000, 480); auto s = base.clone(); s["fx"].getDynamicObject()->setProperty ("human", 0); s["fx"].getDynamicObject()->setProperty ("swing", 0); s.getDynamicObject()->setProperty ("kick", true); r.p.setJson (JSON::toString (s)); r.p.midiOut = true; r.h.on = true; r.h.bpm = 120; r.run (8);
        int kicks = 0, off = 0; for (auto& m : r.midi) if (m.second.isNoteOn() && m.second.getChannel() == 10) { if (std::abs (m.first - kicks * 24000) > 1) ++off; ++kicks; } check (kicks == 16 && off == 0, "Kick samplegenau auf jedem Schlag, " + String (kicks) + " Schlaege");
        int on = 0, no = 0; for (auto& m : r.midi) { on += m.second.isNoteOn(); no += m.second.isNoteOff(); } r.h.on = false; r.run (.5); for (auto& m : r.midi) juce::ignoreUnused (m); on = no = 0; for (auto& m : r.midi) { on += m.second.isNoteOn(); no += m.second.isNoteOff(); } check (on == no && on > 50, "jede MIDI-Note wird beendet, " + String (on)); r.run (6.5); check (r.run (.3) < 2e-4, "DAW stoppt: still");
        r.midi.clear(); r.p.follow = false; r.h.ppq = 0; r.h.on = true; r.run (2); check (r.midi.empty(), "ohne 'Mit der DAW starten' bleibt es still"); r.p.follow = true; r.midi.clear(); r.h.ppq = 64.3; r.run (1); check (! r.midi.empty(), "Sprung im Song");
        for (int bs : { 32, 512, 2048 }) { Rig q (44100, bs); q.p.setJson (JSON::toString (s)); q.p.midiOut = true; q.h.on = true; q.run (4.1); int k = 0; for (auto& m : q.midi) k += m.second.isNoteOn() && m.first < 4 * 44100; static int ref = k; check (k == ref && ! q.nan, "Puffer " + String (bs) + ": " + String (k) + " Noten"); }
    }
    std::cout << "Klaenge" << std::endl;
    for (auto* part : { "bass", "chord", "phrase", "melody" }) { String line; bool ok = true; for (auto* e : { "analog", "fm", "glas", "chor", "zupf" }) { auto s = base.clone(); for (auto* k : { "bass", "chord", "phrase", "melody" }) s["parts"][k].getDynamicObject()->setProperty ("mute", String (k) != part); auto* q = s["parts"][part].getDynamicObject(); q->setProperty ("eng", e); q->setProperty ("att", 0); q->setProperty ("cut", .6); q->setProperty ("sus", .7); q->setProperty ("drive", 0); Rig r; r.p.setJson (JSON::toString (s)); r.p.push ({ C::play, 0 }); const double a = r.run (4.6); ok = ok && a > .003 && a < .35 && ! r.nan; line << e << " " << String (dB (a), 1) << "  "; } check (ok, String (part) + ": " + line + "dB"); }
    {
        Rig r; auto s = base.clone(); for (auto* k : { "sp", "na", "di", "dr" }) s["macro"].getDynamicObject()->setProperty (k, 1); for (auto* k : { "bass", "chord", "phrase", "melody" }) { auto* q = s["parts"][k].getDynamicObject(); for (auto* x : { "drive", "res", "glide", "cut", "rel" }) q->setProperty (x, 1); q->setProperty ("eng", "chor"); } for (auto* k : { "echo", "hall", "chorus", "pump", "tape", "bright", "vol" }) s["fx"].getDynamicObject()->setProperty (k, 1); s.getDynamicObject()->setProperty ("kick", true); s.getDynamicObject()->setProperty ("color", "Neun");
        r.p.setJson (JSON::toString (s)); r.p.push ({ C::play, 0 }); const auto t0 = Time::getMillisecondCounterHiRes(); r.run (10); const double cpu = (Time::getMillisecondCounterHiRes() - t0) / 100; check (! r.nan && r.peak <= .951f, "alles auf Anschlag: Spitze " + String (r.peak, 3)); check (cpu < 60, "Rechenlast im Extremfall " + String (cpu, 1) + " Prozent eines Kerns");
        Rig q; q.p.setJson (JSON::toString (base)); q.p.push ({ C::play, 0 }); const auto t1 = Time::getMillisecondCounterHiRes(); q.run (10); std::cout << "         normal " << String ((Time::getMillisecondCounterHiRes() - t1) / 100, 1) << " Prozent" << std::endl;
    }
    std::cout << "Einzelausgaenge und Speichern" << std::endl;
    {
        Rig r; r.p.enableAllBuses(); r.p.prepareToPlay (48000, 256); r.p.setJson (JSON::toString (base)); r.p.push ({ C::play, 0 }); check (r.p.getTotalNumOutputChannels() == 10, "fuenf Stereo-Ausgaenge"); double e[5] {}; AudioBuffer<float> b (10, 256); MidiBuffer m; for (int i = 0; i < 900; ++i) { r.p.processBlock (b, m); m.clear(); for (int k = 0; k < 5; ++k) e[k] += b.getRMSLevel (k * 2, 0, 256); } check (e[1] > 1 && e[2] > 1 && e[3] > .3 && e[4] > .3, "jede Stimme auf eigenem Ausgang");
        MemoryBlock mb; r.p.par[2]->setValueNotifyingHost (.8f); r.p.getStateInformation (mb); Processor o; o.setStateInformation (mb.getData(), (int) mb.getSize()); check (std::abs (o.par[2]->get() - .8f) < .001f && o.getJson() == r.p.getJson() && o.getJson().contains ("melody"), "Zustand ueberlebt Speichern und Laden");
        const char junk[] = "kaputt"; o.setStateInformation (junk, 6); check (o.getJson().isNotEmpty(), "kaputter Zustand wird ignoriert");
        auto s = base.clone(); s.getDynamicObject()->setProperty ("arc", true); o.setJson (JSON::toString (s)); const auto mf = o.midiFile(); MemoryInputStream is (mf, false); MidiFile f; const bool rd = f.readFrom (is); check (rd && f.getNumTracks() == 6 && std::abs (f.getLastTimestamp() - 32 * 1920) < 1, "MIDI-Export mit Bogen: 32 Takte, " + String (f.getNumTracks()) + " Spuren samt Kick");
    }
    if (argc > 1) { Rig r (48000, 256); r.p.setJson (JSON::toString (base)); r.p.push ({ C::play, 0 }); WavAudioFormat w; File f (File::getCurrentWorkingDirectory().getChildFile (argv[1])); f.deleteFile(); std::unique_ptr<AudioFormatWriter> wr (w.createWriterFor (new FileOutputStream (f), 48000, 2, 16, {}, 0)); AudioBuffer<float> b (2, 256); MidiBuffer m; for (int i = 0; i < 48000 * 10 / 256; ++i) { r.p.processBlock (b, m); m.clear(); wr->writeFromAudioSampleBuffer (b, 0, 256); } }
    std::cout << (bad ? String (bad) + " FEHLER" : String ("Alles bestanden")) << std::endl; return bad ? 1 : 0;
}
