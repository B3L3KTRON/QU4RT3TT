cmake_minimum_required(VERSION 3.22)
# Universal Binary (Apple Silicon + Intel), macOS 11+
set(CMAKE_OSX_ARCHITECTURES "arm64;x86_64" CACHE STRING "")
set(CMAKE_OSX_DEPLOYMENT_TARGET "11.0" CACHE STRING "")
project(QU4RT3TT VERSION 0.1.0 LANGUAGES C CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

if(DEFINED JUCE_DIR)
    add_subdirectory(${JUCE_DIR} JUCE)
else()
    include(FetchContent)
    FetchContent_Declare(JUCE GIT_REPOSITORY https://github.com/juce-framework/JUCE.git GIT_TAG 8.0.9 GIT_SHALLOW TRUE)
    FetchContent_MakeAvailable(JUCE)
endif()

juce_add_plugin(QU4RT3TT
    PRODUCT_NAME "QU4RT3TT"
    COMPANY_NAME "B3L3KTRON"
    BUNDLE_ID "com.b3l3ktron.qu4rt3tt"
    PLUGIN_MANUFACTURER_CODE B3LK
    PLUGIN_CODE Qu4t
    FORMATS AU VST3 Standalone
    IS_SYNTH TRUE
    NEEDS_MIDI_INPUT TRUE
    NEEDS_MIDI_OUTPUT TRUE
    VST3_CATEGORIES Instrument Synth
    AU_MAIN_TYPE kAudioUnitType_MusicDevice
    ICON_BIG "${CMAKE_CURRENT_SOURCE_DIR}/assets/QU4RT3TT_Icon.png"
    NEEDS_WEB_BROWSER TRUE)

juce_add_binary_data(QuartettUI SOURCES ui/index.html ui/app.js ui/three.min.js ui/geist.woff2 ui/geist-mono.woff2)
set_target_properties(QuartettUI PROPERTIES POSITION_INDEPENDENT_CODE ON)

target_sources(QU4RT3TT PRIVATE Source/Processor.cpp Source/Editor.cpp)
target_include_directories(QU4RT3TT PRIVATE Source)
target_compile_definitions(QU4RT3TT PUBLIC JUCE_WEB_BROWSER=1 JUCE_USE_CURL=0 JUCE_VST3_CAN_REPLACE_VST2=0 JUCE_DISPLAY_SPLASH_SCREEN=0)
target_link_libraries(QU4RT3TT
    PRIVATE QuartettUI juce::juce_audio_utils juce::juce_gui_extra
    PUBLIC juce::juce_recommended_config_flags juce::juce_recommended_lto_flags juce::juce_recommended_warning_flags)

option(QT_TESTS "Tests bauen" OFF)
if(QT_TESTS)
    juce_add_console_app(QuartettTest PRODUCT_NAME "QuartettTest" NEEDS_WEB_BROWSER TRUE)
    target_sources(QuartettTest PRIVATE tests/Test.cpp Source/Processor.cpp Source/Editor.cpp)
    target_include_directories(QuartettTest PRIVATE Source)
    target_compile_definitions(QuartettTest PRIVATE JUCE_WEB_BROWSER=1 JUCE_USE_CURL=0 JucePlugin_Name="QU4RT3TT" QT_DATA="${CMAKE_CURRENT_SOURCE_DIR}/tests")
    target_link_libraries(QuartettTest PRIVATE QuartettUI juce::juce_audio_utils juce::juce_gui_extra juce::juce_recommended_config_flags)
endif()
