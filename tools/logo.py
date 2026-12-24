import math
def arc(a0,a1,r=14,cx=16,cy=14,dx=0,dy=0):
    p=lambda a:(cx+dx+r*math.cos(math.radians(a)),cy+dy+r*math.sin(math.radians(a)))
    x,y=p(a0);u,v=p(a1);return f"M{x:.2f} {y:.2f}A{r} {r} 0 0 1 {u:.2f} {v:.2f}"
g=13
Q=[arc(180+g,270-g),arc(270+g,382),arc(68,180-g),'M17.5 15.5L29 27']
L=[("M0 0V28H15V0",24),("M0 0V17H16M11.5 6V28",25),("M0 28V0H15V15H0M9.3 17.6L14.6 26.4",24.5),("M0 0H17M8.5 0V28",25.5),("M0 0H14V28H0M4 14H14",23),("M0 0H17M8.5 0V28",26),("M0 0H17M8.5 0V28",18)]
def mark(cols): return ''.join(f'<path class="q{i}" d="{d}" stroke="{c}"/>' for i,(d,c) in enumerate(zip(Q,cols)))
def word(col):
    x=43;o=''
    for d,w in L: o+=f'<path pathLength="1" transform="translate({x} 0)" d="{d}"/>';x+=w
    return f'<g stroke="{col}" stroke-linecap="square">{o}</g>',x
C=['#f2c14b','#7aa7ff','#4fe0b0','#ff6a3d']
def full(cols,col,extra=''):
    w,x=word(col);return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -5 {x+8:.0f} 42" fill="none" stroke-width="5" {extra}>{mark(cols)}{w}</svg>'
if __name__=='__main__':
    open('logo/QU4RT3TT-Logo-hell.svg','w').write(full(C,'#f1f2ee'))
    open('logo/QU4RT3TT-Logo-dunkel.svg','w').write(full(C,'#121314'))
    open('logo/QU4RT3TT-Icon.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#121314"/><g fill="none" stroke-width="5" transform="translate(13.5 15) scale(1.05)">{mark(C)}</g></svg>')
    open('src/inline.svg','w').write(full(C,'currentColor','role="img" aria-label="QU4RT3TT" id="logo"'))
