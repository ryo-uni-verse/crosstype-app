import type { SubjectCode } from "@/lib/subjects";

/** 教科モチーフのモンスター（外部画像を使わず SVG で描く） */
type Palette = { body: string; shade: string; accent: string };

const PALETTES: Record<SubjectCode | "mixed", Palette> = {
  japanese: { body: "#fda4af", shade: "#be123c", accent: "#1f2937" },
  math: { body: "#93c5fd", shade: "#1d4ed8", accent: "#1e3a8a" },
  english: { body: "#d8b4fe", shade: "#7e22ce", accent: "#3b0764" },
  science: { body: "#86efac", shade: "#15803d", accent: "#14532d" },
  social: { body: "#fcd34d", shade: "#b45309", accent: "#78350f" },
  info: { body: "#67e8f9", shade: "#0e7490", accent: "#164e63" },
  cross: { body: "#e2e8f0", shade: "#475569", accent: "#1e293b" },
  mixed: { body: "#cbd5e1", shade: "#475569", accent: "#0f172a" },
};

function Eyes({ y, gap = 18, color }: { y: number; gap?: number; color: string }) {
  return (
    <g>
      <circle cx={60 - gap} cy={y} r={7} fill="#fff" />
      <circle cx={60 + gap} cy={y} r={7} fill="#fff" />
      <circle cx={60 - gap + 1.5} cy={y + 1} r={3.5} fill={color} />
      <circle cx={60 + gap + 1.5} cy={y + 1} r={3.5} fill={color} />
    </g>
  );
}

