/* Флоу создания проекта: экран приветствия → выбор «своя схема» / «найти на карте» */

import { el, toast } from '../core/utils';
import { state } from '../core/state';
import { setTool } from './toolbar';
import { startBlankScheme } from './app';
import { openMapMode } from './map-browser';

function closeModal(): void {
  el('start-modal').style.display = 'none';
}

export function setupStartFlow(): void {
  el('esCreate').addEventListener('click', () => {
    el('start-modal').style.display = 'flex';
  });
  el('start-close').addEventListener('click', closeModal);
  el('start-modal').addEventListener('click', (e) => {
    if (e.target === el('start-modal')) closeModal();
  });

  el('startScheme').addEventListener('click', () => {
    closeModal();
    startBlankScheme();
    setTool('roof');
    /* Подсказка для новичков — пошаговый онбординг */
    toast('✏️ Шаг 1: Кликните по первому углу крыши');
    setTimeout(() => {
      if (state.tool === 'roof' && state.tempRoof.length === 0) {
        toast('✏️ Кликните ещё раз — второй угол (прямой угол автоматически)');
        setTimeout(() => {
          if (state.tool === 'roof' && state.tempRoof.length < 3) {
            toast('👍 Отлично! Продолжайте обводить крышу по периметру');
          }
        }, 2500);
      }
    }, 2000);
  });

  el('startMap').addEventListener('click', () => {
    closeModal();
    startBlankScheme();
    void openMapMode(44.5583, 38.0749);
    toast('🛰 Введите адрес или найдите крышу на карте — затем 📌 «Использовать место»');
  });
}
