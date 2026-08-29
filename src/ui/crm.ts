import { CrmLead, CrmTask, CrmActivity } from '../core/types';
import {
  initCrm,
  listLeads,
  getLead,
  createLead,
  updateLead,
  deleteLead,
  linkLeadToProject,
  listTasks,
  createTask,
  updateTask,
  completeTask,
  deleteTask,
  listActivities,
  logActivity,
  deleteActivity,
  getCrmStats,
} from '../core/crm';
import { el, toast } from '../core/utils';
import { getActiveId } from '../core/projects';

export function openCrmModal(): void {
  renderCrmDashboard();
  el('crm-modal').style.display = 'flex';
}

export function closeCrmModal(): void {
  el('crm-modal').style.display = 'none';
}

function fmtDate(ts: number): string {
  const d = new Date(ts);
  return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear();
}

function getStatusBadge(status: CrmLead['status']): string {
  const colors: Record<CrmLead['status'], string> = {
    new: 'bg-blue-500/20 text-blue-400',
    contacted: 'bg-yellow-500/20 text-yellow-400',
    measurement: 'bg-purple-500/20 text-purple-400',
    proposal: 'bg-orange-500/20 text-orange-400',
    negotiation: 'bg-indigo-500/20 text-indigo-400',
    won: 'bg-green-500/20 text-green-400',
    lost: 'bg-red-500/20 text-red-400',
  };
  const labels: Record<CrmLead['status'], string> = {
    new: 'Новый',
    contacted: 'Контакт',
    measurement: 'Замер',
    proposal: 'КП',
    negotiation: 'Сделка',
    won: 'Успех',
    lost: 'Отказ',
  };
  return '<span class="text-[10px] font-bold px-2 py-0.5 rounded ' + colors[status] + '">' + labels[status] + '</span>';
}

function getPriorityBadge(priority: CrmTask['priority']): string {
  const colors: Record<CrmTask['priority'], string> = {
    low: 'bg-slate-500/20 text-slate-400',
    medium: 'bg-yellow-500/20 text-yellow-400',
    high: 'bg-red-500/20 text-red-400',
  };
  const labels: Record<CrmTask['priority'], string> = {
    low: 'Низкий',
    medium: 'Средний',
    high: 'Высокий',
  };
  return '<span class="text-[10px] font-bold px-2 py-0.5 rounded ' + colors[priority] + '">' + labels[priority] + '</span>';
}

function renderCrmDashboard(): void {
  const stats = getCrmStats();
  el('crm-stats').innerHTML = `
    <div class="grid grid-cols-3 gap-3 mb-4">
      <div class="bg-slate-800/50 rounded-lg p-3 text-center">
        <div class="text-2xl font-bold text-white">${stats.totalLeads}</div>
        <div class="text-[10px] text-slate-400">Всего лидов</div>
      </div>
      <div class="bg-slate-800/50 rounded-lg p-3 text-center">
        <div class="text-2xl font-bold text-emerald-400">${stats.wonLeads}</div>
        <div class="text-[10px] text-slate-400">Успешных</div>
      </div>
      <div class="bg-slate-800/50 rounded-lg p-3 text-center">
        <div class="text-2xl font-bold text-amber-400">${stats.pendingTasks}</div>
        <div class="text-[10px] text-slate-400">Задач</div>
      </div>
    </div>
  `;

  renderLeadsList();
  renderTasksList();
}

