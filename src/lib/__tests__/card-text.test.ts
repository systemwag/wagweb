import { describe, expect, it } from 'vitest';
import { realDescription, yearLabel } from '@/lib/card-text';

describe('realDescription', () => {
  it.each([
    ['Описание проекта', 'Проект сухого порта "Бакты"'],
    ['Описание Кеден сервис', 'Кеден сервис'],
    ['  описание ', 'Мост'],
    ['Мост.', 'Мост'],
    ['', 'Мост'],
    [null, 'Мост'],
  ])('отсеивает заглушку %j', (text, title) => {
    expect(realDescription(text, title)).toBeNull();
  });

  it('оставляет настоящий текст, даже если он начинается со слова «Описание»', () => {
    const text = 'Описание проекта: подъездной путь 400 м.';
    expect(realDescription(` ${text} `, 'Путь')).toBe(text);
  });
});

describe('yearLabel', () => {
  it('говорит о завершении только у завершённых', () => {
    expect(yearLabel('completed')).toBe('Год завершения');
    expect(yearLabel('in-progress')).toBe('Год работ');
    expect(yearLabel('planned')).toBe('Плановый год');
  });
});
