function mountCatalogue() {
  const filters = all('.filter-group button');
  const search = one('.search input');
  const cards = all('.product-card');
  let current = filters[0];

  function refreshCatalogue() {
    const term = search.value.trim().toLowerCase();
    let count = 0;
    for (const card of cards) {
      const categoryMatches = current === filters[0] || current.textContent === card.dataset.group;
      const text = Array.from(card.querySelectorAll('h3, p, li, small'), item => item.textContent).join(' ').toLowerCase();
      card.hidden = !categoryMatches || !text.includes(term);
      if (!card.hidden) count++;
    }
    one('.zero').hidden = count > 0;
    one('#count').textContent = count + (count === 1 ? ' product' : ' products');
  }

  for (const filter of filters) {
    filter.addEventListener('click', () => {
      current.setAttribute('aria-pressed','false');
      current = filter;
      current.setAttribute('aria-pressed','true');
      refreshCatalogue();
    });
  }
  search.addEventListener('input',refreshCatalogue);
  one('.zero button').onclick = () => {
    search.value = '';
    filters[0].click();
    search.focus();
  };
  refreshCatalogue();
}

function mountApplication() {
  const application = one('#application');
  const fields = application.elements;
  const status = one('#application-status');
  const review = one('.review');
  const upload = fields.resumeup;
  const submit = application.querySelector('button[type=submit]');
  const prompt = one('.upload span');
  const initialPrompt = prompt.textContent;

  function resetPreview() {
    status.textContent = '';
    review.hidden = true;
    one('.mail').removeAttribute('href');
    one('.summary').textContent = '';
  }

  function showFile() {
    upload.setCustomValidity('');
    const file = upload.files[0];
    prompt.textContent = file ? file.name : initialPrompt;
    if (file && (!/\.(pdf|docx?)$/i.test(file.name) || !file.size)) {
      upload.setCustomValidity('Select a non-empty PDF, DOC or DOCX file.');
      upload.reportValidity();
    }
  }
  application.addEventListener('input',resetPreview);
  upload.addEventListener('change',showFile);
  all('[data-role]').forEach(link => link.addEventListener('click', () => {
    fields.jobrole.value = link.dataset.role;
    resetPreview();
  }));
  if (onCompanySite) {
    submit.textContent = 'Submit application';
    one('#application-note').textContent = 'Your CV will be sent to Vasmi Group.';
  }
  application.addEventListener('submit',async event => {
    event.preventDefault();
    if (submit.disabled) return;
    resetPreview();
    const data = new FormData(application);
    for (const [key,value] of data) {
      if (typeof value !== 'string') continue;
      if (!value.trim()) {
        status.textContent = 'Please complete the highlighted field.';
        fields[key].focus();
        return;
      }
      data.set(key,value.trim());
    }
    const phone = data.get('phone_number');
    if (!/^\+?[\d() .-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g,''))) {
      status.textContent = 'Please enter a phone number with 7 to 15 digits.';
      fields.phone_number.focus();
      return;
    }
    if (!onCompanySite) {
      const name = data.get('first_name')+' '+data.get('last_name');
      const subject = 'Application for '+data.get('jobrole')+' — '+name;
      const body = [name,data.get('email'),phone,'Nationality: '+data.get('nationality'),
        'Role: '+data.get('jobrole'),'Years of experience: '+data.get('years_of_experience'),
        'CV: '+upload.files[0].name,'','I consent to Vasmi Group contacting me about my application.'].join('\n');
      one('.summary').textContent = body;
      one('.mail').href = 'mailto:info@vasmigroup.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
      review.hidden = false;
      review.scrollIntoView({block:'nearest'});
      return;
    }
    const controls = Array.from(fields);
    controls.forEach(field => field.disabled = true);
    submit.textContent = 'Submitting…';
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),45000);
    try {
      const result = await fetch('/api/resume-upload.php',{method:'POST',body:data,signal:controller.signal});
      if (!result.ok || (await result.json()).status !== 'success') throw new Error('Upload unconfirmed');
      application.reset();
      showFile();
      status.textContent = 'Thank you. Vasmi Group received your application.';
    } catch {
      status.textContent = 'We could not confirm delivery. Your details are still here. Contact info@vasmigroup.com if you need help.';
    } finally {
      clearTimeout(timeout);
      controls.forEach(field => field.disabled = false);
      submit.textContent = 'Submit application';
    }
  });
}
if (one('#catalogue')) mountCatalogue();
if (one('#application')) mountApplication();
