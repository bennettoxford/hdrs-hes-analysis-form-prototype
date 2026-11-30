let catalog;

const form = document.querySelector('#application-form');
const host = document.querySelector('#dataset-steps');
const back = document.querySelector('#back-button');
const next = document.querySelector('#next-button');
const submit = document.querySelector('#submit-button');
const error = document.querySelector('#form-error');
let steps = [];
let activeIndex = 0;

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const list = (values, name, id) => `<div class="check-list">${values.map((value,i)=>`<label><input type="checkbox" name="${name}" value="${escapeHtml(value)}" id="${id}-${i}"><span>${escapeHtml(value)}</span></label>`).join('')}</div>`;
const fieldList = (fields, key, id) => `<div class="check-list">${fields.map((item,i)=>{
  const field=typeof item==='string' ? item : item.field;
  const groupings=typeof item==='string' ? [] : item.groupings;
  const fieldId=`${id}-${i}`;
  return `<div class="field-choice"><label><input type="checkbox" name="${key}Fields" value="${escapeHtml(field)}" id="${fieldId}"><span>${escapeHtml(field)}</span></label>${groupings.length?`<div class="field-children" aria-label="Groupings for ${escapeHtml(field)}">${groupings.map(grouping=>{
    const label=typeof grouping==='string' ? grouping : grouping.label;
    const definition=typeof grouping==='string' ? '' : grouping.definition;
    return `<label><input type="checkbox" name="${key}FieldGroupings" value="${escapeHtml(label)}" data-definition="${escapeHtml(definition)}" data-field-parent="${fieldId}" disabled><span>${escapeHtml(label)}</span></label>`;
  }).join('')}</div>`:''}</div>`;
}).join('')}</div>`;

function makeStep(key, product, number) {
  const groups = Object.entries(product.groups).map(([name, fields])=>`<div class="field-group"><h4>${escapeHtml(name)}</h4>${fieldList(fields,key,`${key}-${slug(name)}`)}</div>`).join('');
  const years = ['Most recent year available (provisional)','Most recent year available (finalised)','Most recent five-year time series (finalised)','Most recent ten-year time series (finalised)'];
  const measures = list(product.measures,`${key}Measures`,`${key}-measure`);
  const apc = key==='apc' ? `<div class="filters-box"><p class="section-help">Standard HES rules include finished consultant episodes, ordinary and day-case patients (CLASSPAT 1, 2 and 5; EPISTAT 3), NHS and private patients, and well babies.</p><label class="choice"><input type="checkbox" name="apcRemoveStandardRules" value="yes"><span>Remove the standard HES rules. I understand results may no longer match published statistics.</span></label></div>` : '';
  return `<section class="wizard-step dataset-step" data-dataset="${key}" aria-labelledby="${key}-heading">
    <div class="section-heading"><span class="section-number">${String(number).padStart(2,'0')}</span><div><h2 id="${key}-heading">${product.title}</h2><p>Data product request</p></div></div>
    <div class="dataset-intro"><p>${product.guidance}</p><details class="note"><summary>More about requesting this data</summary><p>Data are normally supplied in Excel format. Large results may be supplied as text. If your required layout is the same, one request can cover multiple years.</p></details></div>
    <div class="card"><h3 class="subheading" style="margin-top:0">Data years</h3><p class="section-help">Data are collected in financial years, from 1 April to 31 March. ${product.short} data are available from ${product.since}.</p>
      <details class="note"><summary>Published and provisional data</summary><p>Provisional monthly data are estimates and may change before annual publication. The latest month may be incomplete; earlier months are updated cumulatively. Month 13 data should not be used for firm annual conclusions because the annual refresh may update them.</p><p>Choose finalised data when you need figures that match published annual statistics.</p></details>
      <fieldset><legend class="visually-hidden">Choose data years</legend><div class="year-options">${years.map((year,i)=>`<label><input type="checkbox" name="${key}Years" value="${escapeHtml(year)}"><span>${year}</span></label>`).join('')}</div></fieldset>
    </div>
    <div class="card"><h3 class="subheading" style="margin-top:0">Fields</h3><p class="section-help">Select characteristics to group in your tabulation. Groupings shown are examples from the application form.</p>
      <details class="note"><summary>About fields and grouping</summary><p>Grouping a field into broader bands can reduce detail. Some fields are restricted to particular episode types to avoid double counting. See the <a href="https://digital.nhs.uk/data-and-information/data-tools-and-services/data-services/hospital-episode-statistics/hospital-episode-statistics-data-dictionary" target="_blank" rel="noreferrer">HES data dictionary</a> for definitions and the complete list.</p></details>
      ${groups}
    </div>
    <div class="card"><h3 class="subheading" style="margin-top:0">Measures</h3><p class="section-help">Choose the numerical values to calculate for each selected field grouping.</p>${measures}</div>
    <div class="card"><h3 class="subheading" style="margin-top:0">Filters</h3><p class="section-help">Limit records with structured filters. The field list contains fields selected in the Fields section.</p>${apc}<details class="note"><summary>Examples of filters</summary><p>Restrict to specific operation or diagnosis codes or geographic codes, or exclude planned attendances. NHS England cannot provide clinical coding advice.</p></details>
      <div class="filters-box"><div class="filter-header"><span>Field</span><span>Condition</span><span>Value</span><span></span></div><div class="filter-rows" data-filter-rows="${key}"></div><button type="button" class="button secondary add-filter" data-add-filter="${key}">+ Add a filter</button></div>
    </div>
  </section>`;
}

