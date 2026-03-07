/**
 * Dnevni email servis za pošiljanje TODO liste
 * Uporablja EmailJS (https://www.emailjs.com/) za pošiljanje iz brskalnika
 *
 * NASTAVITEV:
 * 1. Ustvari brezplačen račun na https://www.emailjs.com/
 * 2. Dodaj email storitev (Gmail, Outlook, itd.)
 * 3. Ustvari predlogo (template) z naslednjimi spremenljivkami:
 *    - {{to_email}} - naslov prejemnika
 *    - {{subject}} - zadeva
 *    - {{task_list}} - seznam nalog (HTML)
 *    - {{date}} - datum
 *    - {{stats}} - statistika
 * 4. V aplikaciji pod Nastavitve vnesi Service ID, Template ID in Public Key
 */

// Privzete nastavitve
const DEFAULT_CONFIG = {
  sendTime: '08:30',
  recipientEmail: 'ales.zupancic@shuili.si',
  enabled: false, // Postane true ko uporabnik nastavi EmailJS podatke
  serviceId: '',
  templateId: '',
  publicKey: '',
};

// Naloži konfiguracijo iz localStorage
export function loadEmailConfig() {
  try {
    const saved = localStorage.getItem('dailyEmailConfig');
    if (saved) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
    }
  } catch (e) {
    console.error('[DailyEmail] Napaka pri branju konfiguracije:', e);
  }
  return { ...DEFAULT_CONFIG };
}

// Shrani konfiguracijo v localStorage
export function saveEmailConfig(config) {
  localStorage.setItem('dailyEmailConfig', JSON.stringify(config));
}

// Preveri ali so EmailJS podatki nastavljeni
export function isEmailConfigured(config) {
  return !!(config.serviceId && config.templateId && config.publicKey && config.recipientEmail);
}

// Sestavi HTML seznam nalog za email
export function buildTaskListHtml(tasks, categories) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  // Filtriraj nedokončane naloge za danes in brez datuma
  const todayTasks = tasks.filter(task => {
    if (task.completed) return false;
    if (!task.dueDate) return true;
    const taskDate = new Date(task.dueDate);
    return taskDate <= today;
  });

  // Razvrsti po prioriteti
  const priorityOrder = { high: 0, medium: 1, low: 2 };
  todayTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  const priorityLabels = { high: '🔴 Visoka', medium: '🟡 Srednja', low: '🟢 Nizka' };
  const priorityColors = { high: '#EF4444', medium: '#EAB308', low: '#22C55E' };

  if (todayTasks.length === 0) {
    return '<p style="color: #22C55E; font-size: 18px;">&#10024; Danes nimate nalog. Uživajte v dnevu!</p>';
  }

  let html = '<table style="width: 100%; border-collapse: collapse; font-family: -apple-system, BlinkMacSystemFont, sans-serif;">';
  html += '<tr style="background: #3B82F6; color: white;"><th style="padding: 10px; text-align: left;">Naloga</th><th style="padding: 10px;">Kategorija</th><th style="padding: 10px;">Prioriteta</th><th style="padding: 10px;">Rok</th></tr>';

  todayTasks.forEach((task, index) => {
    const cat = categories.find(c => c.id === task.category);
    const catLabel = cat ? `${cat.icon} ${cat.label}` : task.category;
    const bgColor = index % 2 === 0 ? '#F9FAFB' : '#FFFFFF';
    const dueInfo = task.dueDate
      ? new Date(task.dueDate).toLocaleDateString('sl-SI') + (task.dueTime ? ` ob ${task.dueTime}` : '')
      : 'Brez roka';

    html += `<tr style="background: ${bgColor};">`;
    html += `<td style="padding: 10px; border-bottom: 1px solid #E5E7EB;"><strong>${task.type === 'call' ? '📞 ' : ''}${task.title}</strong>${task.notes ? '<br><small style="color: #6B7280;">' + task.notes + '</small>' : ''}</td>`;
    html += `<td style="padding: 10px; border-bottom: 1px solid #E5E7EB; text-align: center;">${catLabel}</td>`;
    html += `<td style="padding: 10px; border-bottom: 1px solid #E5E7EB; text-align: center;"><span style="color: ${priorityColors[task.priority]}; font-weight: bold;">${priorityLabels[task.priority]}</span></td>`;
    html += `<td style="padding: 10px; border-bottom: 1px solid #E5E7EB; text-align: center;">${dueInfo}</td>`;
    html += '</tr>';
  });

  html += '</table>';
  return html;
}

// Sestavi statistiko za email
export function buildStatsText(tasks) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pending = total - completed;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return `Skupaj: ${total} | Dokončano: ${completed} | V teku: ${pending} | Stopnja: ${completionRate}%`;
}

// Pošlji dnevni email
export async function sendDailyEmail(tasks, categories, config) {
  if (!isEmailConfigured(config)) {
    console.warn('[DailyEmail] EmailJS ni nastavljen. Prosimo, nastavite v Nastavitvah.');
    return { success: false, error: 'EmailJS ni nastavljen' };
  }

  // Preveri ali je emailjs naložen
  if (typeof window.emailjs === 'undefined') {
    console.error('[DailyEmail] EmailJS SDK ni naložen.');
    return { success: false, error: 'EmailJS SDK ni naložen' };
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString('sl-SI', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const taskListHtml = buildTaskListHtml(tasks, categories);
  const statsText = buildStatsText(tasks);

  const templateParams = {
    to_email: config.recipientEmail,
    subject: `📋 Dnevna TODO lista - ${dateStr}`,
    task_list: taskListHtml,
    date: dateStr,
    stats: statsText,
  };

  try {
    const result = await window.emailjs.send(
      config.serviceId,
      config.templateId,
      templateParams,
      config.publicKey
    );
    console.log('[DailyEmail] Email uspešno poslan:', result.text);

    // Označi da je bil email danes poslan
    localStorage.setItem('lastDailyEmailDate', now.toDateString());

    return { success: true };
  } catch (error) {
    console.error('[DailyEmail] Napaka pri pošiljanju:', error);
    return { success: false, error: error.text || error.message || 'Neznana napaka' };
  }
}

// Preveri ali je treba poslati email (kliče se vsako minuto)
export function shouldSendEmail(config) {
  if (!config.enabled || !isEmailConfigured(config)) return false;

  const now = new Date();
  const [targetHour, targetMin] = config.sendTime.split(':').map(Number);

  // Preveri ali je pravi čas (dovoli 1 minuto tolerance)
  if (now.getHours() !== targetHour || now.getMinutes() !== targetMin) return false;

  // Preveri ali je bil email danes že poslan
  const lastSentDate = localStorage.getItem('lastDailyEmailDate');
  if (lastSentDate === now.toDateString()) return false;

  return true;
}

// Ročno pošlji testni email
export async function sendTestEmail(tasks, categories, config) {
  return sendDailyEmail(tasks, categories, config);
}
