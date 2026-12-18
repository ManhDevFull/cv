import { ArrowLeft, ArrowRight, Box } from "lucide-react";
import type { Language } from "@/data/portfolio";
const text = {
  vi: [
    "Xem 3D",
    "Kéo để xoay",
    "Đang tải mô hình…",
    "Không thể mở 3D trên thiết bị này.",
    "Sang trái",
    "Sang phải",
  ],
  en: [
    "View in 3D",
    "Drag to rotate",
    "Loading model…",
    "3D is unavailable on this device.",
    "Turn left",
    "Turn right",
  ],
  ru: [
    "Смотреть в 3D",
    "Тяните для поворота",
    "Загрузка…",
    "3D недоступно на этом устройстве.",
    "Влево",
    "Вправо",
  ],
};
export function Viewer({ lang, id }: { lang: Language; id: string }) {
  const [view, drag, loading, error, left, right] = text[lang];
  const device =
    id === "profile" ? "Badge" : id === "matix" ? "Phone" : "Laptop";
  return (
    <div
      className="device"
      data-object={device}
      data-model="/devices.glb"
      data-image={id === "profile" ? undefined : "/" + id + ".webp"}
      data-loading={loading}
      data-error={error}
    >
      <button className="launch">
        <Box /> {view}
      </button>
      <output aria-live="polite" />
      <div className="turns" hidden>
        <button aria-label={left} data-turn="-.28">
          <ArrowLeft />
        </button>
        <span>{drag}</span>
        <button aria-label={right} data-turn=".28">
          <ArrowRight />
        </button>
      </div>
    </div>
  );
}
