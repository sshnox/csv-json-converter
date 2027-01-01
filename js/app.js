'use strict';
const $ = id=>document.getElementById(id);
const input = $('input');
const example = 'id,city,region,active\n001,Lahore,Punjab,true\n002,Karachi,Sindh,true\n003,Quetta,Balochistan,false';
let result, table=false, mapping=[], timer, fileVersion=0, base='converted';
const reverse = ()=>$('direction').value==='reverse';
const el = (tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
function invalidate(message='Converting…'){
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
    result=CsvConverter.convert(input.value,{
      reverse:back,delimiter:$('delimiter').value,format:$('format').value,indent:$('indent').value,
      header:$('header').checked,autoTypes:$('types').checked,nullEmpty:$('nulls').checked,
      names:mapping.map(m=>m.rename.value),textColumns:mapping.filter(m=>m.text.checked).map(m=>m.name)
    });
    if(!back && !mapping.length) buildColumns(result.original);
    render();
    $('save').disabled=$('copy').disabled=$('view').disabled=false;
  }catch(e){
    invalidate('Conversion stopped');
    $('preview').className='error';
    $('preview').textContent=e.message;
  }
}
function render(){
  if(!result) return;
  const {json,headers,records,rows,cols}=result;
  const preview=$('preview');
  $('view').textContent=table?'Raw':'Table';
  $('status').textContent=rows+' rows · '+cols+' columns · '+new Blob([json]).size.toLocaleString()+' bytes';
  if(!table){preview.textContent=json.slice(0,60000)+(json.length>60000?'\n…':'');return;}
  const grid=el('table');
  function line(values,tag){
    const tr=el('tr');
    for(const v of values) tr.append(el(tag,String(v ?? '—').slice(0,500)));
    grid.append(tr);
  }
  const columns=headers.slice(0,100);
  line(columns,'th');
  for(const record of records.slice(0,100)) line(columns.map(h=>Object.hasOwn(record,h)?record[h]:null),'td');
  preview.replaceChildren(grid);
  $('status').textContent+=' · First 100 columns, 500 characters per cell';
}
function load(text,name='converted'){
  fileVersion++;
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
document.ondragover=e=>e.preventDefault();
document.ondrop=e=>{e.preventDefault();openFile(e.dataTransfer.files[0]);};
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
load(example);
