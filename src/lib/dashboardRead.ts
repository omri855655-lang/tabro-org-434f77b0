// Bound the whole read, even if the SDK is still waiting for an auth token before fetch.
export async function dashboardRead<T>(
  parent: AbortSignal, run: (signal: AbortSignal) => PromiseLike<T>, limitMs = 12000,
): Promise<T> {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (parent.aborted) cancel();
  else parent.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, limitMs);
  let stop: () => void;
  try {
    const interrupted = new Promise<never>((_, reject) => {
      stop = () => reject(new Error('Dashboard read interrupted'));
      if (controller.signal.aborted) stop();
      else controller.signal.addEventListener('abort', stop, { once: true });
    });
    return await Promise.race([interrupted, Promise.resolve().then(() => {
      if (controller.signal.aborted) throw new Error('Dashboard read interrupted');
      return run(controller.signal);
    })]);
  } finally {
    clearTimeout(timer);
    parent.removeEventListener('abort', cancel);
    controller.signal.removeEventListener('abort', stop!);
  }
}

export const readCopy = {
  he: ['הנתונים לא נטענו כרגע.', 'ניסיון נוסף', 'מוצגים הנתונים מהטעינה האחרונה.'],
  en: ['Data is temporarily unavailable.', 'Try again', 'Showing the last loaded data.'],
  ar: ['تعذّر تحميل البيانات الآن.', 'إعادة المحاولة', 'تُعرض آخر بيانات تم تحميلها.'],
  es: ['No se han podido cargar los datos.', 'Reintentar', 'Se muestran los últimos datos cargados.'],
  ru: ['Не удалось загрузить данные.', 'Повторить', 'Показаны последние загруженные данные.'],
  zh: ['暂时无法加载数据。', '重试', '当前显示上次加载的数据。'],
} as const;
