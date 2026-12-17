'use client';

import { useEffect, useRef, useState, type FocusEvent, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { PHONE, PHONE_HREF } from '@/lib/company-facts';
import styles from './ContactForm.module.css';

type Status = 'idle' | 'loading' | 'success' | 'error';
type Field = 'name' | 'email' | 'phone' | 'message';
type Errors = Partial<Record<Field, string>>;

/** Проверка на клиенте повторяет границы ContactSubmissionSchema (lib/admin-schemas). */
const RULES: Record<Field, (value: string) => string | null> = {
  name: (v) => (v ? null : 'Напишите, как к вам обращаться.'),
  email: (v) => {
    if (!v) return 'Укажите почту, чтобы мы могли ответить.';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? null : 'Проверьте адрес: нужен вид name@company.kz.';
  },
  phone: (v) => (!v || v.replace(/\D/g, '').length >= 10 ? null : 'В номере не хватает цифр. Можно оставить пустым.'),
  message: (v) => (v ? null : 'Опишите задачу хотя бы одной фразой.'),
};
const FIELDS = Object.keys(RULES) as Field[];

const SEND_FAILED = 'Заявка не отправилась. Текст остался в форме: попробуйте ещё раз или позвоните нам.';

export default function ContactForm() {
  const form = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [failure, setFailure] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const busy = status === 'loading' || status === 'success';

  /* Пока форма на экране, плавающие кнопки телефона прячутся (QuickActions.module.css) */
  useEffect(() => {
    const el = form.current;
    if (!el) return;
    const root = document.documentElement;
    const seen = new IntersectionObserver(
      (entries) => root.toggleAttribute('data-request-form', entries.at(-1)!.isIntersecting),
      { rootMargin: '-25% 0px 0px' },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      root.removeAttribute('data-request-form');
    };
  }, []);

  const valueOf = (data: FormData, field: string) => String(data.get(field) ?? '').trim();

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const data = new FormData(el);

    const found: Errors = {};
    for (const field of FIELDS) {
      const error = RULES[field](valueOf(data, field));
      if (error) found[field] = error;
    }
    setErrors(found);
    setFailure('');
    const first = FIELDS.find((field) => found[field]);
    if (first) {
      setStatus('idle');
      (el.elements.namedItem(first) as HTMLElement).focus();
      return;
    }

    const workType = valueOf(data, 'workType');
    const message = valueOf(data, 'message');
    setStatus('loading');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: valueOf(data, 'name'),
          email: valueOf(data, 'email'),
          phone: valueOf(data, 'phone'),
          // Тип работ уходит в начале сообщения — без изменения схемы API/БД.
          message: workType ? `[${workType}] ${message}` : message,
          comment_2: valueOf(data, 'comment_2'),
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setFailure(json?.error || SEND_FAILED);
        setStatus('error');
        return;
      }
      setStatus('success');
      el.reset();
    } catch {
      setFailure(SEND_FAILED);
      setStatus('error');
    }
  }

  /** Ошибку показываем, когда из поля вышли, и убираем, как только исправили. */
  const check = (e: FocusEvent<HTMLFormElement> | FormEvent<HTMLFormElement>, leaving: boolean) => {
    const input = e.target as unknown as HTMLInputElement;
    const field = input.name as Field;
    if (!(field in RULES)) return;
    const error = RULES[field](input.value.trim());
    setErrors((was) => {
      if (!error) return was[field] ? { ...was, [field]: undefined } : was;
      // Пустое поле при выходе не ругаем: человек мог просто пройти мимо
      return leaving && input.value.trim() ? { ...was, [field]: error } : was;
    });
  };

  const control = (field: Field) => ({
    id: field,
    name: field,
    disabled: busy,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
  });

  return (
    <form
      ref={form}
      className={styles.form}
      onSubmit={handleSubmit}
      onBlur={(e) => check(e, true)}
      onInput={(e) => check(e, false)}
      noValidate
      aria-busy={status === 'loading'}
    >
      <div className={styles.row}>
        <FieldRow id="name" label="Имя" required error={errors.name}>
          <input
            {...control('name')}
            type="text"
            className={styles.input}
            placeholder="Ваше имя"
            autoComplete="name"
            autoCapitalize="words"
            enterKeyHint="next"
            maxLength={300}
            required
          />
        </FieldRow>
        <FieldRow id="email" label="Email" required error={errors.email}>
          <input
            {...control('email')}
            type="email"
            inputMode="email"
            className={styles.input}
            placeholder="email@company.kz"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            enterKeyHint="next"
            required
          />
        </FieldRow>
      </div>

      <FieldRow id="phone" label="Телефон" error={errors.phone}>
        <input
          {...control('phone')}
          type="tel"
          inputMode="tel"
          className={styles.input}
          placeholder="+7 (___) ___-__-__"
          autoComplete="tel"
          enterKeyHint="next"
          maxLength={50}
        />
      </FieldRow>

      <FieldRow id="workType" label="Тип работ">
        <select id="workType" name="workType" className={styles.input} defaultValue="" disabled={busy}>
          <option value="">Не выбран</option>
          <option value="Проектирование">Проектирование и изыскания</option>
          <option value="СМР">Строительно-монтажные работы</option>
          <option value="Обслуживание">Обслуживание и текущее содержание</option>
          <option value="Технадзор">Технадзор / обследование зданий</option>
          <option value="Другое">Другое</option>
        </select>
      </FieldRow>

      <FieldRow id="message" label="Сообщение" required error={errors.message}>
        <textarea
          {...control('message')}
          className={styles.textarea}
          placeholder="Опишите ваш проект или задайте вопрос..."
          rows={5}
          maxLength={4900}
          required
        />
      </FieldRow>

      {/* Honeypot: invisible to humans, bots tend to fill it. */}
      <div className={styles.honeypot} aria-hidden="true">
        {/* Имя, которое не узнают менеджеры паролей: «website» они заполняли сами,
            и заявка живого человека пропадала */}
        <label htmlFor="comment_2">Не заполняйте это поле</label>
        <input
          id="comment_2"
          name="comment_2"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          data-1p-ignore=""
          data-lpignore="true"
          data-bwignore=""
        />
      </div>

      {/* Обе области стоят в разметке заранее: иначе скринридер не прочтёт появившийся текст */}
      <div className={styles.live}>
        <div role="alert">
          {status === 'error' && (
            <div className={`${styles.feedback} ${styles.feedback_error}`}>
              <span className={styles.feedbackIcon} aria-hidden="true">!</span>
              <span>
                {failure}{' '}
                <a href={PHONE_HREF} className={styles.feedbackPhone}>{PHONE}</a>
              </span>
            </div>
          )}
        </div>
        <div role="status">
          {status === 'success' && (
            <div className={`${styles.feedback} ${styles.feedback_success}`}>
              <span className={styles.feedbackIcon} aria-hidden="true">✓</span>
              Спасибо! Ваша заявка принята. Мы свяжемся с вами в ближайшее время.
            </div>
          )}
        </div>
      </div>

      <button type="submit" className={`btn btn-primary ${styles.submit}`} disabled={busy}>
        {status === 'loading' ? (
          <>
            <span className={styles.spinner} />
            Отправка...
          </>
        ) : status === 'success' ? (
          '✓ Заявка отправлена'
        ) : (
          <>
            Отправить заявку
            <svg viewBox="0 0 16 16" fill="none" width="16" height="16" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </>
        )}
      </button>

      <p className={styles.privacy}>
        Нажимая кнопку, вы соглашаетесь с{' '}
        <Link href="/privacy">политикой конфиденциальности</Link>.
      </p>
    </form>
  );
}

function FieldRow({ id, label, required, error, children }: {
  id: string; label: string; required?: boolean; error?: string; children: ReactNode;
}) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {required && <span className={styles.required} aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p id={`${id}-error`} className={styles.fieldError}>{error}</p>}
    </div>
  );
}
