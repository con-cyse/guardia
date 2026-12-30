import {describe,it,expect} from 'vitest';
import {themes} from './tokens';
const luminance=(hex:string)=>{const rgb=hex.slice(1).match(/../g)!.map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;};
const contrast=(a:string,b:string)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
describe('semantic theme contrast',()=>{for(const [mode,t] of Object.entries(themes)) {
  for(const background of ['background','surface','subtle'] as const) for(const foreground of ['text','muted'] as const) it(`${mode} ${foreground}/${background} meets 4.5:1`,()=>expect(contrast(t[foreground],t[background])).toBeGreaterThanOrEqual(4.5));
  for(const [fg,bg] of [['primary','primarySoft'],['onPrimary','primary'],['success','successSoft'],['warning','warningSoft'],['danger','dangerSoft']] as const) it(`${mode} ${fg}/${bg} meets 4.5:1`,()=>expect(contrast(t[fg],t[bg])).toBeGreaterThanOrEqual(4.5));
  it(`${mode} primary button label is readable on its background`,()=>expect(contrast(t.onPrimary,t.primary)).toBeGreaterThanOrEqual(4.5));
  it(`${mode} focus is visible on surface`,()=>expect(contrast(t.focus,t.surface)).toBeGreaterThanOrEqual(3));
}});
