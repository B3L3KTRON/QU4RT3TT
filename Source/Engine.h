// QU4RT3TT – Klangerzeugung und Takt. Keine Allokation, keine Sperren im Audio-Thread.
#pragma once
#include "Music.h"
#include <cstring>
#include <memory>
#include <vector>

namespace qt
{
constexpr double pi = 3.14159265358979323846;
struct Rng { uint32_t s = 0x1234567; float uni() { s ^= s << 13; s ^= s >> 17; s ^= s << 5; return (float) (s >> 8) * (1.0f / 16777216.0f); } float bi() { return uni() * 2 - 1; } };
struct Table
{
    static constexpr int N = 2048; float d[N + 1];
    explicit Table (std::initializer_list<double> im) { double mx = 0; for (int i = 0; i < N; ++i) { double y = 0; int h = 0; for (double a : im) y += a * std::sin (2 * pi * h++ * i / N); d[i] = (float) y; mx = std::max (mx, std::abs (y)); } for (int i = 0; i < N; ++i) d[i] /= (float) mx; d[N] = d[0]; }
    float operator() (double ph) const { const double x = ph * N; const int i = (int) x; const float f = (float) (x - i); return d[i] + (d[i + 1] - d[i]) * f; }
};
struct Tables { Table sine { 0, 1 }, g1 { 0, 1, 0, .3, 0, 0, .18, 0, 0, .1 }, g2 { 0, 1, .5, .1, .35, 0, 0, .2, 0, 0, 0, .12, 0, .08 }; };
inline const Tables& tables() { static const Tables t; return t; }

struct Biquad
{
    double b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1[2] {}, x2[2] {}, y1[2] {}, y2[2] {};
    void set (double B0, double B1, double B2, double A0, double A1, double A2) { b0 = B0 / A0; b1 = B1 / A0; b2 = B2 / A0; a1 = A1 / A0; a2 = A2 / A0; }
    void low (double f, double sr, double q) { const double w = 2 * pi * std::min (f, sr * .45) / sr, c = std::cos (w), al = std::sin (w) / (2 * q); set ((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al); }
    void high (double f, double sr, double q) { const double w = 2 * pi * f / sr, c = std::cos (w), al = std::sin (w) / (2 * q); set ((1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al); }
    void shelf (double f, double sr, double db) { const double A = std::pow (10, db / 40), w = 2 * pi * std::min (f, sr * .45) / sr, c = std::cos (w), al = std::sin (w) / 2 * std::sqrt (2.0), k = 2 * std::sqrt (A) * al; set (A * ((A + 1) + (A - 1) * c + k), -2 * A * ((A - 1) + (A + 1) * c), A * ((A + 1) + (A - 1) * c - k), (A + 1) - (A - 1) * c + k, 2 * ((A - 1) - (A + 1) * c), (A + 1) - (A - 1) * c - k); }
    float run (int c, float x) { const double y = b0 * x + b1 * x1[c] + b2 * x2[c] - a1 * y1[c] - a2 * y2[c] + 1e-20; x2[c] = x1[c]; x1[c] = x; y2[c] = y1[c]; y1[c] = y; return (float) y; }
    void reset() { for (int c = 0; c < 2; ++c) x1[c] = x2[c] = y1[c] = y2[c] = 0; }
};
struct Svf // Simper, bleibt bei schneller Modulation stabil
{
    double g = 0, k = 1, a1 = 0, a2 = 0, a3 = 0, s1 = 0, s2 = 0;
    void set (double f, double sr, double q) { g = std::tan (pi * std::min (f, sr * .45) / sr); k = 1 / q; a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
    void tick (double x, double& bp, double& lp) { const double v3 = x - s2; bp = a1 * s1 + a2 * v3; lp = s2 + a2 * s1 + a3 * v3; s1 = 2 * bp - s1; s2 = 2 * lp - s2; }
    void reset() { s1 = s2 = 0; }
};
struct Line // Verzögerung mit linearer Interpolation
{
    std::vector<float> d; int w = 0; void size (int n) { d.assign ((size_t) std::max (n, 4), 0.f); w = 0; } void clear() { std::fill (d.begin(), d.end(), 0.f); }
    void push (float x) { d[(size_t) w] = x; if (++w == (int) d.size()) w = 0; }
    float read (double del) const { const int n = (int) d.size(); double p = w - 1 - std::clamp (del, 0.0, n - 3.0); while (p < 0) p += n; const int i = (int) p; const float f = (float) (p - i), a = d[(size_t) i], b = d[(size_t) (i + 1 == n ? 0 : i + 1)]; return a + (b - a) * f; }
};

struct Voice
{
    bool on = false, solo = false; int k = 0, eng = 0, m = 0, id = -1; int64_t t = 0, end = 0, age = 0; int delay = 0, offIn = -1; double sr = 48000, f = 440, a = 1, amp = 0, pk = 0, sus = 0, cS = 0, cR = 0, top = 0, fEnv = 0, cF = 0, Q = 1, glT = 0, glC = 0, ratio = 1;
    double ph[8] {}, det[4] {}, g[5] {}, ix = 0, cI = 0, vibF[3] {}; bool rel = false; Svf flt, form[3]; std::vector<float> str; int L = 0, sp = 0; double sFrac = 0, sRate = 1; float sPrev = 0, sCur = 0; double loss = 1;

    static double blep (double p, double dt) { if (p < dt) { p /= dt; return p + p - p * p - 1; } if (p > 1 - dt) { p = (p - 1) / dt; return p * p + p + p + 1; } return 0; }
    static double saw (double& p, double dt) { const double y = 2 * p - 1 - blep (p, dt); p += dt; if (p >= 1) p -= 1; return y; }
    static double sqr (double& p, double dt) { double q = p + .5; if (q >= 1) q -= 1; const double y = (p < .5 ? 1 : -1) + blep (p, dt) - blep (q, dt); p += dt; if (p >= 1) p -= 1; return y; }
    static double tri (double& p, double dt) { const double y = p < .25 ? 4 * p : p < .75 ? 2 - 4 * p : 4 * p - 4; p += dt; if (p >= 1) p -= 1; return y; }
    static double tab (const Table& T, double& p, double dt) { const double y = T (p); p += dt; p -= std::floor (p); if (p >= 1) p = 0; return y; }

    void start (int part, const Part& q0, const Mac& M, int note, double dur, double v, int from, int del, double rate, Rng& r)
    {
        static const double GAIN[] { .42, .17, .26, .27 }, EG[] { 1, 1.35, 2, 2, 3.4 };
        on = true; rel = solo = false; id = -1; k = part; eng = q0.eng; m = note; sr = rate; delay = del; offIn = -1; t = 0; f = 440 * std::pow (2, (note - 69) / 12.0);
        const double cut = std::clamp (q0.cut + (M.sp - .5) * .3, 0.0, 1.0), res = std::clamp (q0.res + std::max (0.0, M.sp - .5) * .45, 0.0, 1.0), R = .04 + q0.rel * q0.rel * 3.2, w = q0.wide * 22, c = q0.col;
        a = std::max (1.0, std::min (.003 + q0.att * q0.att * 2.2, dur * .85) * sr); end = (int64_t) (dur * sr); pk = v * GAIN[k] * (k == Bass ? std::min (1.5, EG[eng]) : EG[eng]);
        sus = eng == Zupf ? pk : pk * std::max (.0001, q0.sus); cS = 1 - std::exp (-1 / ((.09 + q0.sus * .25) * sr)); cR = std::exp (-1 / (R / 3.5 * sr)); amp = 0;
        top = std::clamp (80 * std::pow (2, cut * 7.8), 60.0, 18000.0); fEnv = std::min (18000.0, top * (eng == Analog ? 2.4 : 1.3) * (.6 + .4 * v)); cF = std::exp (-16 / ((.12 + q0.rel * .3) * sr)); Q = std::pow (10, (.5 + res * 14) / 20); flt.reset();
        glT = q0.glide > .01 && from >= 0 && from != note ? std::min (.03 + q0.glide * q0.glide * .7, dur * .8) * sr : 0; glC = from - note;
        auto cents = [] (double x) { return std::pow (2, x / 1200); }; for (double& p : ph) p = 0;
        if (eng == Analog) { det[0] = cents (-w); det[1] = cents (w); g[0] = .42 * std::min (1.0, c * 2 + .15); g[1] = .8 * (1 - c); g[2] = .3 * std::max (0.0, c * 2 - 1); ph[0] = ph[1] = .5; }
        if (eng == FM) { det[0] = cents (-w * .5); det[1] = cents (w * .5); g[0] = k == Bass ? 1.001 : 3.999; ix = f * (.3 + c * 7); g[1] = ix * .12; cI = std::exp (-16 / ((.12 + q0.sus * .5) * sr)); }
        if (eng == Glas) { det[0] = cents (-w * .4); det[1] = cents (w * .4); g[0] = .6 * (1 - c * .6); g[1] = .6 * (.3 + c * .7); }
        if (eng == Chor) { det[0] = cents (-w); det[1] = 1; det[2] = cents (w); for (int i = 0; i < 3; ++i) { vibF[i] = (4.6 + r.uni()) / sr; ph[i] = .5; form[i].reset(); } form[0].set (350 + 450 * c, sr, 4.5); form[1].set (1900 - 750 * c, sr, 4.5); form[2].set (2700, sr, 4.5); }
        if (eng == Zupf)
        {
            L = std::clamp ((int) std::lround (sr / f - .5), 2, (int) str.size()); sRate = f * (L + .5) / sr; const float sm = (float) (.15 + .8 * (int) (c * 8) / 8.0); float y = 0, mean = 0, mx = 1e-6f;
            for (int i = 0; i < L; ++i) { y += sm * (r.bi() - y); str[(size_t) i] = y; mean += y / (float) L; } for (int i = 0; i < L; ++i) mx = std::max (mx, std::abs (str[(size_t) i] -= mean)); for (int i = 0; i < L; ++i) str[(size_t) i] *= .9f / mx;
            loss = std::pow (.001, 1 / (f * (note < 50 ? 3.5 : 2.2))); sp = 0; sFrac = 0; sPrev = 0; sCur = pluck();
        }
    }
    float pluck() { const int n = sp + 1 == L ? 0 : sp + 1; const float x = str[(size_t) sp]; str[(size_t) sp] = (float) (loss * .5) * (x + str[(size_t) n]); sp = n; return x; }
    void off (int del) { if (on && ! rel && (offIn < 0 || del < offIn)) offIn = del; }

    void render (float* out, int n)
    {
        const auto& T = tables();
        for (int i = 0; i < n; ++i)
        {
            if (offIn >= 0 && offIn-- == 0) { if (delay > 0) { on = false; return; } rel = true; offIn = -1; }
            if (delay > 0) { --delay; continue; }
            if ((t & 15) == 0)
            {
                ratio = glT > 0 && t < glT ? std::pow (2, glC * (1 - t / glT) / 12) : 1;
                double fc = fEnv; if (t > a) fEnv = top + (fEnv - top) * cF; flt.set (fc, sr, Q); if (eng == FM) ix = g[1] + (ix - g[1]) * cI;
            }
            const double dt = f * ratio / sr; double x = 0;
            switch (eng)
            {
                case Analog: x = g[0] * (saw (ph[0], dt * det[0]) + saw (ph[1], dt * det[1])) + g[1] * tri (ph[2], dt); if (g[2] > 0) x += g[2] * sqr (ph[3], dt); if (k == Bass) x += .6 * tab (T.sine, ph[4], dt); break;
                case FM: for (int j = 0; j < 2; ++j) { const double mo = tab (T.sine, ph[2 + j], dt * (j ? g[0] : 1.001)) * ix * (j ? .45 : 1); x += .5 * tab (T.sine, ph[j], (f + mo) * ratio * det[j] / sr); } break;
                case Glas: x = g[0] * tab (T.g1, ph[0], dt * det[0]) + g[1] * tab (T.g2, ph[1], dt * det[1]) + .15 * tab (T.sine, ph[2], dt * 2.003); break;
                case Chor:
                {
                    const double dep = std::min (1.0, t / (.6 * sr)) * 9 * (.693147 / 1200); double s = 0; for (int j = 0; j < 3; ++j) s += saw (ph[j], dt * det[j] * (1 + dep * tab (T.sine, ph[4 + j], vibF[j])));
                    static const double fg[] { 1, .55, .25 }; for (int j = 0; j < 3; ++j) { double b, l; form[j].tick (s, b, l); x += b * form[j].k * fg[j]; } x += .18 * tab (T.sine, ph[3], dt); break;
                }
                default: sFrac += sRate * ratio; while (sFrac >= 1) { sFrac -= 1; sPrev = sCur; sCur = pluck(); } x = sPrev + (sCur - sPrev) * sFrac;
            }
            double b, l; flt.tick (x, b, l);
            if (! rel && t >= end) rel = true;
            if (rel) { amp *= cR; if (amp < 2e-5) { on = false; return; } } else if (t < a) amp = pk * (t + 1) / a; else amp += (sus - amp) * cS;
            out[i] += (float) (l * amp); ++t;
        }
    }
};

struct Hall8 // 8 Leitungen, Householder-Rückführung, leicht moduliert
{
    Line d[8], ap[4]; double len[8] {}, g[8] {}, lp[8] {}, ph = 0, sr = 48000; Biquad hp;
    void prepare (double rate) { sr = rate; static const double ms[] { 37.3, 43.7, 51.1, 57.9, 67.3, 74.9, 83.3, 91.7 }, am[] { 5.3, 8.9, 6.7, 11.3 }; for (int i = 0; i < 8; ++i) { len[i] = ms[i] * .001 * sr; d[i].size ((int) len[i] + 64); g[i] = std::pow (10, -3 * ms[i] * .001 / 2.4); } for (int i = 0; i < 4; ++i) { ap[i].size ((int) (am[i] * .001 * sr) + 4); } hp.high (180, sr, .707); clear(); }
    void clear() { for (auto& x : d) x.clear(); for (auto& x : ap) x.clear(); for (double& x : lp) x = 0; hp.reset(); }
    void run (float l, float r, float& ol, float& or_)
    {
        float in[2] { hp.run (0, l), hp.run (1, r) };
        for (int c = 0; c < 2; ++c) for (int j = 0; j < 2; ++j) { auto& A = ap[c * 2 + j]; const float z = A.read ((double) A.d.size() - 4), v = in[c] - .6f * z; A.push (v); in[c] = z + .6f * v; }
        ph += .41 / sr; if (ph >= 1) ph -= 1; const double mo = tables().sine (ph) * .00012 * sr; double y[8], s = 0; const double dmp = 1 - std::exp (-2 * pi * 4200 / sr);
        for (int i = 0; i < 8; ++i) { const double x = d[i].read (len[i] + (i & 1 ? mo : -mo)); lp[i] += dmp * (x - lp[i]); y[i] = lp[i] * g[i]; s += y[i]; }
        s *= .25; for (int i = 0; i < 8; ++i) d[i].push ((float) (y[i] - s + in[i & 1] + 1e-20));
        ol = (float) ((y[0] - y[2] + y[4] - y[6]) * .147); or_ = (float) ((y[1] - y[3] + y[5] - y[7]) * .147);
    }
};

struct UiEv { enum { step, pulse, press } k; int a, b, c, d; };
struct MidiEv { int at, ch, note, vel; };                 // vel 0 = Note aus
struct Host { bool playing = false; double pos16 = 0, bpm = 0; };

class Engine
{
public:
    State S; Mac M; double sr = 48000; bool follow = true, midiOut = false, looping = false; int startSlot = 0;
    std::array<MidiEv, 512> mo; int nMo = 0; std::array<UiEv, 512> ui; int nUi = 0; std::array<std::array<float, 512>, NP> wave {}; int wp = 0;
    double bpmNow = 104; bool auxOn[NP] {}; int64_t absStep = 0;

    void prepare (double rate, int)
    {
        sr = rate; for (auto& v : voices) { v.on = false; v.str.assign ((size_t) (sr / 24) + 8, 0.f); } for (auto& t : tape) t.size ((int) (.1 * sr)); cho.size ((int) (.1 * sr)); for (auto& e : echo) e.size ((int) (2.5 * sr)); hall.prepare (sr);
        eHp.high (250, sr, .794); eLp.low (2600, sr, 1.122); eHp.reset(); eLp.reset(); shelf.reset(); shelfDb = 99; for (auto& h : os) h = {}; snap = true; silence();
        crack.assign ((size_t) (sr * 5), 0.f); for (auto& x : crack) x = rng.bi() * .03f; for (int j = 0; j < 60; ++j) { const int p = (int) (rng.uni() * (float) (crack.size() - 200)); const float g = .2f + rng.uni() * .6f; for (int i = 0; i < 120; ++i) crack[(size_t) (p + i)] += rng.bi() * g * std::exp (-(float) i / 18); }
    }
    void silence() { for (auto& v : voices) v.on = false; for (auto& t : tape) t.clear(); cho.clear(); for (auto& e : echo) e.clear(); hall.clear(); kickT = -1; pumpT = -1; }

    // ---- Spielen. quiet = false, wenn die DAW den Takt gibt
    bool clock() const { return run || hostRun; }
    void press (int d, bool fromUi, double vel, int at = 0)
    {
        if (d < 0 || d > 6) return; unhold (d);
        if (fromUi && S.latch && latched == d && nHeld == 0 && ! loopActive() && clock()) { stop(); return; }
        if (nHeld < 16) held[nHeld++] = d; velNow = fromUi ? 1 : .55 + .5 * vel; if (fromUi && S.latch) latched = d; if (! fromUi) pushUi ({ UiEv::press, d, 0, 0, 0 });
        if (! clock()) { run = true; pos = 0; nextStep = 0; arc0 = 0; last = -1; startAt = at; } else late (d, at);
        fresh = true;
    }
    void release (int d) { if (! unhold (d)) return; fresh = true; if (nHeld == 0 && latched < 0 && ! loopActive()) { hush (0); if (run) { run = false; } last = -1; } }
    void play (int slot) { looping = true; startSlot = slot; latched = -1; if (! hostRun) { run = true; pos = 0; nextStep = 0; arc0 = 0; startAt = 0; } last = -1; fresh = true; hush (0); }
    void stop() { looping = run = false; latched = -1; nHeld = 0; last = -1; hush (0); }
    void solo (int id, int k, int note, double dur, double v) { const int i = spawn (k, note, dur, v, -1, 0); voices[(size_t) i].solo = true; voices[(size_t) i].id = id; }
    void soloOff (int id) { for (auto& v : voices) if (v.on && v.solo && v.id == id) v.off (0); }
    bool loopActive() const { return looping || (hostRun && follow); }
    int degree() const { return last; }
    int slot() const { return slotNow; }
    int scaleNote (int white) const { return 60 + Music { S, M }.sn (white) + 12 * S.parts[Melody].oct; }

    void process (float* const* out, int n, const Host& h) // out: 0/1 Summe, 2..9 Einzelausgänge (dürfen null sein)
    {
        nMo = nUi = 0; for (int i = 0; i < nPend;) { if (pend[i].at < n) { emit (pend[i].at, pend[i].ch, pend[i].note, 0); pend[i] = pend[--nPend]; } else pend[i++].at -= n; }
        if (S.arc != arcWas) { arcWas = S.arc; arc0 = h.playing ? 0 : run ? (int) (nextStep >> 4) + 1 : 0; }
        bpmNow = h.playing && h.bpm > 0 ? h.bpm : S.bpm; const double inc = bpmNow * 4 / 60 / sr;
        if (h.playing != hostRun) { hostRun = h.playing; run = false; hush (0); last = -1; fresh = true; expect = -1e9; arc0 = 0; if (! hostRun) { looping = false; latched = -1; nHeld = 0; M = Music::mac (S, -1); } }
        if (hostRun) { if (std::abs (h.pos16 - expect) > .02) { nextStep = (int64_t) std::ceil (h.pos16 - 1e-6); if (expect > -1e8) hush (0); fresh = true; } pos = h.pos16; expect = pos + inc * n; }
        if (clock()) { const int at0 = hostRun ? 0 : startAt; startAt = 0; while ((double) nextStep < pos + inc * (n - at0) - 1e-9) { if (nextStep >= 0) doStep (nextStep, std::clamp ((int) std::ceil (((double) nextStep - pos) / inc - 1e-3) + at0, 0, n - 1)); ++nextStep; if (! clock()) break; } pos += inc * (n - at0); absStep = nextStep; }
        else { M = Music::mac (S, -1); slotNow = -1; }
        for (int i = 0; i < n; i += 32) block (out, i, std::min (32, n - i));
    }

private:
    std::array<Voice, 64> voices; Rng rng; Line tape[2], cho, echo[2]; Hall8 hall; Biquad eHp, eLp, shelf; double shelfDb = 99, lfo[4] {}; std::vector<float> crack; size_t crackP = 0;
    struct Half { float x1[4] {}, x2[4] {}, y1[4] {}, y2[4] {}; float ap (int i, float x, float c) { const float y = c * (x - y2[i]) + x2[i]; x2[i] = x1[i]; x1[i] = x; y2[i] = y1[i]; y1[i] = y; return y; } float z = 0; float run (float x) { const float a = ap (1, ap (0, x, .07986642623635751f), .5453536510711322f), b = ap (3, ap (2, x, .28382934487410993f), .8344118914807379f), o = (a + z) * .5f; z = b; return o; } };
    std::array<std::array<Half, 2>, NP> os; // Halbbandfilter für 2-fach-Überabtastung der Zerrung
    struct Smooth { double v = 0; void to (double x, double c, bool now) { v = now ? x : v + (x - v) * c; } };
    Smooth lev[NP], pan[NP], drv[NP], sEc[NP], sHa[NP], gEcho, gFb, gTime, gHall, gCho, gTone, gVol, gTp, gNoise; bool snap = true;
    bool run = false, hostRun = false, fresh = false, arcWas = false; double pos = 0, expect = -1e9, velNow = 1, env = 0; int64_t nextStep = 0, ageC = 0; int arc0 = 0, held[16] {}, nHeld = 0, latched = -1, last = -1, slotNow = -1, startAt = 0;
    double kickT = -1, kickPh = 0, pumpT = -1; int kickIn = -1; int prevN[NP][12] {}, prevC[NP] {}; std::array<MidiEv, 256> pend; int nPend = 0;

    void pushUi (UiEv e) { if (nUi < (int) ui.size()) ui[(size_t) nUi++] = e; }
    void emit (int at, int ch, int note, int vel) { if (nMo < (int) mo.size()) mo[(size_t) nMo++] = { at, ch, note, vel }; }
    bool unhold (int d) { int j = 0; bool f = false; for (int i = 0; i < nHeld; ++i) if (held[i] == d) f = true; else held[j++] = held[i]; nHeld = j; return f; }
    void hush (int at) { for (auto& v : voices) if (v.on && ! v.solo) v.off (at); for (int i = 0; i < nPend; ++i) emit (0, pend[(size_t) i].ch, pend[(size_t) i].note, 0); nPend = 0; }
    int spawn (int k, int m, double dur, double v, int from, int at)
    {
        int b = 0; int64_t best = INT64_MAX; for (int i = 0; i < (int) voices.size(); ++i) { auto& x = voices[(size_t) i]; const int64_t s = ! x.on ? -1 : x.rel ? x.age : x.age + (int64_t (1) << 40); if (s < best) { best = s; b = i; if (s < 0) break; } }
        voices[(size_t) b].start (k, S.parts[k], M, std::clamp (m, 12, 120), dur, v, from, at, sr, rng); voices[(size_t) b].age = ++ageC; pushUi ({ UiEv::pulse, k, m, 0, 0 }); return b;
    }
    void note (const Ev& e, int at, double T, int idx)
    {
        if (S.parts[e.k].mute) return; const double H = S.fx[Human]; const int del = at + (int) ((e.o + rng.uni() * H * .028) * sr); const double v = std::clamp (e.v * velNow * (1 + (rng.uni() - .5) * H * .5), .05, 1.1);
        spawn (e.k, e.m, e.l * T, v, prevC[e.k] ? prevN[e.k][std::min (idx, prevC[e.k] - 1)] : -1, del);
        if (midiOut && e.m >= 0 && e.m < 128 && nPend < (int) pend.size()) { emit (at, e.k + 1, e.m, std::clamp ((int) (v * 110), 1, 127)); pend[(size_t) nPend++] = { at + std::max (1, (int) (e.l * T * sr)), e.k + 1, e.m, 0 }; }
    }
    void fire (int step, int deg, bool fr, int at, bool sustainedOnly)
    {
        const double T = 60 / bpmNow / 4; if (fr) for (auto& v : voices) if (v.on && ! v.solo && (v.k == Bass || v.k == Chord)) v.off (at);
        Events ev; Music { S, M }.events (step, deg, fr, ev); int cnt[NP] {}, now[NP][12];
        for (int i = 0; i < ev.n; ++i) { auto& e = ev.e[(size_t) i]; if (sustainedOnly && e.k != Bass && e.k != Chord) continue; note (e, at, T, cnt[e.k]); if (cnt[e.k] < 12) now[e.k][cnt[e.k]++] = e.m; }
        for (int k = 0; k < NP; ++k) if (cnt[k]) { prevC[k] = cnt[k]; std::copy (now[k], now[k] + cnt[k], prevN[k]); }
    }
    // Taste knapp nach dem Raster: liegende Stimmen sofort wechseln statt erst beim nächsten Schritt
    void late (int d, int at) { const double fr = pos + 1 - (double) nextStep; if (nextStep > 0 && fr >= 0 && fr < .5 && d != last) { fire ((int) ((nextStep - 1) & 31), d, true, at, true); last = d; lateDone = true; } }
    bool lateDone = false;
    void doStep (int64_t st, int at)
    {
        const int step = (int) (st & 31), bar = (int) (st >> 4); M = Music::mac (S, S.arc ? mod (bar - arc0, 32) : -1); int deg = -1, sl = -1;
        if (loopActive()) { int a[8], n = 0; for (int i = 0; i < 8; ++i) if (S.prog[i] >= 0) a[n++] = i; if (n) { sl = a[(startSlot + bar) % n]; deg = S.prog[sl]; } }
        if (nHeld) deg = held[nHeld - 1]; else if (deg < 0) deg = latched; if (nHeld == 0) velNow = 1;
        slotNow = sl; const double T = 60 / bpmNow / 4; const int sw = st & 1 ? (int) (T * S.fx[Swing] * .6 * sr) : 0;
        const bool fr = (fresh && ! lateDone) || deg != last; fresh = lateDone = false;
        if (deg >= 0) fire (step, deg, fr, at + sw, false); else if (last >= 0) hush (at);
        if (st % 4 == 0 && deg >= 0) { if (S.kick || M.kick) { kickIn = at; if (midiOut) { emit (at, 10, 36, 110); if (nPend < (int) pend.size()) pend[(size_t) nPend++] = { at + (int) (sr * .1), 10, 36, 0 }; } } pumpIn = at; }
        last = deg; pushUi ({ UiEv::step, (int) st, sl, deg, M.ab });
    }
    int pumpIn = -1;

    void block (float* const* out, int o, int n)
    {
        const double c = 1 - std::exp (-32 / (.03 * sr)); const bool z = snap; snap = false; auto& F = S.fx; const auto& T = tables();
        gVol.to (F[Vol] * F[Vol] * 1.25, c, z); gTone.to ((F[Bright] - .7) * 26, c, z); gCho.to (F[Chorus] * .5, c, z); gEcho.to (F[Echo] * .9, c, z); gFb.to (.2 + F[Echo] * .45, c, z); gTime.to (60 / bpmNow * .75 * sr, c * .25, z); gHall.to (F[Hall] * 2.4, c, z);
        gTp.to (std::clamp (F[Tape] + std::max (0.0, M.dr - .55) * .9, 0.0, 1.0), c, z); gNoise.to (clock() && last >= 0 ? std::max (0.0, M.dr - .62) * .35 : 0, c, z);
        if (std::abs (gTone.v - shelfDb) > .01) { shelfDb = gTone.v; shelf.shelf (4500, sr, shelfDb); }
        float bus[2][32] {}, sE[2][32] {}, sH[2][32] {}, sC[32] {};
        for (int k = 0; k < NP; ++k)
        {
            float b[32] {}; for (auto& v : voices) if (v.on && v.k == k) v.render (b, n);
            const Part& p = S.parts[k]; const double zz = std::clamp (p.z + (.5 - M.na) * 1.1, 0.0, 1.0); lev[k].to (p.mute ? 0 : 1.1 - .72 * zz, c, z); pan[k].to (std::clamp (p.x, -1.0, 1.0) * (k == Bass ? .5 : .9), c, z);
            drv[k].to (std::clamp (p.drive + (M.dr - .5) * (M.dr > .5 ? 1.3 : .8), 0.0, 1.0), c, z); sEc[k].to (k == Bass ? zz * .2 : .12 + zz * .6, c, z); sHa[k].to (k == Bass ? zz * .35 : .08 + zz * .75, c, z);
            const double d = drv[k].v; if (d > .002) { const float kk = (float) (1 + d * 24), nn = 1 / std::tanh (kk) / (float) (1 + d * 1.1), w = (float) std::min (1.0, d / .04); auto sh = [&] (float x) { return std::tanh (kk * std::clamp (x, -1.f, 1.f)) * nn; };
                for (int i = 0; i < n; ++i) { const float u0 = os[(size_t) k][0].run (b[i] * 2), u1 = os[(size_t) k][0].run (0.f); os[(size_t) k][1].run (sh (u0)); const float y = os[(size_t) k][1].run (sh (u1)); b[i] += (y - b[i]) * w; } }
            const double x = (pan[k].v + 1) * pi / 4; const float l = (float) (lev[k].v * std::cos (x)), r = (float) (lev[k].v * std::sin (x)), e = (float) sEc[k].v, h = (float) sHa[k].v; float* al = auxOn[k] ? out[2 + k * 2] : nullptr; float* ar = auxOn[k] ? out[3 + k * 2] : nullptr; const float vol = (float) gVol.v;
            for (int i = 0; i < n; ++i)
            {
                wave[(size_t) k][(size_t) ((wp + i) & 511)] = b[i] * (float) lev[k].v; const float L = b[i] * l, R = b[i] * r; sE[0][i] += L * e; sE[1][i] += R * e; sH[0][i] += L * h; sH[1][i] += R * h; sC[i] += (L + R) * .5f;
                if (al && ar) { al[o + i] = L * vol; ar[o + i] = R * vol; } else { bus[0][i] += L; bus[1][i] += R; }
            }
        }
        wp = (wp + n) & 511; const float ge = (float) gEcho.v, fb = (float) gFb.v, gh = (float) gHall.v, gc = (float) gCho.v, vol = (float) gVol.v; const double beat = 60 / bpmNow, pl = std::cos (pi * .05), pr = std::sin (pi * .05);
        for (int i = 0; i < n; ++i)
        {
            float y[2] { bus[0][i], bus[1][i] };
            for (int q = 0; q < 2; ++q) { const float w = eLp.run (q, echo[q].read (gTime.v)); echo[q].push (eHp.run (q, sE[q][i] * ge) + w * fb); y[q] += w; }
            float hl, hr; hall.run (sH[0][i] * gh, sH[1][i] * gh, hl, hr); y[0] += hl; y[1] += hr;
            static const double lf[] { .31, .23, .7, 5.3 }; for (int j = 0; j < 4; ++j) { lfo[j] += lf[j] / sr; if (lfo[j] >= 1) lfo[j] -= 1; }
            cho.push (sC[i] * gc); const float c1 = cho.read ((.013 + .003 * T.sine (lfo[0])) * sr), c2 = cho.read ((.021 + .003 * T.sine (lfo[1])) * sr); y[0] += (float) (c1 * pl + c2 * pr); y[1] += (float) (c1 * pr + c2 * pl);
            if (pumpIn >= 0 && o + i >= pumpIn) { pumpIn = -1; pumpT = 0; }
            if (pumpT >= 0) { const double lo = 1 - F[Pump] * .85, t = pumpT, u = beat * .72; const float g = (float) (t < .012 ? 1 + (lo - 1) * t / .012 : t < u ? lo + (1 - lo) * (t - .012) / (u - .012) : 1); y[0] *= g; y[1] *= g; pumpT = t < u ? t + 1 / sr : -1; }
            const double td = (.012 + gTp.v * (.0022 * T.sine (lfo[2]) + .00022 * T.sine (lfo[3]))) * sr; const float nz = crack[crackP] * (float) gNoise.v; if (++crackP >= crack.size()) crackP = 0;
            if (kickIn >= 0 && o + i >= kickIn) { kickIn = -1; kickT = 0; kickPh = 0; }
            float kk = 0; if (kickT >= 0) { const double f = 46 * std::pow (170.0 / 46, std::max (0.0, 1 - kickT / .09)); kickPh += f / sr; kickPh -= std::floor (kickPh); kk = (float) (T.sine (kickPh) * .75 * std::pow (.001 / .75, kickT / .32)); kickT += 1 / sr; if (kickT > .34) kickT = -1; }
            double pk = 0; for (int q = 0; q < 2; ++q) { tape[q].push (y[q]); y[q] = (shelf.run (q, tape[q].read (td) + nz) + kk) * vol; pk = std::max (pk, (double) std::abs (y[q])); }
            env = pk > env ? env + (pk - env) * (1 - std::exp (-1 / (.002 * sr))) : env + (pk - env) * (1 - std::exp (-1 / (.12 * sr)));
            const double db = 20 * std::log10 (env + 1e-9), ov = db + 8, kn = 10; const double red = ov <= -kn / 2 ? 0 : ov < kn / 2 ? (ov + kn / 2) * (ov + kn / 2) / (2 * kn) * .9375 : ov * .9375; const float g = (float) std::pow (10, (-red + 1.5) / 20) * .84f;
            for (int q = 0; q < 2; ++q) { const float x = y[q] * g, ax = std::abs (x); if (out[q]) out[q][o + i] = ax < .6f ? x : std::copysign (.6f + .35f * std::tanh ((ax - .6f) / .35f), x); }
        }
        if (kickIn >= 0 && kickIn < o + n) kickIn = -1;
    }
};
}
