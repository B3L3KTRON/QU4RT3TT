#pragma once
#include "Processor.h"
#include <juce_gui_extra/juce_gui_extra.h>

class Editor : public juce::AudioProcessorEditor, public juce::DragAndDropContainer, private juce::Timer
{
public:
    explicit Editor (Processor&); ~Editor() override { stopTimer(); } void paint (juce::Graphics&) override; void resized() override;
    juce::WebBrowserComponent& browser() { return web; }
private:
    struct Drag : juce::Component { Editor& ed; bool busy = false; explicit Drag (Editor& e) : ed (e) { setMouseCursor (juce::MouseCursor::DraggingHandCursor); } void paint (juce::Graphics&) override; void mouseDrag (const juce::MouseEvent&) override; void mouseUp (const juce::MouseEvent&) override { busy = false; } };
    struct Tick : juce::Component { juce::String text; std::atomic<bool>& val; Tick (juce::String t, std::atomic<bool>& v) : text (std::move (t)), val (v) {} void paint (juce::Graphics&) override; void mouseDown (const juce::MouseEvent&) override { val = ! val.load(); repaint(); } };
    std::optional<juce::WebBrowserComponent::Resource> resource (const juce::String&); juce::var call (const juce::Array<juce::var>&, juce::WebBrowserComponent::NativeFunctionCompletion&); void timerCallback() override;
    Processor& p; int version; float sent[Processor::nPar]; Drag drag { *this }; Tick follow, out; bool plug; std::unique_ptr<juce::FileChooser> chooser; juce::WebBrowserComponent web;
    JUCE_DECLARE_NON_COPYABLE_WITH_LEAK_DETECTOR (Editor)
};
