// QU4RT3TT – Musiklogik: Harmonie, Zusammenspiel, Makros, Bogen.
// Entspricht 1:1 der Funktion events() in ui/src/core.js; tests/ vergleicht beide Note für Note.
#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace qt
{
enum { Bass, Chord, Phrase, Melody, NP };
enum { Analog, FM, Glas, Chor, Zupf };
enum { SP, NA, DI, DR };
enum { Echo, Hall, Chorus, Pump, Tape, Bright, Swing, Human, Vol, NFX };

struct Note { int d = 0; double l = 0; };                 // l <= 0: Pause
struct Part { int eng = 0, oct = 0, mo = 0; bool mute = false; double cut = .5, res = .1, att = 0, rel = .3, wide = .1, col = .2, drive = 0, sus = .8, x = 0, z = .3, glide = 0, strum = 0; };
struct State
{
    int root = 9; int scale[7] { 0, 2, 3, 5, 7, 8, 10 }; double bpm = 104;
    int colN = 3; int col[8] { 0, 2, 4 }; bool offen = false, latch = true, kick = false, lean = true, link = true, arc = false;
    int prog[8] { 0, 5, 2, 6, -1, -1, -1, -1 }; Part parts[NP]; Note phrase[32], melody[32];
    int chN[7] {}; int ch[7][8] {}; bool flip[7] {}; double macro[4] { .5, .5, .5, .5 }; double fx[NFX] { .35, .45, .25, .2, .12, .7, .1, .25, .75 };
};
struct Mac { double sp = .5, na = .5, di = .5, dr = .5; int ab = -1; bool kick = false; int mask = 0; }; // mask 0 = alle
struct Ev { int k; int m; double l, v, o; };
struct Events { std::array<Ev, 40> e; int n = 0; };

struct Hit { double s, l; int d; };
struct Motion { char kind; int n; Hit h[12]; };           // kind 0 = Muster, sonst s g u d z
inline const Motion& bassMotion (int i)
{
    static const Motion m[] { { 's', 0, {} }, { 0, 8, { { 0, 1.6, 0 }, { 2, 1.6, 0 }, { 4, 1.6, 0 }, { 6, 1.6, 0 }, { 8, 1.6, 0 }, { 10, 1.6, 0 }, { 12, 1.6, 0 }, { 14, 1.6, 0 } } },
        { 0, 8, { { 0, 1.6, 0 }, { 2, 1.4, 7 }, { 4, 1.6, 0 }, { 6, 1.4, 7 }, { 8, 1.6, 0 }, { 10, 1.4, 7 }, { 12, 1.6, 0 }, { 14, 1.4, 7 } } },
        { 0, 5, { { 0, 2.6, 0 }, { 3, 2.6, 0 }, { 6, 3, 0 }, { 10, 1.6, 4 }, { 12, 3, 0 } } },
        { 0, 12, { { 0, 1.5, 0 }, { 2, .8, 0 }, { 3, .8, 0 }, { 4, 1.5, 0 }, { 6, .8, 0 }, { 7, .8, 0 }, { 8, 1.5, 0 }, { 10, .8, 0 }, { 11, .8, 0 }, { 12, 1.5, 0 }, { 14, .8, 0 }, { 15, .8, 0 } } } };
    return m[std::clamp (i, 0, 4)];
}
inline const Motion& chordMotion (int i)                  // d: Anschlagsrichtung der Gitarre
{
    static const Motion m[] { { 's', 0, {} }, { 'g', 0, {} }, { 0, 5, { { 0, 1.5, 0 }, { 3, 1.5, 0 }, { 6, 1.5, 0 }, { 10, 1.5, 0 }, { 12, 2, 0 } } },
        { 0, 8, { { 0, 1.2, 0 }, { 2, 1.2, 0 }, { 4, 1.2, 0 }, { 6, 1.2, 0 }, { 8, 1.2, 0 }, { 10, 1.2, 0 }, { 12, 1.2, 0 }, { 14, 1.2, 0 } } },
        { 0, 4, { { 2, 1.4, 0 }, { 6, 1.4, 0 }, { 10, 1.4, 0 }, { 14, 1.4, 0 } } },
        { 0, 6, { { 0, 2.8, 1 }, { 3, 2.6, 1 }, { 6, 1.8, -1 }, { 8, 2.6, 1 }, { 11, 1.6, -1 }, { 14, 1.6, -1 } } }, { 'u', 0, {} }, { 'd', 0, {} }, { 'z', 0, {} } };
    return m[std::clamp (i, 0, 8)];
}

inline int mod (int a, int b) { return ((a % b) + b) % b; }
inline int fdiv (int a, int b) { return (a - mod (a, b)) / b; }
inline int wrap12 (int n, int lo) { return lo + mod (n - lo, 12); }
inline double hsh (int i) { const double x = std::sin (i * 127.1 + 11.7) * 43758.5; return x - std::floor (x); }
inline double rank16 (int s) { return s == 0 ? 0 : s == 8 ? .15 : s % 4 == 0 ? .32 : s % 2 == 0 ? .6 : .85; }

struct Music
{
    const State& S; const Mac& M;
    int sn (int d) const { return S.root + 12 * fdiv (d, 7) + S.scale[mod (d, 7)]; }
    int third (int d) const { return sn (d + 2) - sn (d); }
    int flipBy (int d) const { return S.flip[d] ? (third (d) == 3 ? 1 : -1) : 0; }
    bool linked (int a, int b) const { if (! S.link) return false; auto& p = S.parts[a]; auto& q = S.parts[b]; return ! p.mute && ! q.mute && std::hypot ((p.x - q.x) * 5, (p.z - q.z) * 6) < 2.3; }

    int chordNotes (int deg, int* out) const
    {
        if (S.chN[deg] > 0) { const int b = wrap12 (sn (deg), 50); for (int i = 0; i < S.chN[deg]; ++i) out[i] = b + sn (deg + S.ch[deg][i]) - sn (deg); return S.chN[deg]; }
        int off[10], n = S.colN; std::copy (S.col, S.col + n, off);
        auto has = [&] (int v) { return std::find (off, off + n, v) != off + n; };
        if (M.sp > .66 && ! has (6)) off[n++] = 6;
        if (M.sp > .86 && ! has (8)) off[n++] = 8;
        for (int i = 0; i < n; ++i) out[i] = wrap12 (sn (deg + off[i]), 55);
        std::sort (out, out + n); n = (int) (std::unique (out, out + n) - out);
        if (S.offen && n > 1) out[1] += 12;
        return n;
    }
    int leanTo (int d, int deg) const { int best = d, bd = 9; for (int q = d - 2; q <= d + 2; ++q) { const int r = mod (q - deg, 7); if ((r == 0 || r == 2 || r == 4) && std::abs (q - d) < bd) { bd = std::abs (q - d); best = q; } } return best; }
    int nearSet (int d, const int* set, int n) const { for (int g = 0; g < 4; ++g) for (int q : { d - g, d + g }) for (int i = 0; i < n; ++i) if (mod (set[i], 7) == mod (q, 7)) return q; return d; }
    bool plays (int k) const { return M.mask == 0 || (M.mask >> k & 1); }

    static Mac mac (const State& S, int ab)
    {
        Mac o; o.ab = ab; const double* m = S.macro;
        if (ab < 0) { o.sp = m[SP]; o.na = m[NA]; o.di = m[DI]; o.dr = m[DR]; return o; }
        const int i = ab >> 3; const double t = (ab % 8) / 7.0; auto L = [t] (double a, double b) { return a + (b - a) * t; };
        const double c[4][4] { { L (.38, .48), L (.25, .5), L (.2, .42), .45 }, { L (.55, .95), L (.5, .62), L (.5, .85), L (.5, .65) }, { .6, .72, .8, .6 }, { L (.5, .32), L (.5, .1), L (.55, .15), L (.5, .42) } };
        double r[4]; for (int k = 0; k < 4; ++k) r[k] = std::clamp (c[i][k] + m[k] - .5, 0.0, 1.0);
        o.sp = r[SP]; o.na = r[NA]; o.di = r[DI]; o.dr = r[DR]; o.kick = i == 2;
        o.mask = ab < 4 ? 1 << Chord | 1 << Phrase : ab < 8 ? 1 << Chord | 1 << Phrase | 1 << Bass : ab == 15 ? 1 << Melody : ab > 27 ? 1 << Chord | 1 << Melody : 0; return o;
    }

    void events (int step, int deg, bool fresh, Events& ev) const
    {
        ev.n = 0; const int s16 = step % 16, rest = 16 - s16; const double di = M.di; const bool keep = di >= .5 || rank16 (s16) <= di * 1.9 + .02; const double extra = di > .5 ? (di - .5) * 2 : 0;
        const int fl = flipBy (deg), fp = mod (sn (deg + 2), 12);
        auto add = [&] (int k, int m, double l, double v, double o = 0) { if (! plays (k) || ev.n >= (int) ev.e.size()) return; if (fl != 0 && mod (m, 12) == fp) m += fl; ev.e[(size_t) ev.n++] = { k, m + 12 * S.parts[k].oct, l, v, o }; };
        auto find = [s16] (const Motion& m) -> const Hit* { for (int i = 0; i < m.n; ++i) if ((int) m.h[i].s == s16) return &m.h[i]; return nullptr; };

        const Motion& bm = bassMotion (S.parts[Bass].mo); const int bd = M.sp > .8 ? 0 : deg, br = wrap12 (sn (bd), 33); const Hit* bh = find (bm); const Note& me = S.melody[step];
        if (! bh && bm.kind != 's' && linked (Bass, Melody) && s16 >= 10 && me.l > 0) add (Bass, br + (s16 % 4 ? sn (bd + 4) - sn (bd) : 12), 1.2, .75);
        else if (bm.kind == 's') { if (fresh || s16 == 0) add (Bass, br, rest - .1, .9); }
        else if (bh && keep) add (Bass, br + sn (bd + bh->d) - sn (bd), bh->l, s16 % 4 ? .75 : .95);
        else if (! bh && s16 % 2 && hsh (step) < extra * .45) add (Bass, br + 12, .6, .45);

        int cn[12]; const int nc = chordNotes (deg, cn); const Motion& cm = chordMotion (S.parts[Chord].mo); const double st = S.parts[Chord].strum * .055;
        auto hit = [&] (double l, double v, int dir, double mn) { for (int i = 0; i < nc; ++i) add (Chord, cn[i], l, v, (dir > 0 ? i : nc - 1 - i) * std::max (st, mn)); };
        if (linked (Bass, Chord) && bm.kind != 's') { if (bh && keep) hit (bh->l, s16 % 4 ? .65 : .8, 1, 0); }
        else if (cm.kind == 's' || cm.kind == 'g') { if (fresh || s16 == 0) hit (rest - .1, .7, 1, cm.kind == 'g' ? .035 : 0); }
        else if (cm.kind)
        {
            const bool d16 = di > .62;
            if ((d16 || step % 2 == 0) && keep)
            { const int i = d16 ? step : step / 2, n = nc + 1, z = 2 * n - 2, q = i % z, ix = cm.kind == 'u' ? i % n : cm.kind == 'd' ? n - 1 - i % n : q < n ? q : z - q; cn[nc] = cn[0] + 12; add (Chord, cn[ix], d16 ? .9 : 1.7, s16 % 4 ? .65 : .85); }
        }
        else if (auto* h = find (cm)) { if (keep) hit (h->l, s16 % 4 ? .6 : .78, h->d ? h->d : 1, h->d ? .014 : 0); }

        const int pd = deg > 3 ? deg - 7 : deg; const bool tint = linked (Chord, Phrase); const int* set = S.chN[deg] > 0 ? S.ch[deg] : S.col; const int ns = S.chN[deg] > 0 ? S.chN[deg] : S.colN;
        auto pv = [&] (int q) { return 60 + sn (pd + (tint ? nearSet (q, set, ns) : q)); };
        const bool singing = me.l > 0 || S.melody[(step + 31) % 32].l > 0, quiet = linked (Phrase, Melody) && singing && plays (Melody);
        if (! quiet)
        {
            const double ac = linked (Bass, Phrase) ? ((bh || (bm.kind == 's' && s16 == 0)) ? .98 : .38) : step % 4 ? .6 : .8; const Note& ph = S.phrase[step];
            if (ph.l > 0) { if (keep) add (Phrase, pv (ph.d), ph.l, ac); }
            else { const Note& b = S.phrase[(step + 31) % 32]; if (b.l > 0 && hsh (step + 40) < extra * .7) add (Phrase, pv (b.d + 7), .8, ac * .6); }
        }
        if (me.l > 0 && (keep || M.mask == 1 << Melody))
        {
            const int d = S.lean && step % 4 == 0 ? leanTo (me.d, deg) : me.d; const double v = step % 4 ? .75 : .9; add (Melody, 60 + sn (d), me.l, v);
            if (linked (Chord, Melody)) { int q = d - 2; for (;;) { const int r = mod (q - deg, 7); if (r == 0 || r == 2 || r == 4) break; --q; } add (Melody, 60 + sn (q), me.l, v * .7); }
        }
    }
};
}
