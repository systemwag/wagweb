import { describe, expect, it } from 'vitest';
import { glue, tie } from '../typo';

const NB = String.fromCharCode(0xa0);
const JOIN = String.fromCharCode(0x2060);
const show = (s: string) => tie(s).replaceAll(NB, '_').replaceAll(JOIN, '+');

describe('tie', () => {
  it('держит предлоги и союзы со следующим словом', () => {
    expect(show('Документы для тендера и аккредитации')).toBe('Документы для_тендера и_аккредитации');
    expect(show('Прокладка и в том числе')).toBe('Прокладка и_в_том числе');
  });
  it('не рвёт число с единицей, порядковое число и номер', () => {
    expect(show('3,1 км')).toBe('3,1_км');
    expect(show('АО «Уральская Сталь» (1-й этап)')).toBe('АО_«Уральская Сталь» (1-й_этап)');
    expect(show('путей № 14–16 — АМК')).toBe('путей №_14–+16_— АМК');
  });
  it('не разрывает «ж/д»', () => {
    expect(show('ж/д пути')).toBe('ж/+д пути');
  });
  it('glue меняет одни пробелы: поиск по странице находит «ж/д» и «14–16»', () => {
    const s = 'Ремонт ж/д путей № 14–16 — ТОО «Агран»';
    expect(glue(s).replaceAll(NB, ' ')).toBe(s);
    expect(glue(s).replaceAll(NB, '_')).toBe('Ремонт ж/д путей №_14–16_— ТОО_«Агран»');
  });
  it('не меняет слова, которые лишь начинаются как единица или предлог', () => {
    expect(show('5 миллионов')).toBe('5 миллионов');
    expect(show('сводный план')).toBe('сводный план');
  });
  it('не трогает буквы: только пробелы', () => {
    const s = 'Строительство школы на 100 мест в с. Жаныс би';
    expect(tie(s).replaceAll(NB, ' ').replaceAll(JOIN, '')).toBe(s);
    expect(show(s)).toBe('Строительство школы на_100_мест в_с._Жаныс би');
  });
});
