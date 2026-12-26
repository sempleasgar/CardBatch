const fs = require('fs'), vm = require('vm'), assert = require('assert').strict;
const load = name => fs.readFileSync(__dirname+'/'+name,'utf8').replace(/^#target.*$/m,'');
const run = new vm.Script(load('CardBatch.jsx'));
new vm.Script(load('DemoCard.jsx'));
const sample = load('staff-example.csv');
function test(csv=sample, change=()=>{}, fail=false) {
  const saved=[], alerts=[];
  const layers=['Name','Phone','Designation','Email'].map(name=>({name,visible:true,kind:1,textItem:{contents:'original'}}));
  change(layers);
  let closed=0;
  const doc={layers:[{typename:'LayerSet',visible:true,layers}], duplicate(){
    return {layers:JSON.parse(JSON.stringify(this.layers)),flatten(){this.flat=true},
      saveAs(f,opt){if(fail && saved.length===1 && f.path.endsWith('.pdf'))throw Error('PDF error');
        saved.push([f.path,this.layers[0].layers.map(l=>l.textItem.contents),!!this.flat,opt.layers])},
      close(){closed++}};
  }};
  class File {constructor(path){this.path=path} static openDialog(){return new File()} open(){return true} read(){return csv} close(){} write(){}}
  class Folder {constructor(fullName){this.fullName=fullName}static selectDialog(){return new Folder('/out')}create(){return true}}
  const app={activeDocument:doc,displayDialogs:1,documents:[doc]};
  run.runInNewContext({app,File,Folder,alert:x=>alerts.push(x),confirm:()=>true,LayerKind:{TEXT:1},
    DialogModes:{NO:0},Extension:{},SaveOptions:{},PhotoshopSaveOptions:class{},PDFSaveOptions:class{}});
  assert.equal(app.activeDocument,doc); assert.equal(app.displayDialogs,1);
  assert(layers.every(l=>l.textItem.contents==='original'));
  return {saved,msg:alerts.join(''),closed};
}
const a=test();assert.equal(a.saved.length,4);assert.equal(a.closed,2);
assert.equal(a.saved[0][1][2],'Manager, Operations');assert(a.saved[0][3]);assert(a.saved[1][2]);
assert.match(a.msg,/2\/2/);
const b=test('\uFEFFEmail,Phone,Name,Designation\r\na@x.co,001,"A/B","Lead ""UX"""\r\n');
assert.equal(b.saved[0][1][1],'001');assert.equal(b.saved[0][1][2],'Lead "UX"');assert.match(b.saved[0][0],/01-A_B/);
assert.match(test(sample.replace('Sam Sample','Alex Demo')).saved[2][0],/02-Alex Demo/);
assert.match(test(sample.replace('alex@example.com','bad')).msg,/email/);
assert.match(test(sample+'"').msg,/Unclosed/);
assert.match(test(sample,l=>l.pop()).msg,/Missing/);
assert.match(test(sample,l=>l.push(l[0])).msg,/Duplicate/);
assert.match(test(sample,l=>l[0].visible=false).msg,/visible/);
assert.match(test(sample,undefined,true).msg,/1\/2.*[\s\S]*PDF error/);
const dozen=test(sample.split('\n')[0]+'\n'+(sample.split('\n')[1]+'\n').repeat(12));
assert.equal(dozen.saved.length,24); assert.equal(dozen.closed,12);
console.log('Mock batch checks passed, including 12 cards and PDF failure recovery.');
