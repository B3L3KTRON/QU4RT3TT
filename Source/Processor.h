#pragma once
#include "Engine.h"
#include <juce_audio_utils/juce_audio_utils.h>

class Processor : public juce::AudioProcessor, private juce::AsyncUpdater
{
public:
    // Automatisierbar: vier Makros und die Summeneffekte. Alles andere liegt im JSON-Zustand der Oberfläche.
    struct P { const char* id; const char* name; const char* group; const char* key; };
    static constexpr int nPar = 13; static const P pars[nPar];
    Processor(); ~Processor() override;
    void prepareToPlay (double, int) override; void releaseResources() override {} void processBlock (juce::AudioBuffer<float>&, juce::MidiBuffer&) override;
    bool isBusesLayoutSupported (const BusesLayout&) const override;
    juce::AudioProcessorEditor* createEditor() override; bool hasEditor() const override { return true; }
    const juce::String getName() const override { return "QU4RT3TT"; } bool acceptsMidi() const override { return true; } bool producesMidi() const override { return true; } bool isMidiEffect() const override { return false; } double getTailLengthSeconds() const override { return 5; }
    int getNumPrograms() override { return 1; } int getCurrentProgram() override { return 0; } void setCurrentProgram (int) override {} const juce::String getProgramName (int) override { return "QU4RT3TT"; } void changeProgramName (int, const juce::String&) override {}
    void getStateInformation (juce::MemoryBlock&) override; void setStateInformation (const void*, int) override;

    void setJson (const juce::String&); juce::String getJson() const; static bool parse (const juce::var&, qt::State&);
    juce::MemoryBlock midiFile() const;
    struct Cmd { enum { press, release, play, stop, solo, soloOff } k; int a = 0, b = 0, c = 0; double x = 0, y = 0; }; void push (const Cmd&);
    template <class F> void drain (F f) { const auto r = uiFifo.read (uiFifo.getNumReady()); r.forEach ([&] (int i) { f (uiBuf[(size_t) i]); }); }
    qt::Engine engine; juce::AudioParameterFloat* par[nPar]; std::atomic<bool> follow { true }, midiOut { false }, clockOn { false }, hostOn { false }, loopOn { false }; std::atomic<int> degNow { -1 }, slotNow { -1 }; std::atomic<double> bpmNow { 104 }; std::atomic<int> stateVersion { 0 }; int editorW = 1360, editorH = 890;
private:
    juce::CriticalSection jsonLock; juce::var json; juce::SpinLock stLock; qt::State next; bool hasNext = false; juce::AbstractFifo cmdFifo { 256 }, uiFifo { 2048 }; std::array<Cmd, 256> cmdBuf; std::array<qt::UiEv, 2048> uiBuf; std::atomic<float> wheel { -1 }; juce::SpinLock cmdLock;
    static BusesProperties buses(); void handleAsyncUpdate() override; void readParams (qt::State&) const; int soloNotes[128] {};
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (Processor)
};
