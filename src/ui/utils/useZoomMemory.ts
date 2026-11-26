import { useCallback, useEffect, useState } from 'react';

export const useZoomMemory = (id: string) => {
  const [zoom, setZoom] = useState(localStorage.getItem(`zoom-${id}`));

  useEffect(() => {
    let zoom = localStorage.getItem(`zoom-${id}`);
    if (zoom) {
      setZoom(zoom);
    }
  }, []);

  useEffect(() => {
    if (zoom) localStorage.setItem(`zoom-${id}`, zoom);
  }, [zoom]);

  const handleZoom = useCallback((value: number) => {
    setZoom(`${value}`);
  }, []);

  return {
    zoom: Number(zoom),
    handleZoom,
  };
};
