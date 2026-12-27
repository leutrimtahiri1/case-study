import { Maximize, Minus, Plus } from "lucide-react";
import { MAX_ZOOM, MIN_ZOOM } from "../utils/coordinates";

type Props = {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
};

export function ZoomControls({ zoom, onZoomIn, onZoomOut, onReset }: Props) {
  return (
    <div className="zoom-controls" role="group" aria-label="Zoom">
      <button
        onClick={onZoomIn}
        disabled={zoom >= MAX_ZOOM}
        aria-label="Zoom in"
        title="Zoom in"
      >
        <Plus size={18} />
      </button>
      <output aria-label="Zoom level">{Math.round(zoom * 100)}%</output>
      <button
        onClick={onZoomOut}
        disabled={zoom <= MIN_ZOOM}
        aria-label="Zoom out"
        title="Zoom out"
      >
        <Minus size={18} />
      </button>
      <button
        onClick={onReset}
        aria-label="Fit to screen"
        title="Fit to screen"
      >
        <Maximize size={16} />
      </button>
    </div>
  );
}
