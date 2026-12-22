// Small, independent demos. No APIs, tracking, live prices or model inference.
(() => {
  'use strict';
  const lab = document.querySelector('.signal-lab');
  if (!lab) return;
  const tabs = [...lab.querySelectorAll('[role="tab"]')];
  function selectTab(tab, focus = false) {
    tabs.forEach(item => {
      const active = item === tab;
      item.setAttribute('aria-selected', String(active));
      item.tabIndex = active ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !active;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) { event.preventDefault(); selectTab(tabs[next], true); }
    });
  });
  const currency = value => new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(value);
  function calculateReturn() {
    const price = Number(document.getElementById('lab-price').value);
    const distance = Number(document.getElementById('lab-distance').value);
    const quantity = Number(document.getElementById('lab-quantity').value);
    // Explicit illustrative assumptions, not KrishiMitra's production algorithm.
    const transport = 250 + 25 * distance;
    document.getElementById('price-label').textContent = currency(price) + ' / qtl';
    document.getElementById('distance-label').textContent = distance + ' km';
    document.getElementById('quantity-label').textContent = quantity + ' qtl';
    document.getElementById('return-value').textContent = currency(price * quantity - transport);
    document.getElementById('return-equation').textContent = currency(price * quantity) + ' gross − ' + currency(transport) + ' transport';
  }
  ['lab-price', 'lab-distance', 'lab-quantity'].forEach(id => {
    document.getElementById(id).addEventListener('input', calculateReturn);
  });
  calculateReturn();
  function calculateLead() {
    const data = Number(document.getElementById('lab-data-delay').value);
    const delivery = Number(document.getElementById('lab-delivery-delay').value);
    const available = 180 - data - delivery;
    document.getElementById('data-label').textContent = data + ' min';
    document.getElementById('delivery-label').textContent = delivery + ' min';
    document.getElementById('lead-value').textContent = available + ' min';
    document.getElementById('lead-equation').textContent = '180 min horizon − ' + data + ' min data lag − ' + delivery + ' min delivery';
    document.getElementById('time-data').style.flex = data;
    document.getElementById('time-delivery').style.flex = delivery;
    document.getElementById('time-usable').style.flex = available;
  }
  ['lab-data-delay', 'lab-delivery-delay'].forEach(id => document.getElementById(id).addEventListener('input', calculateLead));
  calculateLead();
  const evidence = {
    spatial: ['Spatial traces', 'Looks for image-plane irregularities around a face, such as blending seams and sharpness changes. Lighting, editing and compression can also affect these measurements.', 'A visible artifact is a clue, not proof of manipulation.'],
    frequency: ['Frequency patterns', 'Examines how detail is distributed in the image spectrum. Resizing and re-encoding can introduce or remove patterns, so interpretation needs context.', 'This illustration is not a measured spectrum from uploaded media.'],
    temporal: ['Changes over time', 'Examines frame-to-frame consistency. Very short or poor-quality clips may not provide enough information, so some temporal evidence needs less weight.', 'Missing evidence does not establish that a clip is authentic.'],
  };
  lab.querySelectorAll('[data-stream]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.stream;
    lab.querySelectorAll('[data-stream]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    const [title, description, limitation] = evidence[key];
    document.getElementById('evidence-title').textContent = title;
    document.getElementById('evidence-description').textContent = description;
    document.getElementById('evidence-limitation').textContent = limitation;
    lab.querySelectorAll('.evidence-visual i').forEach((bar, index) => {
      const seed = { spatial: 3, frequency: 7, temporal: 11 }[key];
      bar.style.setProperty('--h', (12 + ((index * seed + seed) % 9) * 6) + 'px');
    });
  }));
  const dialog = document.getElementById('case-dialog');
  if (!dialog || !dialog.showModal) return; // Case links retain their normal URLs.
  const container = dialog.querySelector('.dialog-content');
  const close = dialog.querySelector('.dialog-close');
  let opener;
  let oldOverflow = '';
  document.querySelectorAll('[data-case-open]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const template = document.getElementById('template-' + link.dataset.caseOpen);
    if (!template) return;
    event.preventDefault();
    opener = link;
    container.replaceChildren(template.content.cloneNode(true));
    dialog.querySelector('[data-full-page]').href = link.href;
    dialog.querySelector('[data-dialog-project]').textContent = link.dataset.caseOpen + ' / case study';
    oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    dialog.scrollTop = 0;
    close.focus();
  }));
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  }});
  dialog.addEventListener('close', () => {
    document.body.style.overflow = oldOverflow;
    container.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
})();
