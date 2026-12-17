import { statSync } from 'node:fs';
import { join } from 'node:path';

/* Размер брошюры берём с диска, а не из константы: файл пересобирается
   `npm run build:pdf`, и захардкоженное число устаревает молча (до 26.07.2026
   в кнопке стояло «8 МБ» при реальных 24,7 МБ). Возвращаем null, если файла
   нет, — тогда просто не показываем размер. */
export function portfolioSizeMb(): string | null {
  try {
    const bytes = statSync(join(process.cwd(), 'public', 'portfolio.pdf')).size;
    return (bytes / (1024 * 1024)).toFixed(0);
  } catch {
    return null;
  }
}
