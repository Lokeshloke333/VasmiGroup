const descriptions = {
  leads:'See where each enquiry stands, automate follow-ups and track your sales pipeline.',
  billing:'Create invoices, keep stock levels up to date and review sales figures in one place.',
  shop:'Take online payments, sync inventory and give customers a dashboard for their orders.',
  builder:'Monitor construction sites, allocate resources and compare progress with the project timeline.',
  hospital:'Connect appointment scheduling, patient records and pharmacy stock across departments.',
  service:'Track tickets, coordinate field staff and review the work completed on each call.',
  chit:'Run auctions, track dividends and keep a transaction history for audits.',
  insurance:'Manage policies, process claims and organise records for compliance reviews.'
};
const form = one('#enquiry');
const productImage = one('#product-image');
const choices = all('[data-product]');
for (const button of choices) {
  const name = button.textContent;
  button.onclick = () => {
    if (button.getAttribute('aria-pressed')==='true') return;
    choices.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    const key=button.dataset.product;
    productImage.src='media/'+key+'.webp';
    productImage.alt=name+' software';
    one('.product-copy h3').textContent=name;
    one('.product-copy p').textContent=descriptions[key];
    one('#demo').dataset.service=name;
    if (!quiet.matches) {
      for(const element of [productImage,one('.product-copy')]) {
        element.animate([{opacity:.35,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:350,easing:'ease-out'});
      }
    }
  };
}

const feedback=one('#feedback');
const alternative=one('#alternative');
const submit=form.querySelector('button[type=submit]');
const serviceNames = {
  'Lead management':'Lead Management',
  'Billing software':'Billing Software',
  'E-commerce':'E-commerce Solutions',
  'Builder management':'Builder Management',
  'Hospital management':'Hospital Management',
  'Service management':'Service Management',
  'Chit funds management':'Chit Management System',
  'Insurance management':'Insurance Management'
};

for (const name of Object.keys(serviceNames)) {
  one('#product-options').append(new Option(name,name));
}
function clearFeedback(){
  feedback.textContent='';
  alternative.hidden=true;
}
form.addEventListener('input',clearFeedback);
all('[data-service]').forEach(link=>link.addEventListener('click',()=>{
  form.elements.service.value=link.dataset.service;
  clearFeedback();
}));

function emailDraft(data) {
  const body = [data.message,'',data.name,data.email,data.phone].join('\n');
  const subject = 'Project enquiry — '+data.service;
  one('#draft').href='mailto:info@vasmigroup.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  const field = alternative.querySelector('textarea');
  field.value=subject+'\n\n'+body;
  field.hidden=true;
  alternative.hidden=false;
  one('#copy').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(field.value);
      feedback.textContent='Enquiry copied. Send it to info@vasmigroup.com.';
    } catch {
      field.hidden=false;
      field.select();
      feedback.textContent='Copy the selected text and email it to info@vasmigroup.com.';
    }
  };
}

form.addEventListener('submit',async event=>{
  event.preventDefault();
  if (submit.disabled) return;
  const data=Object.fromEntries(new FormData(form));
  for(const key of Object.keys(data)) data[key]=data[key].trim();
  if(!data.message || !data.name){
    feedback.textContent='Enter your name and a short project description.';
    return;
  }
  if (!onCompanySite) {
    emailDraft(data);
    feedback.textContent='Send the draft in your email app, or copy your enquiry and email info@vasmigroup.com.';
    one('#draft').click();
    return;
  }
  clearFeedback();
  data.service=serviceNames[data.service] || data.service;
  data.phone=data.phone.replace(/^\+91\s?/, '');
  const fields=Array.from(form.elements);
  fields.forEach(field=>field.disabled=true);
  submit.textContent='Sending…';
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),15000);
  try {
    const response=await fetch('/api/contact-form.php',{
      method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(data),signal:controller.signal
    });
    if (!response.ok || (await response.json()).status!=='success') throw new Error('Unconfirmed enquiry');
    feedback.textContent='Thank you. Vasmi Group received your enquiry.';
    form.reset();
  } catch {
    feedback.textContent='Delivery could not be confirmed. Your details are here if you want to email the team.';
    emailDraft(data);
  } finally {
    clearTimeout(timer);
    fields.forEach(field=>field.disabled=false);
    submit.textContent='Submit';
  }
});

