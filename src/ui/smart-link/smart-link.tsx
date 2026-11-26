import Link from 'next/link';
import { useRouter } from 'next/router';
import { AnchorHTMLAttributes, ComponentProps, CSSProperties, forwardRef, MouseEvent, ReactNode } from 'react';

type NextLinkProps = ComponentProps<typeof Link>;
type LinkOnly = Pick<NextLinkProps, 'href' | 'replace' | 'scroll' | 'shallow' | 'prefetch' | 'locale'>;

export interface SmartLinkProps extends LinkOnly, Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> {
  children: ReactNode;
  onClick?: (e: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * SPA-навигация для обычного (немодифицированного) клика. По умолчанию
   * router.push. Передайте свою функцию, чтобы прогнать переход через гард
   * (например, проверку несохранённых изменений). Модифицированные клики
   * (Ctrl/Cmd/Shift/средняя кнопка) сюда не попадают — их отдаём браузеру,
   * чтобы он открыл ссылку в новой вкладке/окне.
   */
  onNavigate?: (href: string) => void;
  className?: string;
  style?: CSSProperties;
}

/**
 * Клик, которым пользователь просит открыть ссылку в новой вкладке/окне:
 * Ctrl (Windows/Linux), Cmd (Mac), Shift (новое окно) либо не левая кнопка.
 * Вынесено наружу, чтобы то же поведение можно было повторить там, где
 * обернуть содержимое в <a> нельзя (например, строка таблицы <tr>).
 */
export const isModifiedClick = (
  e: Pick<
    MouseEvent<Element>,
    'ctrlKey' | 'metaKey' | 'shiftKey' | 'button'
  >,
): boolean => e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0;

/**
 * Ссылка с SPA-навигацией и честным поведением модифицированных кликов.
 * Атрибуты якоря (data-*, aria-*, title) кладутся на <a>: при legacyBehavior Next не
 * пробрасывает лишние пропсы Link на ребёнка. forwardRef — чтобы Tooltip/Popover
 * Mantine получали DOM-элемент.
 */
export const SmartLink = forwardRef<HTMLAnchorElement, SmartLinkProps>(function SmartLink(
  { href, replace, scroll, shallow, prefetch, locale, children, onClick, onNavigate, className, style, ...anchor },
  ref,
) {
  const router = useRouter();

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    // Вызываем пользовательский обработчик, если есть
    onClick?.(e);

    // Если пользовательский обработчик предотвратил дефолтное поведение,
    // не продолжаем обработку
    if (e.defaultPrevented) {
      return;
    }

    // Для модифицированных кликов позволяем браузеру обработать стандартно
    if (isModifiedClick(e)) {
      // НЕ вызываем preventDefault() - браузер сам откроет в новой вкладке
      return;
    }

    // Для обычных кликов — SPA-навигация: через onNavigate (если передан —
    // например, с гардом несохранённых изменений), иначе router.push.
    e.preventDefault();
    if (onNavigate) {
      onNavigate(typeof href === 'string' ? href : String(href));
    } else {
      router.push(href);
    }
  };

  // Без className навязываем «наследовать оформление текста» (как было), чтобы
  // ссылка не выглядела дефолтным синим подчёркнутым <a>. С className оформление
  // задаёт потребитель — не переопределяем инлайном, иначе класс не применится.
  const baseStyle: CSSProperties | undefined = className
    ? undefined
    : { textDecoration: 'inherit', color: 'inherit' };

  // Используем legacyBehavior для явного контроля над <a> тегом
  // Это критично для корректной работы с модифицированными кликами
  return (
    <Link href={href} replace={replace} scroll={scroll} shallow={shallow} prefetch={prefetch} locale={locale} legacyBehavior passHref>
      <a ref={ref} onClick={handleClick} className={className} style={{ ...baseStyle, ...style }} {...anchor}>
        {children}
      </a>
    </Link>
  );
});
