
const q=document.getElementById('q'),e=document.getElementById('e'),j=document.getElementById('j');
function filter(){let n=0;document.querySelectorAll('.hero').forEach(a=>{a.hidden=!!((e.value&&a.dataset.e!==e.value)||(j.value&&a.dataset.job!==j.value)||!a.textContent.toLowerCase().includes(q.value.trim().toLowerCase()));if(!a.hidden)n++});document.getElementById('found').textContent=n?n+' คน':'ไม่พบวีรชน'}
[q,e,j].forEach(x=>x.addEventListener('input',filter));
