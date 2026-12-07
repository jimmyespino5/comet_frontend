import { useEffect, useRef } from 'react';

/**
 * Repite una consulta cada `intervalMs` mientras la pestaña esté visible.
 *  - Si la pestaña pasa a segundo plano, se pausa (no gasta datos ni servidor) y al volver consulta enseguida.
 *  - Nunca hay dos consultas a la vez: la siguiente se programa cuando termina la anterior.
 *  - La primera carga la hace quien usa el hook; aquí solo se programan las siguientes.
 */
export const usePolling = (task: () => Promise<unknown> | void, intervalMs: number, enabled = true): void => {
  const taskRef = useRef(task);
  taskRef.current = task;

  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let running = false;

    const schedule = () => {
      clearTimeout(timer);
      if (!cancelled && document.visibilityState === 'visible') {
        timer = setTimeout(tick, intervalMs);
      }
    };

    const tick = async () => {
      if (cancelled || running) return;
      running = true;
      try {
        await taskRef.current();
      } catch {
        // Si falla (por ejemplo, sin conexión), el siguiente ciclo lo reintenta
      } finally {
        running = false;
      }
      schedule();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timer);
        tick();
      } else {
        clearTimeout(timer);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    schedule();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [intervalMs, enabled]);
};