function selectedDatasets() { return [...form.querySelectorAll('input[name="datasets"]:checked')].map(input=>input.value); }

function updateFilterFields(key) {
  const section=host.querySelector(`[data-dataset="${key}"]`);
  if(!section) return;
  const choices=[...section.querySelectorAll(`input[name="${key}Fields"]:checked, input[name="${key}FieldGroupings"]:checked`)].map(input=>input.value);
  section.querySelectorAll('.filter-field').forEach(select=>{
    const old=select.value;
    select.innerHTML=`<option value="">Choose a field</option>${choices.map(field=>`<option value="${escapeHtml(field)}">${escapeHtml(field)}</option>`).join('')}`;
    if(choices.includes(old)) select.value=old;
  });
}

function updateFieldGroupings(fieldInput) {
  const wrapper=fieldInput.closest('.field-choice');
  if(!wrapper) return;
  wrapper.querySelectorAll('.field-children input').forEach(input=>{
    input.disabled=!fieldInput.checked;
    if(!fieldInput.checked) input.checked=false;
  });
}

function rebuildSteps() {
  const selected=selectedDatasets();
  const old=new Map([...host.querySelectorAll('.dataset-step')].map(section=>[section.dataset.dataset,section]));
  const previous=steps[activeIndex]?.dataset?.dataset;
  host.replaceChildren(...selected.map((key,index)=>{
    const section=old.get(key);
    if(section) section.querySelector('.section-number').textContent=String(index+2).padStart(2,'0');
    else { const holder=document.createElement('div'); holder.innerHTML=makeStep(key,catalog[key],index+1); return holder.firstElementChild; }
    return section;
  }));
  steps=[form.querySelector('[data-step="0"]'),...host.querySelectorAll('.dataset-step')];
  activeIndex=previous && selected.includes(previous) ? selected.indexOf(previous)+1 : Math.min(activeIndex,steps.length-1);
  selected.forEach(updateFilterFields);
  showStep(activeIndex,false);
}

function showStep(index, scroll=true) {
  activeIndex=Math.max(0,Math.min(index,steps.length-1));
  steps.forEach((step,i)=>{step.classList.toggle('active',i===activeIndex);step.setAttribute('aria-hidden',String(i!==activeIndex));});
  document.querySelector('#step-count').textContent=`Step ${activeIndex+1} of ${steps.length}`;
  document.querySelector('#step-title').textContent=activeIndex===0?'Applicant details':`${catalog[steps[activeIndex].dataset.dataset].short} data product`;
  document.querySelector('#progress-bar').style.width=`${(activeIndex+1)/steps.length*100}%`;
  const isFinalDatasetStep=activeIndex>0 && activeIndex===steps.length-1;
  back.hidden=activeIndex===0;next.hidden=isFinalDatasetStep;submit.hidden=!isFinalDatasetStep;
  error.hidden=true;
  if(scroll) window.scrollTo({top:0,behavior:'smooth'});
}

function validateStep() {
  const step=steps[activeIndex];
  if(activeIndex===0 && !selectedDatasets().length) { error.textContent='Select at least one data product to continue.';error.hidden=false;return false; }
  if(activeIndex>0) {
    const key=step.dataset.dataset;
    const hasYear=step.querySelectorAll(`input[name="${key}Years"]:checked`).length>0;
    const hasField=step.querySelectorAll(`input[name="${key}Fields"]:checked`).length>0;
    const hasMeasure=step.querySelectorAll(`input[name="${key}Measures"]:checked`).length>0;
    const missing=[];
    if(!hasYear) missing.push('a data year');
    if(!hasField) missing.push('at least one field');
    if(!hasMeasure) missing.push('at least one measure');
    if(missing.length) {error.textContent=`Select ${missing.join(', ')} for ${catalog[key].short} before continuing.`;error.hidden=false;return false;}
  }
  let first=null;
  step.querySelectorAll('input[required],textarea[required]').forEach(input=>{
    if(!input.checkValidity()) {input.setAttribute('aria-invalid','true');first ||= input;} else input.removeAttribute('aria-invalid');
  });
  if(first) {error.textContent='Complete the required fields before continuing.';error.hidden=false;first.focus();first.scrollIntoView({behavior:'smooth',block:'center'});return false;}
  return true;
}

