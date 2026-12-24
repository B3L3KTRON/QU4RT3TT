#include "Editor.h"
#include <BinaryData.h>
using namespace juce;

static const Colour ground (0xff0d0e0f), panel (0xff1f2224), ink (0xfff1f2ee), dim (0xffa3a9ab), gold (0xfff2c14b);
static constexpr int stripH = 40;
static Font font (float h) { return Font (FontOptions (h)); }
// Reines ASCII ausliefern, damit Umlaute nie von der Zeichensatz-Erkennung der Web-Ansicht abhängen
static String ascii (const String& t, bool js) { MemoryOutputStream o; for (auto c = t.getCharPointer(); ! c.isEmpty();) { const auto ch = c.getAndAdvance(); if (ch < 128) o.writeByte ((char) ch); else if (js) o << "\\u" << String::toHexString ((int) ch).paddedLeft ('0', 4); else o << "&#" << (int) ch << ";"; } return o.toString(); }

Editor::Editor (Processor& pr) : AudioProcessorEditor (pr), p (pr), version (pr.stateVersion), follow ("Mit der DAW starten", pr.follow), out ("MIDI-Ausgang", pr.midiOut), plug (pr.wrapperType != AudioProcessor::wrapperType_Standalone),
    web (WebBrowserComponent::Options().withNativeIntegrationEnabled().withKeepPageLoadedWhenBrowserIsHidden().withResourceProvider ([this] (const String& s) { return resource (s); })
         .withNativeFunction ("qt", [this] (const Array<var>& a, WebBrowserComponent::NativeFunctionCompletion done) { auto r = call (a, done); if (done) done (r); }))
{
    for (int i = 0; i < Processor::nPar; ++i) sent[i] = p.par[i]->get();
    const int w = p.editorW, h = p.editorH; addAndMakeVisible (web); addAndMakeVisible (drag); if (plug) addAndMakeVisible (follow); addAndMakeVisible (out);
    setResizable (true, true); setResizeLimits (900, 640, 2600, 1800); setSize (jlimit (900, 2600, w), jlimit (640, 1800, h)); web.goToURL (WebBrowserComponent::getResourceProviderRoot()); startTimerHz (40);
}

std::optional<WebBrowserComponent::Resource> Editor::resource (const String& path)
{
    auto wrap = [] (const void* d, size_t n, const char* mime) { auto* b = static_cast<const std::byte*> (d); return WebBrowserComponent::Resource { std::vector<std::byte> (b, b + n), mime }; };
    const auto f = path == "/" || path.isEmpty() ? String ("index.html") : path.trimCharactersAtStart ("/");
    for (int i = 0; i < BinaryData::namedResourceListSize; ++i)
        if (f == BinaryData::originalFilenames[i])
        {
            int n = 0; const char* d = BinaryData::getNamedResource (BinaryData::namedResourceList[i], n);
            if (f == "index.html" || f == "app.js") { const bool js = f == "app.js"; const auto t = ascii (String::fromUTF8 (d, n), js); return wrap (t.toRawUTF8(), t.getNumBytesAsUTF8(), js ? "text/javascript" : "text/html"); }
            return wrap (d, (size_t) n, f.endsWith (".woff2") ? "font/woff2" : "text/javascript");
        }
    return {};
}

var Editor::call (const Array<var>& a, WebBrowserComponent::NativeFunctionCompletion& done)
{
    const auto c = a[0].toString(); auto num = [&] (int i) { return i < a.size() ? (double) a[i] : 0.0; }; using C = Processor::Cmd;
    if (c == "init") { auto* o = new DynamicObject(); var r (o); o->setProperty ("state", p.getJson()); o->setProperty ("plugin", plug); return r; }
    if (c == "state") { p.setJson (a[1].toString()); for (int i = 0; i < Processor::nPar; ++i) sent[i] = p.par[i]->get(); p.updateHostDisplay (AudioProcessorListener::ChangeDetails().withNonParameterStateChanged (true)); }
    if (c == "press") p.push ({ C::press, (int) num (1) });
    if (c == "release") p.push ({ C::release, (int) num (1) });
    if (c == "play") p.push ({ C::play, (int) num (1) });
    if (c == "stop") p.push ({ C::stop });
    if (c == "solo") p.push ({ C::solo, (int) num (1), (int) num (2), (int) num (3), num (4), num (5) });
    if (c == "soloOff") p.push ({ C::soloOff, (int) num (1) });
    if (c == "midi")
    {
        chooser = std::make_unique<FileChooser> ("MIDI speichern", File::getSpecialLocation (File::userDesktopDirectory).getChildFile ("QU4RT3TT.mid"), "*.mid"); auto d = std::move (done); done = nullptr; Component::SafePointer<Editor> self (this);
        chooser->launchAsync (FileBrowserComponent::saveMode | FileBrowserComponent::canSelectFiles | FileBrowserComponent::warnAboutOverwriting, [self, d] (const FileChooser& fc) { const auto f = fc.getResult(); if (! self || f == File()) { d ("Nicht gespeichert."); return; } const auto m = self->p.midiFile(); d (m.getSize() && f.withFileExtension ("mid").replaceWithData (m.getData(), m.getSize()) ? "MIDI-Datei gespeichert." : "Speichern fehlgeschlagen."); });
    }
    return {};
}

