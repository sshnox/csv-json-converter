'use strict';
const $ = id=>document.getElementById(id);
const input = $('input');
const example = 'id,city,region,active\n001,Lahore,Punjab,true\n002,Karachi,Sindh,true\n003,Quetta,Balochistan,false';
let result, table=false, mapping=[], timer, fileVersion=0, base='converted';
const reverse = ()=>$('direction').value==='reverse';
const el = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
let worker, elapsed;
const prefs=['theme','delimiter','format','indent','header','types','nulls'];
function remember(){
  try{
    localStorage.setItem('converter-v2',JSON.stringify(Object.fromEntries(prefs.map(id=>
      [id,$(id).type==='checkbox'?$(id).checked:$(id).value]))));
  }catch{}
}
function invalidate(message='Converting…'){
  worker?.terminate();
  worker=null;
  $('search').hidden=true;
  clearTimeout(timer);
  result=null;
  $('preview').replaceChildren();
  $('status').textContent=message;
  $('save').disabled=$('copy').disabled=$('view').disabled=true;
}
function resetColumns(){
  mapping=[];
  $('mapping').replaceChildren();
}
function buildColumns(names){
  resetColumns();
  mapping=names.map(name=>{
    const row=el('div'), label=el('label',name), rename=el('input'), text=el('input'), flag=el('label','Text');
    rename.type='text'; rename.value=name; text.type='checkbox';
    rename.onchange=text.onchange=run;
    label.append(rename);flag.prepend(text);row.append(label,flag);$('mapping').append(row);
    return {name,rename,text};
  });
}
function run(){
  invalidate('');
  const back=reverse();
  $('source').textContent=back?'JSON input':'CSV input';
  $('target').textContent=back?'CSV output':'JSON output';
  for(const id of ['header','types','nulls','format','indent']) $(id).disabled=back;
  $('columns').hidden=back;
  $('preview').className='';
  if(!input.value.trim()){ $('status').textContent='Waiting for input'; return; }
  try{
    const start=performance.now();
    const options={
      reverse:back,delimiter:$('delimiter').value,format:$('format').value,indent:$('indent').value,
      header:$('header').checked,autoTypes:$('types').checked,nullEmpty:$('nulls').checked,
      names:mapping.map(m=>m.rename.value),textColumns:mapping.filter(m=>m.text.checked).map(m=>m.name)
    };
    function accept(data){
      result=data;
      elapsed=Math.round(performance.now()-start);
      if(!back && !mapping.length) buildColumns(result.original);
      render();
      $('save').disabled=$('copy').disabled=$('view').disabled=false;
    }
    if(input.value.length<100000) return accept(CsvConverter.convert(input.value,options));
    const source=installConverter.toString()+';installConverter(self);onmessage='+processInput.toString();
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    worker=new Worker(url);setTimeout(()=>URL.revokeObjectURL(url),10000);
    const active=worker;
    $('status').textContent='Converting in background…';
    active.onmessage=({data})=>{
      if(active!==worker) return;
      active.terminate();worker=null;
      if(data.error) fail(data.error);
      else accept(data);
    };
    active.onerror=()=>{if(worker===active) fail('Background conversion failed. Try a smaller file.');};
    active.postMessage([input.value,options]);
  }catch(e){fail(e.message);}
}
function processInput({data}){
  try{postMessage(CsvConverter.convert(...data));}
  catch(e){postMessage({error:e.message});}
}
function fail(message){
  invalidate('Conversion stopped');
  $('preview').className='error';
  $('preview').textContent=message;
}
function highlight(node,source){
  const parts=document.createDocumentFragment();
  const tokens= /"(?:[^"\\]|\\.)*"|true|false|null|-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
  let pos=0;
  for(const m of source.matchAll(tokens)){
    parts.append(source.slice(pos,m.index));
    pos=m.index+m[0].length;
    const span=el('span',m[0]);
    span.className=source[pos]===':'?'key':m[0][0]==='"'?'str':'literal';
    parts.append(span);
  }
  parts.append(source.slice(pos));
  node.replaceChildren(parts);
}
function render(){
  if(!result) return;
  const {json,headers,records,rows,cols}=result;
  const preview=$('preview');
  $('view').textContent=table?'Raw':'Table';
  $('status').textContent=rows+' rows · '+cols+' columns · '+new Blob([json]).size.toLocaleString()+' bytes';
  $('status').textContent+=' · '+elapsed+' ms';
  $('search').hidden=!table;
  if(!table){
    const part=json.slice(0,60000)+(json.length>60000?'\n…':'');
    if(reverse()) preview.textContent=part;
    else highlight(preview,part);
    return;
  }
  const grid=el('table');
  function line(values,tag){
    const tr=el('tr');
    for(const v of values) tr.append(el(tag,String(v ?? '—').slice(0,500)));
    grid.append(tr);
  }
  const columns=headers.slice(0,100);
  line(columns,'th');
  const query=$('search').value.trim().toLowerCase();
  let count=0;
  for(const record of records){
    if(query && !Object.values(record).some(v=>String(v).toLowerCase().includes(query))) continue;
    if(count++<100) line(columns.map(h=>Object.hasOwn(record,h)?record[h]:null),'td');
    if(!query && count===100) break;
  }
  if(query) $('status').textContent=count+' matches · Preview only · Download includes all rows';
  preview.replaceChildren(grid);
  $('status').textContent+=' · First 100 columns, 500 characters per cell';
}
function load(text,name='converted'){
  fileVersion++;
  $('search').value='';
  base=name;
  input.value=text;
  resetColumns();run();
}
async function openFile(file){
  if(!file) return;
  const version=++fileVersion;
  invalidate('Reading…');
  try{
    if(file.size>52428800) throw Error('File exceeds 50 MB');
    const data=await file.text();
    if(version!==fileVersion) return;
    $('direction').value=/\.json$/i.test(file.name)?'reverse':'forward';
    load(data,file.name.replace(/\.[^.]+$/,''));
  }catch(e){if(version===fileVersion) invalidate(e.message);}
}
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{openFile(e.target.files[0]);e.target.value='';};
document.ondragover=e=>{e.preventDefault();input.classList.add('drag');};
document.ondragleave=e=>{if(!e.relatedTarget)input.classList.remove('drag');};
document.ondrop=e=>{input.classList.remove("drag");e.preventDefault();openFile(e.dataTransfer.files[0]);};
input.oninput=()=>{
  fileVersion++;
  invalidate();
  resetColumns();
  timer=setTimeout(run,220);
};
for(const id of ['header','delimiter','direction']) $(id).onchange=()=>{resetColumns();run();};
for(const id of ['format','indent','types','nulls']) $(id).onchange=run;
$('view').onclick=()=>{table=!table;render();};
$('theme').onchange=e=>document.documentElement.dataset.theme=e.target.value;
$('sample').onclick=()=>{
  $('delimiter').value='auto';
  load(reverse()?CsvConverter.convert(example).json:example);
};
$('clear').onclick=()=>{load('');input.focus();};
$('copy').onclick=async()=>{
  if(!result) return;
  try{await navigator.clipboard.writeText(result.json);$('status').textContent='Copied full output';}
  catch{$('status').textContent='Clipboard unavailable. Use Download.';}
};
$('save').onclick=()=>{
  if(!result) return;
  const a=el('a');
  a.href=URL.createObjectURL(new Blob([result.json],{type:reverse()?'text/csv':'application/json'}));
  a.download=base+(reverse()?'.csv':'.json');
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
document.onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();$('save').click();}
};
$('search').oninput=render;
try{
  const settings=JSON.parse(localStorage.getItem('converter-v2')||'{}');
  for(const id of prefs){
    const node=$(id);
    if(node.type==='checkbox'){
      if(typeof settings[id]==='boolean') node.checked=settings[id];
    }else if([...node.options].some(o=>o.value===settings[id])) node.value=settings[id];
  }
}catch{}
$('theme').onchange({target:$('theme')});
for(const id of prefs) $(id).addEventListener('change',remember);
load(example);
