import {execFileSync} from 'child_process';
const [file, a, b] = process.argv.slice(2);
const buf = execFileSync('ffmpeg',['-v','error','-ss',a,'-to',b,'-i',file,'-ac','1','-ar','16000','-af','highpass=f=80','-f','s16le','-'],{maxBuffer:1e8});
const s = new Int16Array(buf.buffer, buf.byteOffset, buf.length/2);
const W=320; let out=[];
for(let i=0;i+W<=s.length;i+=W){let e=0;for(let j=0;j<W;j++)e+=(s[i+j]/32768)**2;const db=10*Math.log10(e/W+1e-12);out.push((+a+i/16000).toFixed(2)+':'+Math.round(db));}
console.log(out.join(' '));