void Editor::timerCallback()
{
    if (version != p.stateVersion) { version = p.stateVersion; follow.repaint(); out.repaint(); for (int i = 0; i < Processor::nPar; ++i) sent[i] = p.par[i]->get(); web.goToURL (WebBrowserComponent::getResourceProviderRoot()); return; }
    auto* o = new DynamicObject(); var r (o); Array<var> steps, pulses, press, waves;
    p.drain ([&] (const qt::UiEv& e) { if (e.k == qt::UiEv::step) steps.add (Array<var> { e.a, e.b, e.c, e.d }); if (e.k == qt::UiEv::pulse) pulses.add (Array<var> { e.a, e.b }); if (e.k == qt::UiEv::press) press.add (e.a); });
    const int wp = p.engine.wp; for (auto& w : p.engine.wave) { Array<var> v; for (int i = 0; i < 128; ++i) v.add (roundToInt (jlimit (-4.f, 4.f, w[(size_t) ((wp + i * 4) & 511)]) * 1000)); waves.add (v); }
    if (steps.size()) o->setProperty ("steps", steps); if (pulses.size()) o->setProperty ("pulses", pulses); if (press.size()) o->setProperty ("press", press); o->setProperty ("w", waves);
    o->setProperty ("run", p.clockOn.load()); o->setProperty ("host", p.hostOn.load()); o->setProperty ("loop", p.loopOn.load()); o->setProperty ("deg", p.degNow.load()); o->setProperty ("bpm", p.bpmNow.load());
    DynamicObject* q = nullptr; for (int i = 0; i < Processor::nPar; ++i) if (std::abs (p.par[i]->get() - sent[i]) > .0005f) { if (! q) { q = new DynamicObject(); o->setProperty ("par", var (q)); } sent[i] = p.par[i]->get(); q->setProperty (Processor::pars[i].key, sent[i]); }
    web.emitEventIfBrowserIsVisible ("qt", r);
}

void Editor::paint (Graphics& g) { g.fillAll (ground); }
void Editor::resized()
{
    p.editorW = getWidth(); p.editorH = getHeight(); auto b = getLocalBounds(); auto s = b.removeFromBottom (stripH).withTrimmedLeft (14).withTrimmedRight (26).reduced (0, 5); web.setBounds (b);
    drag.setBounds (s.removeFromLeft (190)); out.setBounds (s.removeFromRight (124)); if (plug) follow.setBounds (s.removeFromRight (172));
}
void Editor::Drag::paint (Graphics& g) { g.setColour (panel); g.fillRoundedRectangle (getLocalBounds().toFloat(), 6); g.setColour (gold); for (int i = 0; i < 6; ++i) g.fillEllipse (12.f + (float) (i % 2) * 6, 9.f + (float) (i / 2) * 5, 2.5f, 2.5f); g.setColour (ink); g.setFont (font (14)); g.drawText ("MIDI in die DAW ziehen", getLocalBounds().withTrimmedLeft (32), Justification::centredLeft); }
void Editor::Drag::mouseDrag (const MouseEvent& e)
{
    if (busy || e.getDistanceFromDragStart() < 5) return; busy = true; const auto m = ed.p.midiFile(); if (m.getSize() == 0) return;
    const auto f = File::getSpecialLocation (File::tempDirectory).getChildFile ("QU4RT3TT").getChildFile (String::toHexString (Time::currentTimeMillis())).getChildFile ("QU4RT3TT.mid"); f.getParentDirectory().createDirectory();
    if (f.replaceWithData (m.getData(), m.getSize())) DragAndDropContainer::performExternalDragDropOfFiles ({ f.getFullPathName() }, false, this);
}
void Editor::Tick::paint (Graphics& g) { auto b = getLocalBounds().toFloat(); auto k = b.removeFromLeft (18).withSizeKeepingCentre (14, 14); g.setColour (val ? gold : panel); g.fillRoundedRectangle (k, 3); g.setColour (val ? ink : dim); g.setFont (font (14)); g.drawText (text, b.withTrimmedLeft (6), Justification::centredLeft); }
