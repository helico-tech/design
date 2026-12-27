import * as React from 'react';

export interface SmallWindowProps {
  title: string;
  source: string;
  /** Of the real window, in pixels. */
  width: number;
  height: number;
}

/** A page in a window of a real size, made smaller until it fits. It scrolls as any window does. */
export function SmallWindow({ title, source, width, height }: SmallWindowProps): React.ReactElement {
  const ref = React.useRef<HTMLDivElement>(null);
  const [room, setRoom] = React.useState(0);
  React.useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setRoom(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = Math.min(1, room / width);
  return (
    <div className="small-window" ref={ref} style={{ aspectRatio: `${width} / ${height}`, maxInlineSize: width }}>
      {/* oxlint-disable-next-line react/iframe-missing-sandbox -- Our own page, which needs its scripts and its origin. */}
      {scale > 0 ? <iframe title={title} src={source} style={{ width, height, scale }} /> : null}
    </div>
  );
}