function Body({ subject, p }: { subject: SubjectCode | "mixed"; p: Palette }) {
  switch (subject) {
    case "japanese": // 墨染めスライム: しずく形 + 筆
      return (
        <g>
          <path d="M60 14c22 28 40 44 40 66a40 30 0 0 1-80 0c0-22 18-38 40-66z" fill={p.body} stroke={p.shade} strokeWidth={3} />
          <path d="M30 96c8 6 52 6 60 0" stroke={p.accent} strokeWidth={4} strokeLinecap="round" fill="none" opacity={0.5} />
          <Eyes y={70} color={p.accent} />
          <path d="M52 86q8 6 16 0" stroke={p.accent} strokeWidth={3} fill="none" strokeLinecap="round" />
          <text x={60} y={52} textAnchor="middle" fontSize={16} fontWeight={700} fill={p.shade}>文</text>
        </g>
      );
    case "math": // 証明ゴーレム: 積み木の体
      return (
        <g>
          <rect x={26} y={26} width={68} height={62} rx={8} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <rect x={14} y={50} width={14} height={30} rx={4} fill={p.shade} />
          <rect x={92} y={50} width={14} height={30} rx={4} fill={p.shade} />
          <rect x={34} y={88} width={18} height={18} rx={3} fill={p.shade} />
          <rect x={68} y={88} width={18} height={18} rx={3} fill={p.shade} />
          <Eyes y={50} color={p.accent} />
          <text x={60} y={80} textAnchor="middle" fontSize={20} fontWeight={700} fill={p.accent}>∑</text>
        </g>
      );
    case "english": // スペルドラゴン: 角と翼
      return (
        <g>
          <path d="M14 58l22-14-6 26zM106 58L84 44l6 26z" fill={p.shade} />
          <ellipse cx={60} cy={66} rx={34} ry={36} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <path d="M42 34l-6-18 14 12zM78 34l6-18-14 12z" fill={p.shade} />
          <Eyes y={58} gap={14} color={p.accent} />
          <path d="M48 82h24l-4 6h-16z" fill="#fff" stroke={p.accent} strokeWidth={2} />
          <text x={60} y={100} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.accent}>ABC</text>
        </g>
      );
    case "science": // フラスコキメラ: フラスコ形
      return (
        <g>
          <path d="M48 14h24v26l30 52a10 10 0 0 1-9 14H27a10 10 0 0 1-9-14l30-52z" fill="#f8fafc" stroke={p.shade} strokeWidth={3} />
          <path d="M30 72h60l12 20a10 10 0 0 1-9 14H27a10 10 0 0 1-9-14z" fill={p.body} />
          <circle cx={48} cy={84} r={3} fill="#fff" />
          <circle cx={70} cy={92} r={4} fill="#fff" />
          <Eyes y={56} gap={12} color={p.accent} />
          <path d="M54 66q6 4 12 0" stroke={p.accent} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      );
    case "social": // 埴輪ナイト: 埴輪の顔 + 兜
      return (
        <g>
          <path d="M30 40a30 26 0 0 1 60 0z" fill={p.shade} />
          <rect x={32} y={36} width={56} height={70} rx={24} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <ellipse cx={47} cy={58} rx={6} ry={8} fill={p.accent} />
          <ellipse cx={73} cy={58} rx={6} ry={8} fill={p.accent} />
          <ellipse cx={60} cy={84} rx={7} ry={9} fill={p.accent} />
          <rect x={18} y={60} width={10} height={30} rx={5} fill={p.body} stroke={p.shade} strokeWidth={2} />
        </g>
      );
    case "info": // バグワーム: 節のある虫
      return (
        <g>
          <circle cx={22} cy={84} r={12} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <circle cx={42} cy={80} r={15} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <circle cx={70} cy={64} r={30} fill={p.body} stroke={p.shade} strokeWidth={3} />
          <path d="M60 36l-8-16M80 36l8-16" stroke={p.shade} strokeWidth={3} strokeLinecap="round" />
          <circle cx={52} cy={20} r={3} fill={p.shade} />
          <circle cx={88} cy={20} r={3} fill={p.shade} />
          <circle cx={60} cy={58} r={6} fill="#fff" />
          <circle cx={82} cy={58} r={6} fill="#fff" />
          <circle cx={61} cy={59} r={3} fill={p.accent} />
          <circle cx={83} cy={59} r={3} fill={p.accent} />
          <text x={71} y={84} textAnchor="middle" fontSize={13} fontWeight={700} fill={p.accent} fontFamily="monospace">{"</>"}</text>
        </g>
      );
    case "cross": // ブリッジゴースト: 吹き出しを持つおばけ
      return (
        <g>
          <path d="M28 100V56a32 32 0 0 1 64 0v44l-10-8-11 8-11-8-11 8-11-8z" fill={p.body} stroke={p.shade} strokeWidth={3} strokeLinejoin="round" />
          <Eyes y={58} gap={13} color={p.accent} />
          <path d="M52 76q8 6 16 0" stroke={p.accent} strokeWidth={3} fill="none" strokeLinecap="round" />
          <rect x={74} y={10} width={38} height={24} rx={8} fill="#fff" stroke={p.shade} strokeWidth={2} />
          <path d="M82 34l-4 8 10-8" fill="#fff" stroke={p.shade} strokeWidth={2} strokeLinejoin="round" />
          <text x={93} y={27} textAnchor="middle" fontSize={12} fontWeight={700} fill={p.accent}>なぜ</text>
        </g>
      );
    case "mixed":
      return (
        <g>
          <path d="M60 16l40 22v44L60 104 20 82V38z" fill={p.body} stroke={p.shade} strokeWidth={3} />
          <path d="M20 38l40 22 40-22M60 60v44" stroke={p.shade} strokeWidth={2} fill="none" />
          <Eyes y={52} gap={14} color={p.accent} />
          <text x={60} y={88} textAnchor="middle" fontSize={18} fontWeight={700} fill={p.accent}>?</text>
        </g>
      );
  }
}

export function MonsterArt({ subject, className }: { subject: SubjectCode | null; className?: string }) {
  const key = subject ?? "mixed";
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <ellipse cx={60} cy={112} rx={36} ry={5} fill="#0f172a" opacity={0.08} />
      <Body subject={key} p={PALETTES[key]} />
    </svg>
  );
}