function valuesIn(section) {
  const values={};
  section.querySelectorAll('input[name],textarea[name],select[name]').forEach(input=>{
    if(input.type==='checkbox') {values[input.name] ||= [];if(input.checked) values[input.name].push(input.value);}
    else if(input.type==='radio') {if(input.checked) values[input.name]=input.value;}
    else values[input.name]=input.value.trim();
  });
  return values;
}

function selectedFields(section,key) {
  return [...section.querySelectorAll(`input[name="${key}Fields"]:checked`)].map(input=>({
    field:input.value,
    groupings:[...input.closest('.field-choice').querySelectorAll('.field-children input:checked')].map(grouping=>({label:grouping.value,definition:grouping.dataset.definition}))
  }));
}

form.addEventListener('change',event=>{
  if(event.target.matches('input[name="datasets"]') && catalog) rebuildSteps();
  if(event.target.name==='commercial') {
    const show=event.target.value==='yes';const wrapper=document.querySelector('#commercial-details');
    wrapper.hidden=!show;wrapper.querySelector('textarea').required=show;
  }
  if(event.target.matches('input[name$="Fields"]')) updateFieldGroupings(event.target);
  if(event.target.matches('input[name$="Fields"], input[name$="FieldGroupings"]')) {
    updateFilterFields(event.target.closest('.dataset-step').dataset.dataset);
  }
});
form.addEventListener('click',event=>{
  const add=event.target.closest('[data-add-filter]');
  if(add) {
    const row=document.createElement('div');row.className='filter-row';
    row.innerHTML='<select class="filter-field" aria-label="Filter field"><option value="">Choose a field</option></select><select class="filter-operator" aria-label="Filter condition"><option value="equals">is</option><option value="notEquals">is not</option><option value="contains">contains</option><option value="greaterThan">is greater than</option><option value="lessThan">is less than</option><option value="oneOf">is one of (comma separated)</option></select><input class="filter-value" aria-label="Filter value" placeholder="Enter a value"><button type="button" class="remove-filter" aria-label="Remove filter">Remove</button>';
    row.querySelector('.remove-filter').addEventListener('click',()=>row.remove());
    const key=add.dataset.addFilter;host.querySelector(`[data-filter-rows="${key}"]`).append(row);updateFilterFields(key);row.querySelector('.filter-field').focus();
  }
});
next.addEventListener('click',()=>{if(validateStep()) showStep(activeIndex+1);});
back.addEventListener('click',()=>showStep(activeIndex-1));

form.addEventListener('submit',event=>{
  event.preventDefault();if(!validateStep()) return;
  const applicant=valuesIn(steps[0]);
  const datasets={};
  selectedDatasets().forEach(key=>{
    const section=host.querySelector(`[data-dataset="${key}"]`);
    const data=valuesIn(section);
    data.fields=selectedFields(section,key);
    delete data[`${key}Fields`];
    delete data[`${key}FieldGroupings`];
    data.filters=[...section.querySelectorAll('.filter-row')].map(row=>({field:row.querySelector('.filter-field').value,condition:row.querySelector('.filter-operator').value,value:row.querySelector('.filter-value').value.trim()})).filter(filter=>filter.field && filter.value);
    const datasetData=Object.fromEntries(Object.entries(data).map(([field,value])=>[
      field.startsWith(key) ? field.slice(key.length, key.length+1).toLowerCase()+field.slice(key.length+1) : field,
      value
    ]));
    datasets[key]={name:catalog[key].title,...datasetData};
  });
  const output={formName:'HES Summary Analysis Tabulations',prototype:true,submittedAt:new Date().toISOString(),applicant,datasets};
  const blob=new Blob([JSON.stringify(output,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');
  link.href=url;link.download=`hes-tabulations-application-${new Date().toISOString().slice(0,10)}.json`;document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
  form.hidden=true;document.querySelector('.progress-wrap').hidden=true;document.querySelector('.intro').hidden=true;document.querySelector('#success-panel').hidden=false;document.querySelector('#success-panel').focus();
});
document.querySelector('#edit-button').addEventListener('click',()=>{form.hidden=false;document.querySelector('.progress-wrap').hidden=false;document.querySelector('.intro').hidden=false;document.querySelector('#success-panel').hidden=true;showStep(0);});

fetch('./catalog.json')
  .then(response=>{
    if(!response.ok) throw new Error(`Catalog request failed (${response.status})`);
    return response.json();
  })
  .then(data=>{
    catalog=data;
    rebuildSteps();
  })
  .catch(()=>{
    error.textContent='The data product catalog could not be loaded. Refresh the page and try again.';
    error.hidden=false;
    next.disabled=true;
    submit.disabled=true;
  });
