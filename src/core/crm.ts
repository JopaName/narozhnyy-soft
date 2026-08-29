import { CrmLead, CrmTask, CrmActivity } from './types';
import { storageGet, storageSet } from './native-storage';

const CRM_LEADS_KEY = 'solarstudio_crm_leads_v1';
const CRM_TASKS_KEY = 'solarstudio_crm_tasks_v1';
const CRM_ACTIVITIES_KEY = 'solarstudio_crm_activities_v1';

let leads: CrmLead[] = [];
let tasks: CrmTask[] = [];
let activities: CrmActivity[] = [];

function loadLeads(): CrmLead[] {
  try {
    const raw = storageGet(CRM_LEADS_KEY);
    if (raw) {
      return JSON.parse(raw) as CrmLead[];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function saveLeads(): void {
  try {
    storageSet(CRM_LEADS_KEY, JSON.stringify(leads));
  } catch {
    /* ignore */
  }
}

function loadTasks(): CrmTask[] {
  try {
    const raw = storageGet(CRM_TASKS_KEY);
    if (raw) {
      return JSON.parse(raw) as CrmTask[];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function saveTasks(): void {
  try {
    storageSet(CRM_TASKS_KEY, JSON.stringify(tasks));
  } catch {
    /* ignore */
  }
}

function loadActivities(): CrmActivity[] {
  try {
    const raw = storageGet(CRM_ACTIVITIES_KEY);
    if (raw) {
      return JSON.parse(raw) as CrmActivity[];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function saveActivities(): void {
  try {
    storageSet(CRM_ACTIVITIES_KEY, JSON.stringify(activities));
  } catch {
    /* ignore */
  }
}

export function initCrm(): void {
  leads = loadLeads();
  tasks = loadTasks();
  activities = loadActivities();
}

/* ═══ ЛИДЫ ═══ */
export function listLeads(statusFilter?: CrmLead['status']): CrmLead[] {
  let result = leads.slice().sort((a, b) => b.updatedAt - a.updatedAt);
  if (statusFilter) {
    result = result.filter((l) => l.status === statusFilter);
  }
  return result;
}

export function getLead(id: string): CrmLead | null {
  return leads.find((l) => l.id === id) || null;
}

export function createLead(data: Partial<CrmLead>): CrmLead {
  const now = Date.now();
  const lead: CrmLead = {
    id: 'lead_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    clientName: data.clientName || 'Новый клиент',
    phone: data.phone || '',
    email: data.email || '',
    address: data.address || '',
    status: data.status || 'new',
    source: data.source || 'website',
    budget: data.budget || 0,
    notes: data.notes || '',
    projectId: data.projectId,
    createdAt: now,
    updatedAt: now,
    nextContactDate: data.nextContactDate,
    assignedTo: data.assignedTo || 'manager',
  };
  leads.push(lead);
  saveLeads();
  return lead;
}

export function updateLead(id: string, updates: Partial<CrmLead>): CrmLead | null {
  const idx = leads.findIndex((l) => l.id === id);
  if (idx < 0) return null;
  leads[idx] = { ...leads[idx], ...updates, updatedAt: Date.now() };
  saveLeads();
  return leads[idx];
}

export function deleteLead(id: string): void {
  leads = leads.filter((l) => l.id !== id);
  tasks = tasks.filter((t) => t.leadId !== id);
  activities = activities.filter((a) => a.leadId !== id);
  saveLeads();
  saveTasks();
  saveActivities();
}

export function linkLeadToProject(leadId: string, projectId: string): boolean {
  const lead = getLead(leadId);
  if (!lead) return false;
  updateLead(leadId, { projectId });
  return true;
}

/* ═══ ЗАДАЧИ ═══ */
export function listTasks(leadId?: string): CrmTask[] {
  let result = tasks.slice().sort((a, b) => a.dueDate - b.dueDate);
  if (leadId) {
    result = result.filter((t) => t.leadId === leadId);
  }
  return result;
}

export function createTask(data: Partial<CrmTask>): CrmTask {
  const task: CrmTask = {
    id: 'task_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    leadId: data.leadId || '',
    title: data.title || 'Новая задача',
    description: data.description || '',
    dueDate: data.dueDate || Date.now() + 86400000,
    completed: data.completed || false,
    priority: data.priority || 'medium',
    createdAt: Date.now(),
  };
  tasks.push(task);
  saveTasks();
  return task;
}

export function updateTask(id: string, updates: Partial<CrmTask>): CrmTask | null {
  const idx = tasks.findIndex((t) => t.id === id);
  if (idx < 0) return null;
  tasks[idx] = { ...tasks[idx], ...updates };
  saveTasks();
  return tasks[idx];
}

export function deleteTask(id: string): void {
  tasks = tasks.filter((t) => t.id !== id);
  saveTasks();
}

export function completeTask(id: string): boolean {
  return !!updateTask(id, { completed: true });
}

/* ═══ АКТИВНОСТИ ═══ */
export function listActivities(leadId?: string): CrmActivity[] {
  let result = activities.slice().sort((a, b) => b.createdAt - a.createdAt);
  if (leadId) {
    result = result.filter((a) => a.leadId === leadId);
  }
  return result;
}

export function logActivity(data: Partial<CrmActivity>): CrmActivity {
  const activity: CrmActivity = {
    id: 'act_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
    leadId: data.leadId || '',
    type: data.type || 'note',
    content: data.content || '',
    createdAt: Date.now(),
    createdBy: data.createdBy || 'user',
  };
  activities.push(activity);
  saveActivities();
  return activity;
}

export function deleteActivity(id: string): void {
  activities = activities.filter((a) => a.id !== id);
  saveActivities();
}

/* ═══ СТАТИСТИКА ═══ */
export interface CrmStats {
  totalLeads: number;
  newLeads: number;
  wonLeads: number;
  lostLeads: number;
  pendingTasks: number;
  overdueTasks: number;
}

export function getCrmStats(): CrmStats {
  const now = Date.now();
  return {
    totalLeads: leads.length,
    newLeads: leads.filter((l) => l.status === 'new').length,
    wonLeads: leads.filter((l) => l.status === 'won').length,
    lostLeads: leads.filter((l) => l.status === 'lost').length,
    pendingTasks: tasks.filter((t) => !t.completed).length,
    overdueTasks: tasks.filter((t) => !t.completed && t.dueDate < now).length,
  };
}
