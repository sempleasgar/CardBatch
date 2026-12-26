// Run both JSX scripts against an in-memory Photoshop stand-in.
const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8').replace(/^#target.*$/m,'');
const layers=[], bars=[], saved=[], reports=[];
let points, closed=0;
const original={
 layers,
 selection:{select(p){points=p},fill(ink){bars.push({points,ink})},deselect(){}},
 artLayers:{add(){const layer={visible:true,textItem:{}};layers.push(layer);return layer}},
 duplicate(){return {layers:JSON.parse(JSON.stringify(layers)),
 saveAs(file,options){saved.push({path:file.path,layers:this.layers,flat:!!this.flat,editable:options.layers})},
 flatten(){this.flat=true},close(){closed++}}}
};
const app={preferences:{},documents:{add(w,h,dpi){
 assert.deepEqual([w,h,dpi],[1125,675,300]);this.length=1;app.activeDocument=original;return original;
}}};
const csv=read('staff-example.csv').trim().split(/\r?\n/);
for(let i=3;i<=12;i++)csv.push('Sample '+i+',Designer,000'+i+',demo'+i+'@example.com');
class File{constructor(path){this.path=path}static openDialog(){return new File()}open(){return true}read(){return csv.join('\n')}write(s){reports.push(s)}close(){}}
class Folder{constructor(p){this.fsName=this.fullName=p}static selectDialog(){return new Folder('/demo')}create(){return true}}
const host={app,Units:{},TypeUnits:{},NewDocumentMode:{},DocumentFill:{},SolidColor:class{constructor(){this.cmyk={}}},
 LayerKind:{TEXT:1},File,Folder,confirm:()=>true,alert:s=>console.error(s),DialogModes:{},PhotoshopSaveOptions:class{},PDFSaveOptions:class{},Extension:{},SaveOptions:{}};
vm.runInNewContext(read('DemoCard.jsx'),host);
const before=JSON.stringify(layers);
vm.runInNewContext(read('CardBatch.jsx'),host);
assert.equal(before,JSON.stringify(layers));assert.equal(closed,12);
assert.equal(new Set(saved.map(x=>x.path)).size,24);
assert.equal(saved.length,24);assert.match(reports[0],/12\/12/);
saved.forEach((x,i)=>{
 assert.equal(x.flat,!!(i%2));assert(x.path.endsWith(i%2?'.pdf':'.psd'));
 if(!(i%2))assert(x.editable);
 assert.equal(x.layers[0].textItem.contents,'STUDIO   /   SAMPLE');
 assert.equal(x.layers[1].textItem.contents,['Alex Demo','Sam Sample'][i>>1]||'Sample '+((i>>1)+1));
 assert.deepEqual(x.layers,saved[i^1].layers);
});
console.error('PASS: both scripts, 24 unique export requests, 12 pairs, original unchanged.');
if(process.argv.includes('--json'))console.log(JSON.stringify({bars,saved}));
