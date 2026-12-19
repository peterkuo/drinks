// Original frosted tumbler with a tilted waterline.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    const u=(x+.5)/n,v=(y+.5)/n,dx=Math.abs(u-.5);
    const inside=dx<.302-v*.073 && v>.165 && v<.837;
    const inner=dx<.26-v*.073 && v>.21 && v<.784;
    const wet=inner && v>.44+.19*(u-.5)+.022*Math.sin(u*12);
    const ice=(Math.abs(u-.43+(v-.49)*.28)<.073 && Math.abs(v-.49-(u-.43)*.28)<.073) ||
      (Math.abs(u-.595-(v-.57)*.34)<.058 && Math.abs(v-.57+(u-.595)*.34)<.058);
    const color=inside && !inner ? 0xefffff : inside && ice ? 0xd1f4f8 : wet ? 0x6ccce2 : 0x245762;
    data.writeUIntBE(color,y*(n*3+1)+1+x*3,3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}