function renderLeadsList(): void {
  const leads = listLeads();
  const container = el('crm-leads-list');
  
  if (!leads.length) {
    container.innerHTML = '<div class="text-slate-500 text-center py-8 text-[13px]">Нет лидов. Нажмите «+ Добавить».</div>';
    return;
  }

  container.innerHTML = leads
    .map((lead) => {
      const hasProject = lead.projectId ? '<span class="text-emerald-400 text-[10px]">· проект</span>' : '';
      return `
        <div class="card p-3 mb-2 bg-slate-800/30 rounded-lg" data-id="${lead.id}">
          <div class="flex items-start justify-between gap-2">
            <div class="flex-1 min-w-0">
              <div class="font-bold text-white text-[13px] truncate">${lead.clientName}</div>
              <div class="text-[11px] text-slate-400 mt-1">
                ${lead.phone || '—'} · ${lead.email || '—'}
              </div>
              <div class="text-[10px] text-slate-500 mt-1">${fmtDate(lead.createdAt)}${hasProject}</div>
            </div>
            <div class="flex flex-col items-end gap-1">
              ${getStatusBadge(lead.status)}
              <button class="btn btn-ghost text-[11px] py-1 px-2 crm-lead-edit" data-id="${lead.id}">✎</button>
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('.card[data-id]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      const id = (card as HTMLElement).dataset.id!;
      openLeadDetail(id);
    });
  });

  container.querySelectorAll('.crm-lead-edit').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = (btn as HTMLElement).dataset.id!;
      openLeadDetail(id);
    });
  });
}

function renderTasksList(): void {
  const tasks = listTasks().filter((t) => !t.completed).slice(0, 5);
  const container = el('crm-tasks-list');
  
  if (!tasks.length) {
    container.innerHTML = '<div class="text-slate-500 text-center py-4 text-[12px]">Нет активных задач</div>';
    return;
  }

  container.innerHTML = tasks
    .map((task) => `
      <div class="flex items-center gap-2 py-2 border-b border-slate-800 last:border-0">
        <input type="checkbox" class="w-4 h-4 rounded task-check" data-id="${task.id}" ${task.completed ? 'checked' : ''}>
        <div class="flex-1 min-w-0">
          <div class="text-[12px] text-white truncate">${task.title}</div>
          <div class="text-[10px] text-slate-500">${fmtDate(task.dueDate)}</div>
        </div>
        ${getPriorityBadge(task.priority)}
      </div>
    `)
    .join('');

  container.querySelectorAll('.task-check').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = (chk as HTMLInputElement).dataset.id!;
      completeTask(id);
      renderTasksList();
      toast('Задача выполнена');
    });
  });
}

function openLeadDetail(id: string): void {
  const lead = getLead(id);
  if (!lead) return;

  const modal = el('crm-lead-modal');
  el('crm-lead-name').textContent = lead.clientName;
  el('crm-lead-status').innerHTML = getStatusBadge(lead.status);
  
  el('crm-lead-phone').textContent = lead.phone || '—';
  el('crm-lead-email').textContent = lead.email || '—';
  el('crm-lead-address').textContent = lead.address || '—';
  el('crm-lead-budget').textContent = lead.budget ? lead.budget.toLocaleString('ru-RU') + ' ₽' : '—';
  el('crm-lead-source').textContent = {
    call: 'Звонок',
    website: 'Сайт',
    referral: 'Рекомендация',
    social: 'Соцсети',
    other: 'Другое',
  }[lead.source];
  el('crm-lead-notes').textContent = lead.notes || '—';
  el('crm-lead-created').textContent = fmtDate(lead.createdAt);
  
  const projectLink = el('crm-lead-project-link') as HTMLAnchorElement;
  if (lead.projectId) {
    projectLink.textContent = 'Открыть проект';
    projectLink.classList.remove('hidden');
    projectLink.onclick = () => {
      closeCrmModal();
      closeLeadModal();
      // Здесь можно добавить логику открытия проекта
    };
  } else {
    projectLink.classList.add('hidden');
  }

  renderLeadActivities(id);
  modal.style.display = 'flex';
}

function closeLeadModal(): void {
  el('crm-lead-modal').style.display = 'none';
}

function renderLeadActivities(leadId: string): void {
  const activities = listActivities(leadId).slice(0, 10);
  const container = el('crm-activities-list');
  
  if (!activities.length) {
    container.innerHTML = '<div class="text-slate-500 text-center py-4 text-[12px]">Нет активностей</div>';
    return;
  }

  const typeIcons: Record<CrmActivity['type'], string> = {
    call: '📞',
    meeting: '🤝',
    email: '✉️',
    message: '💬',
    note: '📝',
    proposal: '📄',
  };

  container.innerHTML = activities
    .map((act) => `
      <div class="flex items-start gap-2 py-2 border-b border-slate-800 last:border-0">
        <div class="text-[16px]">${typeIcons[act.type]}</div>
        <div class="flex-1 min-w-0">
          <div class="text-[12px] text-white">${act.content}</div>
          <div class="text-[10px] text-slate-500">${fmtDate(act.createdAt)}</div>
        </div>
      </div>
    `)
    .join('');
}

export function setupCrm(): void {
  el('btnCrm').addEventListener('click', openCrmModal);
  el('crm-close').addEventListener('click', closeCrmModal);
  el('crm-modal').addEventListener('click', (e) => {
    if (e.target === el('crm-modal')) closeCrmModal();
  });
  
  el('crm-lead-close').addEventListener('click', closeLeadModal);
  el('crm-lead-modal').addEventListener('click', (e) => {
    if (e.target === el('crm-lead-modal')) closeLeadModal();
  });

  el('crm-add-lead').addEventListener('click', () => {
    const name = prompt('Имя клиента:', '');
    if (!name) return;
    const phone = prompt('Телефон:', '') || '';
    const email = prompt('Email:', '') || '';
    
    createLead({ clientName: name, phone, email });
    renderLeadsList();
    toast('Лид добавлен');
  });

  el('crm-add-task').addEventListener('click', () => {
    const title = prompt('Название задачи:', '');
    if (!title) return;
    
    createTask({ title, dueDate: Date.now() + 86400000 * 3 });
    renderTasksList();
    toast('Задача создана');
  });

  el('crm-refresh').addEventListener('click', () => {
    renderCrmDashboard();
    toast('Данные обновлены');
  });

  /* Привязка текущего проекта к лиду */
  el('crm-link-project').addEventListener('click', () => {
    const projectId = getActiveId();
    if (!projectId) {
      toast('Сначала откройте проект');
      return;
    }
    
    const leadsList = listLeads();
    if (!leadsList.length) {
      toast('Сначала создайте лид');
      return;
    }
    
    const leadNames = leadsList.map((l, i) => `${i + 1}. ${l.clientName}`).join('\n');
    const choice = prompt(`Выберите лид (номер):\n${leadNames}`);
    const idx = choice ? parseInt(choice, 10) - 1 : -1;
    
    if (idx >= 0 && idx < leadsList.length) {
      linkLeadToProject(leadsList[idx].id, projectId);
      toast('Проект привязан к клиенту');
      renderLeadsList();
    }
  });
}
