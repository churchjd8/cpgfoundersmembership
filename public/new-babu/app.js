const reports = {
  market: { label: 'MARKET & COMPETITION', question: 'What are my top three competitors charging at Target and Kroger?', title: 'A competitive pricing report', description: 'See how your price, pack size, and product attributes compare. Spot the gaps before you make your next pricing decision.', includes: ['Retail shelf pricing', 'Product & pack comparisons', 'Positioning opportunities'] },
  numbers: { label: 'MARGINS & CASH FLOW', question: 'How many months of runway do I have if sales stay flat?', title: 'A cash runway analysis', description: 'Work through your cash, monthly costs, and revenue assumptions. Understand when cash gets tight and which levers can buy you more time.', includes: ['Cash runway scenarios', 'Break-even analysis', 'Assumptions you can revisit'] },
  shelf: { label: 'RETAIL & DISTRIBUTION', question: 'I have a Sprouts buyer meeting Thursday. Prep me, including the margin math.', title: 'A retail buyer meeting brief', description: 'Show up with a clear story and the numbers to back it up. Work through your economics, buyer questions, and the plan for a successful launch.', includes: ['Buyer meeting preparation', 'Retail margin math', 'Launch planning'] },
  capital: { label: 'FUNDRAISING & INVESTORS', question: 'What will an investor challenge in my pitch, and how should I prepare?', title: 'Your investor Q&A preparation', description: 'Pressure-test your story and get ready for the difficult questions. Build from Jeff’s investor preparation playbook and pitch deck template.', includes: ['Investor Q&A preparation', 'Pitch deck template', 'Investor updates'] },
  stress: { label: 'STRATEGY & READINESS', question: 'Find the fatal flaws in my business before an investor does.', title: 'A fatal flaw assessment', description: 'Look closely at the assumptions your business depends on. Identify vulnerabilities, work through your readiness, and decide what needs attention first.', includes: ['Fatal flaw assessment', 'MAP strategy scorecard', 'CPG readiness exam'] },
  partners: { label: 'PEOPLE & PARTNERS', question: 'I’m hiring a branding agency. What should I check before I sign?', title: 'A practical hiring checklist', description: 'Use Jeff’s working checklists to evaluate your next partner. Know what to ask, what to compare, and what to clarify before committing.', includes: ['Agency hiring checklists', 'Co-packer scorecard', 'Co-man contract checklist'] }
};
let selectedReport = 'market';
let toastTimeout;
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
function announce(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 3200);
}
async function copyText(text) {
  // Keep the copy inside the click gesture, including on mobile browsers.
  // The asynchronous Clipboard API may wait indefinitely for a permission prompt.
  const previousFocus = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px;pointer-events:none';
  (document.querySelector('dialog[open]') || document.body).append(field);
  field.focus({preventScroll:true});
  field.select();
  field.setSelectionRange(0, text.length);
  let copied = false;
  try { copied = document.execCommand('copy'); } catch { /* Fall back below. */ }
  field.remove();
  previousFocus?.focus({preventScroll:true});
  if (!copied && navigator.clipboard) {
    try {
      await Promise.race([
        navigator.clipboard.writeText(text),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Clipboard unavailable')), 1500))
      ]);
      copied = true;
    } catch { /* Show an honest manual-copy fallback. */ }
  }
  announce(copied ? 'Copied. Paste it into your assistant.' : 'Select and copy the question or connection URL directly.');
}
function selectReport(button) {
  selectedReport = button.dataset.report;
  const report = reports[selectedReport];
  document.querySelectorAll('[data-report]').forEach(tab => {
    tab.setAttribute('aria-selected', String(tab === button));
    tab.tabIndex = tab === button ? 0 : -1;
  });
  document.getElementById('report-panel').setAttribute('aria-labelledby', button.id);
  document.querySelector('.panel-label .tag').textContent = report.label;
  document.getElementById('report-question').textContent = `“${report.question}”`;
  document.getElementById('report-title').textContent = report.title;
  document.getElementById('report-description').textContent = report.description;
  document.getElementById('report-includes').replaceChildren(...report.includes.map(text => {
    const li = document.createElement('li'); li.textContent = text; return li;
  }));
}
document.querySelectorAll('[data-report]').forEach(button => button.addEventListener('click', () => selectReport(button)));
document.getElementById('copy-report').addEventListener('click', () => copyText(reports[selectedReport].question));
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', () => copyText(button.dataset.copy)));
document.querySelectorAll('[data-assistant]').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('[data-assistant]').forEach(tab => {
    tab.setAttribute('aria-selected', String(tab === button));
    tab.tabIndex = tab === button ? 0 : -1;
  });
  const panel = document.getElementById('assistant-example');
  panel.setAttribute('aria-labelledby', button.id);
  panel.querySelector('.demo-response p').textContent = `Babu brings the pricing data and Jeff’s competitive pricing playbook into your ${button.dataset.assistant} conversation.`;
}));
document.querySelectorAll('[role="tablist"]').forEach(list => list.addEventListener('keydown', event => {
  const tabs = [...list.querySelectorAll('[role="tab"]')];
  const current = tabs.indexOf(document.activeElement);
  if (current < 0) return;
  let next;
  if (['ArrowRight', 'ArrowDown'].includes(event.key)) next = (current + 1) % tabs.length;
  else if (['ArrowLeft', 'ArrowUp'].includes(event.key)) next = (current - 1 + tabs.length) % tabs.length;
  else if (event.key === 'Home') next = 0;
  else if (event.key === 'End') next = tabs.length - 1;
  else return;
  event.preventDefault(); tabs[next].focus(); tabs[next].click();
}));
const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.getElementById('mobile-nav');
function closeMenu() { mobileNav.hidden = true; menuButton.setAttribute('aria-expanded', 'false'); menuButton.setAttribute('aria-label', 'Open menu'); }
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  mobileNav.hidden = !open; menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
const dialog = document.getElementById('connect-dialog');
let dialogTrigger;
const serverUrl = 'https://www.askbabu.ai/mcp';
function showConnect(assistant, trigger) {
  dialogTrigger = trigger;
  const isClaude = assistant === 'claude';
  document.getElementById('connect-title').textContent = `Add Babu to ${isClaude ? 'Claude' : 'ChatGPT'}`;
  const steps = isClaude
    ? '<li><strong>Add your connection.</strong> In Claude, open Settings → Connectors → Add custom connector. Name it Babu and paste the URL below.</li><li><strong>Sign in to Babu.</strong> Use your existing Babu login and approve the connection.</li><li><strong>Ask a real question.</strong> Start a new chat and ask Babu to help with your pricing, runway, or next buyer meeting.</li>'
    : '<li><strong>Add your connection.</strong> In ChatGPT on the web, open Plugins, select +, then Add custom MCP server. Name it Babu and use the URL below.</li><li><strong>Connect your Babu account.</strong> Follow the sign-in flow, review the requested permissions, then create and install your connection.</li><li><strong>Bring Babu into your chat.</strong> Start a new chat, select Babu from the @ menu, and ask your first CPG question.</li>';
  const href = isClaude ? 'https://claude.ai/settings/connectors' : 'https://chatgpt.com';
  const guide = isClaude ? 'https://cpgfoundersgroup.com/babu-claude' : 'https://developers.openai.com/api/docs/guides/custom-mcp-server';
  document.getElementById('connect-body').innerHTML = `<p>Your Babu account, inside the AI you already use. New to Babu? <a class="inline-link" href="https://www.askbabu.ai/signup">Create your account first ↗</a></p><ol>${steps}</ol><div class="url-copy"><code>${serverUrl}</code><button id="copy-url" aria-label="Copy Babu connection URL">${icon('copy')}</button></div><div class="dialog-links"><a class="button button-navy" href="${href}" target="_blank" rel="noopener">Open ${isClaude ? 'Claude' : 'ChatGPT'} ${icon('arrow-up')}</a><a href="${guide}" target="_blank" rel="noopener">${isClaude ? 'Full setup & privacy guide' : 'Official ChatGPT setup guide'} ↗</a></div><p class="dialog-note">You’ll need permission to add custom connections in your assistant. Menu names can vary by version and workspace. Need a hand? <a href="mailto:info@teamchurch.co?subject=Babu%20connection%20help">Contact our team.</a></p>`;
  document.getElementById('copy-url').addEventListener('click', () => copyText(serverUrl));
  dialog.showModal();
}
document.querySelectorAll('[data-connect]').forEach(button => button.addEventListener('click', () => showConnect(button.dataset.connect, button)));
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', e => { if(e.target === dialog) { const r = dialog.getBoundingClientRect(); if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close(); } });
dialog.addEventListener('close', () => dialogTrigger?.focus());
document.querySelectorAll('[data-billing]').forEach(button => button.addEventListener('click', () => {
  const annual = button.dataset.billing === 'annual';
  document.querySelectorAll('[data-billing]').forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  document.querySelectorAll('[data-monthly]').forEach(price => {
    price.textContent = annual ? price.dataset.annual : price.dataset.monthly;
    const note = price.closest('.price-card').querySelector('.price-period');
    note.textContent = annual ? `$${Number(price.dataset.total).toLocaleString('en-US')} billed annually` : 'Billed monthly';
  });
}));
const jobTabs = document.querySelector('.job-tabs');
function updateTabOrientation() { jobTabs.setAttribute('aria-orientation', matchMedia('(max-width:620px)').matches ? 'horizontal' : 'vertical'); }
updateTabOrientation(); window.addEventListener('resize', updateTabOrientation);
