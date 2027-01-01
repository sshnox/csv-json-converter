function check(ok,message){if(!ok) throw Error(message);}
check(result.rows===3,'example');
check(document.documentElement.scrollWidth<=innerWidth,'overflow');
$('view').click();
check(document.querySelectorAll('tr').length===4,'table');
mapping[0].rename.value='code';
mapping[0].rename.onchange();
check(result.records[0].code==='001','rename');
load('id,name\n1,A\n1,B');
$('format').value='object';run();
check($('save').disabled && !result,'invalid export');
$('direction').value='reverse';$('sample').click();
check(result.json.startsWith('id,city'),'reverse');
$('clear').click();
check(!result && $('copy').disabled,'clear');
document.body.dataset.verified='yes';
