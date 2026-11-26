import { useEffect } from 'react';
import { useViewportSize } from '@mantine/hooks';

const PAGE_PADDING_BOTTOM = 32;

export const useScrollContainerHeight = (
  containerRef: React.RefObject<HTMLDivElement>,
  auto = false,
) => {
  const { height: viewportHeight } = useViewportSize();

  useEffect(() => {
    if (!containerRef.current) return;

    if (!containerRef.current.parentElement?.parentElement) return;

    const resizeObserver = new ResizeObserver(() => {
      if (containerRef.current && !auto) {
        const offsetTop = containerRef.current.getBoundingClientRect().top;
        const height = viewportHeight - offsetTop - PAGE_PADDING_BOTTOM;

        const scrollContainer = containerRef.current
          .children[0] as HTMLDivElement;
        scrollContainer.style.height = `${height}px`;
      }
    });
    resizeObserver.observe(containerRef.current.parentElement?.parentElement);
    return () => resizeObserver.disconnect();
  }, [auto, containerRef, viewportHeight]);
};
