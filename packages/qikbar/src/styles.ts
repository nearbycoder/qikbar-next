/**
 * The look of the bar. Eight custom properties decide everything; the rest is mixed from them.
 * `!important` on `:host` beats the page's own `!important` rules, so no page style reaches the bar.
 */
export const css = /* css */ `
:host{
all:initial!important;
display:contents!important;
color-scheme:var(--qik-mode,light dark)!important;
--a:var(--qik-accent,light-dark(#c8142f,#ea2c45));
--o:var(--qik-on-accent,oklch(from var(--a) clamp(.145,(.6 - l)*99,1) 0 0));
--b:var(--qik-bg,light-dark(#fff,#161413));
--f:var(--qik-fg,light-dark(#0f0d0d,#f2f2f2));
--d:var(--qik-danger,light-dark(#c02027,#ff8086));
--c:min(var(--qik-radius,3px)*.6,8px);
--m:color-mix(in srgb,currentColor 72%,transparent);
--e:color-mix(in srgb,var(--f) 14%,transparent);
--g:1px solid color-mix(in srgb,var(--f) 24%,var(--b))
}
:host([hidden]){display:none!important}
*{box-sizing:border-box;margin:0;padding:0}
[hidden]{display:none!important}
button,input,select,textarea{font:inherit;color:inherit;background:none;border:0;border-radius:0;min-width:0}
button{cursor:pointer;white-space:nowrap}
:focus{outline:0}
.d,.q,.a,.o,.n{
font:15px/1.4 var(--qik-font,system-ui,sans-serif);
color:var(--f);
background:var(--b);
border:var(--g);
border-radius:var(--qik-radius,3px)
}
.d,.q,.a,.o[popover]{box-shadow:0 12px 32px #0a0a0a2e}
.d{
flex-direction:column;
position:fixed;
inset:min(14vh,140px) 0 auto;
margin:0 auto;
width:min(var(--qik-width,640px),100vw - 24px);
max-width:none;
max-height:min(560px,var(--v,100dvh) - min(14vh,140px) - 12px);
overflow:hidden
}
.d[open]{display:flex}
dialog:modal{animation:i .12s ease-out}
@keyframes i{from{opacity:0;transform:translateY(-6px)}}
dialog::backdrop{background:#0a0a0a66}
.d.in{position:relative;inset:0;width:100%;max-height:560px;box-shadow:none;z-index:0}
header{display:flex;align-items:center;gap:12px;height:56px;flex:none;padding:0 16px;border-bottom:1px solid var(--e);position:relative}
header>input{flex:1;min-width:40%;height:100%;font-size:17px;caret-color:light-dark(var(--f),var(--a))}
::placeholder{color:var(--m);opacity:1}
header>button{flex:none;padding:6px 8px;margin:0 -8px;border-radius:var(--c);color:var(--m)}
.c{white-space:nowrap;font-weight:600}
.w::after{content:"";position:absolute;inset:auto 0 -1px;height:2px;background:var(--a);animation:w 1s infinite}
@keyframes w{from{translate:-100%}to{translate:100%}}
section,.f{flex:auto;min-height:0;display:flex}
section{flex-direction:column}
.l{flex:auto;overflow:auto;overscroll-behavior:contain;max-height:440px;scrollbar-width:thin;scrollbar-color:var(--e) transparent}
.l,.l>div{position:relative}
.h{position:absolute;inset-inline:16px;height:32px;padding-top:11px;font-size:12px;font-weight:600;color:var(--m)}
.r{position:absolute;inset-inline:0;height:var(--r);display:flex;align-items:center;gap:12px;padding:0 16px;cursor:default;white-space:nowrap;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
/* On the accent there is no room for a second tone: many accents barely carry full ink. */
.r[aria-selected=true],button:focus-visible,a:focus-visible{background:var(--a);color:var(--o);--m:currentColor}
.r b{font-weight:750;text-decoration:underline 1.5px;text-underline-offset:3px}
.t,.s,.c,footer div,footer button{overflow:hidden;text-overflow:ellipsis}
.s{color:var(--m);flex:0 9999 auto}
.e{margin-inline-start:auto;flex:none;display:flex;align-items:center;gap:10px;font-size:13px;color:var(--m);font-variant-numeric:tabular-nums}
.i{flex:none;display:grid;place-items:center;width:18px;height:18px;font-size:16px;line-height:1;object-fit:contain}
svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
.e .i{width:14px;height:14px}
.z{padding:28px 16px;text-align:center;color:var(--m);width:100%;overflow-wrap:anywhere}
footer{display:flex;align-items:center;gap:4px;height:40px;flex:none;padding:0 8px 0 16px;border-top:1px solid var(--e);font-size:13px;color:var(--m)}
footer>div{flex:1;white-space:nowrap}
footer button{padding:5px 8px;border-radius:var(--c);color:var(--f)}
footer>span{display:flex;min-width:0}
footer.no:not(.to){display:none}
@media(max-height:300px){footer:not(.to){display:none}}
button>span{color:var(--m);margin-inline-start:6px;display:inline-block}
.t,.s,.e span,button>span{unicode-bidi:plaintext}
@media(hover:hover){button:hover{color:var(--f)}}
.u{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
@media(pointer:coarse){
/* Safari zooms in on fields with smaller text. */
input,select,textarea{font-size:16px!important}
.d:not(.in){inset:12px 0 auto;max-height:calc(var(--v,100dvh) - 24px)}
.l{max-height:none}
footer{height:48px}
footer button{padding:10px}
button>span{display:none}
}
@media(prefers-reduced-motion){*,.w::after{animation:none!important}}
`
