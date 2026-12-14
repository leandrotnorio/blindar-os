import type { ReactNode } from 'react';
import type { CategoryId } from '@blindar/quote-rules';

/**
 * Desenhos técnicos ilustrativos de cada modelo, no padrão visual da Blindar:
 * traço carvão, vidro em azul translúcido, ferragens em champagne.
 * São esquemas para ajudar na escolha, não projetos.
 */

const LINE = 'var(--color-carvao)';
const GLASS = 'var(--color-azul)';
const GLASS_LIGHT = 'var(--color-brand-100)';

/** Vidro claro (azulado) para peças comuns; azul escuro para vidros refletivos. */
function glass(tone: number) {
  return tone >= 0.3
    ? { fill: GLASS, fillOpacity: tone }
    : { fill: GLASS_LIGHT, fillOpacity: Math.min(1, 0.45 + tone * 2.5) };
}
const METAL = 'var(--color-champagne)';
const SOFT = 'var(--color-prata)';
const FLOOR = 112;
const CEIL = 12;

// ── Peças básicas ────────────────────────────────────────────────────────────

function Pane({
  x,
  y,
  w,
  h,
  tone = 0.1,
  dashed = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  tone?: number;
  dashed?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        {...glass(tone)}
        stroke={LINE}
        strokeWidth={1.5}
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      <path
        d={`M${x + w * 0.18} ${y + h * 0.32} L${x + w * 0.42} ${y + h * 0.1}`}
        stroke="#fff"
        strokeOpacity={0.9}
        strokeWidth={2}
        strokeLinecap="round"
      />
      <path
        d={`M${x + w * 0.18} ${y + h * 0.46} L${x + w * 0.56} ${y + h * 0.12}`}
        stroke="#fff"
        strokeOpacity={0.6}
        strokeWidth={1.2}
        strokeLinecap="round"
      />
    </g>
  );
}

function Floor() {
  return <line x1={8} x2={152} y1={FLOOR} y2={FLOOR} stroke={SOFT} strokeWidth={2} />;
}

function Ceiling() {
  return (
    <line
      x1={8}
      x2={152}
      y1={CEIL}
      y2={CEIL}
      stroke={SOFT}
      strokeWidth={1.5}
      strokeDasharray="5 4"
    />
  );
}

function Wall({ x }: { x: number }) {
  return <rect x={x} y={CEIL} width={6} height={FLOOR - CEIL} fill={SOFT} fillOpacity={0.45} />;
}

function Arrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  const dir = x2 > x1 ? 1 : -1;
  return (
    <g stroke={METAL} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <line x1={x1} x2={x2} y1={y} y2={y} />
      <path d={`M${x2 - 5 * dir} ${y - 4} L${x2} ${y} L${x2 - 5 * dir} ${y + 4}`} />
    </g>
  );
}

function Handle({ x, y, h = 16 }: { x: number; y: number; h?: number }) {
  return <rect x={x} y={y} width={3} height={h} rx={1.5} fill={METAL} />;
}

function Swing({
  cx,
  cy,
  r,
  from,
  to,
}: {
  cx: number;
  cy: number;
  r: number;
  from: number;
  to: number;
}) {
  const a = (deg: number) => (deg * Math.PI) / 180;
  const x1 = cx + r * Math.cos(a(from));
  const y1 = cy + r * Math.sin(a(from));
  const x2 = cx + r * Math.cos(a(to));
  const y2 = cy + r * Math.sin(a(to));
  return (
    <path
      d={`M${x1} ${y1} A${r} ${r} 0 0 ${to > from ? 1 : 0} ${x2} ${y2}`}
      stroke={METAL}
      strokeWidth={1.5}
      strokeDasharray="3 3"
      fill="none"
    />
  );
}

function Rail({ x, w, y }: { x: number; w: number; y: number }) {
  return <rect x={x} y={y} width={w} height={4} rx={1} fill={METAL} />;
}

function Frame({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <rect x={x} y={y} width={w} height={h} fill="none" stroke={LINE} strokeWidth={4} />;
}

/** Amostra de vidro em perspectiva, para os tipos de vidro. */
function Sample({ tone = 0.12, children }: { tone?: number; children?: ReactNode }) {
  return (
    <g>
      <path d="M40 24 L118 14 L118 98 L40 108 Z" {...glass(tone)} stroke={LINE} strokeWidth={1.5} />
      <path
        d="M118 14 L124 18 L124 102 L118 98"
        {...glass(tone + 0.15)}
        stroke={LINE}
        strokeWidth={1.2}
      />
      <path
        d="M52 44 L78 22 M52 58 L92 24"
        stroke="#fff"
        strokeOpacity={0.9}
        strokeWidth={2}
        strokeLinecap="round"
      />
      {children}
    </g>
  );
}

function Mirror({
  x,
  y,
  w,
  h,
  bevel = false,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  bevel?: boolean;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={SOFT}
        fillOpacity={0.55}
        stroke={LINE}
        strokeWidth={1.5}
      />
      {bevel ? (
        <rect
          x={x + 5}
          y={y + 5}
          width={w - 10}
          height={h - 10}
          fill="none"
          stroke="#fff"
          strokeWidth={1.5}
        />
      ) : null}
      <path
        d={`M${x + w * 0.15} ${y + h * 0.4} L${x + w * 0.5} ${y + h * 0.1} M${x + w * 0.15} ${y + h * 0.58} L${x + w * 0.68} ${y + h * 0.12}`}
        stroke="#fff"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </g>
  );
}

function Posts({ xs, top, bottom }: { xs: number[]; top: number; bottom: number }) {
  return (
    <g>
      {xs.map((x) => (
        <rect key={x} x={x - 2} y={top} width={4} height={bottom - top} fill={METAL} />
      ))}
    </g>
  );
}

// ── Modelos ──────────────────────────────────────────────────────────────────

const DRAWINGS: Record<string, () => ReactNode> = {
  // Vidros e espelhos
  'vidros-espelhos:temperado': () => (
    <Sample>
      <circle cx={104} cy={88} r={6} fill="none" stroke={METAL} strokeWidth={1.5} />
      <text x={104} y={91} textAnchor="middle" fontSize={7} fill={METAL} fontWeight={700}>
        T
      </text>
    </Sample>
  ),
  'vidros-espelhos:laminado': () => (
    <g>
      <Sample tone={0.1} />
      <path
        d="M46 26 L124 16 L124 100 L46 110 Z"
        fill="none"
        stroke={METAL}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
    </g>
  ),
  'vidros-espelhos:temperado-laminado': () => (
    <g>
      <Sample tone={0.14}>
        <circle cx={104} cy={88} r={6} fill="none" stroke={METAL} strokeWidth={1.5} />
        <text x={104} y={91} textAnchor="middle" fontSize={7} fill={METAL} fontWeight={700}>
          T
        </text>
      </Sample>
      <path
        d="M46 26 L124 16 L124 100 L46 110 Z"
        fill="none"
        stroke={METAL}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
    </g>
  ),
  'vidros-espelhos:comum': () => <Sample tone={0.16} />,
  'vidros-espelhos:extra-clear': () => (
    <Sample tone={0.04}>
      <path d="M98 34 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill={METAL} />
    </Sample>
  ),
  'vidros-espelhos:reflecta': () => (
    <Sample tone={0.45}>
      <path d="M60 80 L100 64 M60 92 L110 72" stroke="#fff" strokeOpacity={0.7} strokeWidth={1.5} />
    </Sample>
  ),
  'vidros-espelhos:serigrafado': () => (
    <Sample tone={0.1}>
      {[0, 1, 2, 3, 4, 5].map((row) =>
        [0, 1, 2, 3, 4].map((col) => (
          <circle
            key={`${row}-${col}`}
            cx={52 + col * 14}
            cy={46 + row * 11 - col * 1.6}
            r={2.2}
            fill={LINE}
            fillOpacity={0.55}
          />
        )),
      )}
    </Sample>
  ),
  'vidros-espelhos:espelho': () => <Mirror x={40} y={18} w={80} h={90} />,
  'vidros-espelhos:espelho-bisotado': () => <Mirror x={40} y={18} w={80} h={90} bevel />,
  'vidros-espelhos:especial': () => (
    <g>
      <path
        d="M40 30 Q80 6 120 30 L120 100 Q80 120 40 100 Z"
        {...glass(0.14)}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <path d="M54 50 L80 26" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <path d="M100 52 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" fill={METAL} />
    </g>
  ),

  // Box de banheiro
  'box-banheiro:correr': () => (
    <g>
      <Floor />
      <Wall x={14} />
      <Wall x={140} />
      <Rail x={20} w={120} y={22} />
      <Pane x={22} y={26} w={64} h={84} />
      <Pane x={74} y={28} w={64} h={82} tone={0.16} />
      <Handle x={80} y={60} />
      <Arrow x1={110} x2={88} y={18} />
    </g>
  ),
  'box-banheiro:abrir': () => (
    <g>
      <Floor />
      <Wall x={14} />
      <Wall x={140} />
      <Pane x={22} y={26} w={50} h={84} />
      <Pane x={76} y={26} w={60} h={84} tone={0.16} />
      <rect x={76} y={34} width={4} height={6} fill={METAL} />
      <rect x={76} y={94} width={4} height={6} fill={METAL} />
      <Handle x={128} y={58} />
      <Swing cx={78} cy={FLOOR} r={58} from={0} to={-42} />
    </g>
  ),
  'box-banheiro:frontal': () => (
    <g>
      <Floor />
      <Wall x={14} />
      <Wall x={140} />
      <Pane x={20} y={26} w={120} h={84} />
      <line x1={80} x2={80} y1={26} y2={110} stroke={LINE} strokeWidth={1} strokeOpacity={0.5} />
      <Handle x={84} y={60} />
    </g>
  ),
  'box-banheiro:canto': () => (
    <g>
      <Floor />
      <path d="M30 104 L30 22 L80 34 L80 112 Z" {...glass(0.1)} stroke={LINE} strokeWidth={1.5} />
      <path
        d="M80 34 L132 22 L132 104 L80 112 Z"
        {...glass(0.16)}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <path d="M40 50 L60 32 M92 52 L116 32" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <Handle x={76} y={62} />
      <Handle x={83} y={62} />
    </g>
  ),
  'box-banheiro:ate-o-teto': () => (
    <g>
      <Ceiling />
      <Floor />
      <Wall x={14} />
      <Wall x={140} />
      <Pane x={20} y={CEIL} w={60} h={FLOOR - CEIL} />
      <Pane x={72} y={CEIL + 2} w={66} h={FLOOR - CEIL - 2} tone={0.16} />
      <Handle x={78} y={58} />
    </g>
  ),
  'box-banheiro:especial': () => (
    <g>
      <Floor />
      <path
        d="M24 110 L24 28 Q80 4 136 28 L136 110"
        {...glass(0.12)}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <path d="M40 54 L64 28" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      <Handle x={78} y={58} />
    </g>
  ),

  // Portas e divisórias
  'portas-divisorias:porta-vidro': () => (
    <g>
      <Floor />
      <Wall x={30} />
      <Wall x={124} />
      <Pane x={38} y={18} w={84} h={92} />
      <rect x={40} y={26} width={4} height={8} fill={METAL} />
      <rect x={40} y={94} width={4} height={8} fill={METAL} />
      <Handle x={110} y={52} h={22} />
    </g>
  ),
  'portas-divisorias:divisoria': () => (
    <g>
      <Ceiling />
      <Floor />
      {[14, 50, 86, 122].map((x) => (
        <Pane key={x} x={x} y={CEIL} w={34} h={FLOOR - CEIL} />
      ))}
    </g>
  ),
  'portas-divisorias:porta-correr': () => (
    <g>
      <Floor />
      <Wall x={18} />
      <Rail x={20} w={130} y={18} />
      <circle cx={52} cy={25} r={3} fill={METAL} />
      <circle cx={110} cy={25} r={3} fill={METAL} />
      <Pane x={36} y={24} w={88} h={86} />
      <Handle x={42} y={56} h={22} />
      <Arrow x1={112} x2={146} y={64} />
    </g>
  ),
  'portas-divisorias:porta-pivotante': () => (
    <g>
      <Floor />
      <Ceiling />
      <Pane x={40} y={CEIL + 4} w={80} h={FLOOR - CEIL - 6} />
      <circle cx={56} cy={CEIL + 4} r={3.5} fill={METAL} />
      <circle cx={56} cy={FLOOR - 2} r={3.5} fill={METAL} />
      <line x1={56} x2={56} y1={CEIL + 4} y2={FLOOR - 2} stroke={METAL} strokeDasharray="3 3" />
      <Handle x={110} y={44} h={34} />
      <Swing cx={56} cy={FLOOR - 2} r={64} from={0} to={-30} />
    </g>
  ),
  'portas-divisorias:ferragens-especiais': () => (
    <g>
      <Floor />
      <Wall x={30} />
      <Wall x={124} />
      <Pane x={38} y={18} w={84} h={92} />
      <rect x={108} y={30} width={5} height={64} rx={2.5} fill={METAL} />
      <rect x={96} y={58} width={8} height={12} rx={2} fill={LINE} />
      <rect x={40} y={24} width={10} height={6} fill={METAL} />
      <rect x={40} y={98} width={10} height={6} fill={METAL} />
    </g>
  ),

  // Esquadrias
  'esquadrias:janela': () => (
    <g>
      <rect x={14} y={14} width={132} height={98} fill={SOFT} fillOpacity={0.25} />
      <Frame x={30} y={28} w={100} h={70} />
      <Pane x={32} y={30} w={50} h={66} />
      <Pane x={78} y={30} w={50} h={66} tone={0.16} />
      <Handle x={84} y={56} h={12} />
      <rect x={26} y={98} width={108} height={5} fill={LINE} />
    </g>
  ),
  'esquadrias:porta-aluminio': () => (
    <g>
      <Floor />
      <Frame x={36} y={14} w={88} h={98} />
      <Pane x={38} y={16} w={42} h={94} />
      <Pane x={80} y={16} w={42} h={94} tone={0.16} />
      <line x1={36} x2={124} y1={62} y2={62} stroke={LINE} strokeWidth={3} />
      <Handle x={84} y={54} />
    </g>
  ),
  'esquadrias:sistema-correr': () => (
    <g>
      <Floor />
      <Frame x={10} y={14} w={140} h={98} />
      <Pane x={12} y={16} w={36} h={94} />
      <Pane x={44} y={16} w={36} h={94} tone={0.16} />
      <Pane x={80} y={16} w={36} h={94} tone={0.16} />
      <Pane x={112} y={16} w={36} h={94} />
      <Arrow x1={70} x2={52} y={64} />
      <Arrow x1={90} x2={108} y={64} />
    </g>
  ),

  // Guarda-corpos
  'guarda-corpos:sacada': () => (
    <g>
      <rect x={8} y={84} width={144} height={10} fill={SOFT} />
      <Pane x={14} y={40} w={64} h={44} />
      <Pane x={82} y={40} w={64} h={44} />
      <rect x={10} y={34} width={140} height={5} rx={2} fill={METAL} />
      <rect x={8} y={94} width={144} height={18} fill={SOFT} fillOpacity={0.4} />
    </g>
  ),
  'guarda-corpos:escada': () => (
    <g>
      <path
        d="M10 112 L10 100 L36 100 L36 88 L62 88 L62 76 L88 76 L88 64 L114 64 L114 52 L150 52 L150 112 Z"
        fill={SOFT}
        fillOpacity={0.5}
      />
      <path
        d="M14 100 L14 64 L146 18 L146 52 L114 52 L114 64 L88 64 L88 76 L62 76 L62 88 L36 88 L36 100 Z"
        {...glass(0.12)}
        stroke={LINE}
        strokeWidth={1.5}
      />
      <path d="M12 58 L148 11" stroke={METAL} strokeWidth={4} strokeLinecap="round" />
      <path d="M40 70 L70 50" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  'guarda-corpos:mezanino': () => (
    <g>
      <rect x={8} y={60} width={144} height={10} fill={SOFT} />
      <Pane x={12} y={22} w={44} h={38} />
      <Pane x={58} y={22} w={44} h={38} />
      <Pane x={104} y={22} w={44} h={38} />
      <Posts xs={[57, 103]} top={20} bottom={60} />
      <Floor />
      <line x1={20} x2={20} y1={70} y2={112} stroke={SOFT} strokeWidth={4} />
      <line x1={140} x2={140} y1={70} y2={112} stroke={SOFT} strokeWidth={4} />
    </g>
  ),
  'guarda-corpos:protecao-arquitetonica': () => (
    <g>
      <rect x={8} y={84} width={144} height={28} {...glass(0.18)} />
      <path
        d="M8 92 q12 -5 24 0 t24 0 t24 0 t24 0 t24 0 t24 0"
        stroke="#fff"
        strokeWidth={1.5}
        fill="none"
      />
      <rect x={8} y={80} width={144} height={4} fill={SOFT} />
      <Pane x={12} y={38} w={66} h={42} />
      <Pane x={82} y={38} w={66} h={42} />
      <rect x={10} y={76} width={140} height={4} fill={METAL} />
    </g>
  ),
  'guarda-corpos:outro': () => (
    <g>
      <rect x={8} y={84} width={144} height={10} fill={SOFT} />
      <Pane x={20} y={40} w={120} h={44} dashed />
      <text x={80} y={68} textAnchor="middle" fontSize={22} fill={METAL} fontWeight={700}>
        ?
      </text>
    </g>
  ),

  // Fachadas
  'fachadas:comercial': () => (
    <g>
      <Floor />
      <rect x={10} y={10} width={140} height={14} fill={LINE} />
      <rect x={20} y={14} width={50} height={6} fill={METAL} />
      <Pane x={12} y={26} w={44} h={86} />
      <Pane x={58} y={26} w={44} h={86} tone={0.16} />
      <Pane x={104} y={26} w={44} h={86} />
      <Handle x={95} y={64} h={18} />
      <Handle x={106} y={64} h={18} />
    </g>
  ),
  'fachadas:residencial': () => (
    <g>
      <Floor />
      <path d="M14 46 L80 12 L146 46" fill="none" stroke={LINE} strokeWidth={3} />
      <rect x={22} y={46} width={116} height={66} fill={SOFT} fillOpacity={0.35} />
      <Pane x={30} y={54} w={70} h={58} />
      <Pane x={106} y={54} w={26} h={34} />
    </g>
  ),
  'fachadas:pele-de-vidro': () => (
    <g>
      <Floor />
      {[0, 1, 2, 3].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <Pane
            key={`${row}-${col}`}
            x={36 + col * 22}
            y={10 + row * 25}
            w={22}
            h={25}
            tone={0.12 + ((row + col) % 2) * 0.08}
          />
        )),
      )}
      <rect x={34} y={8} width={92} height={104} fill="none" stroke={LINE} strokeWidth={2} />
    </g>
  ),
  'fachadas:paineis': () => (
    <g>
      <Floor />
      <rect x={20} y={10} width={120} height={102} fill={SOFT} fillOpacity={0.3} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect
          key={i}
          x={30 + i * 22}
          y={16 + (i % 2) * 10}
          width={14}
          height={86}
          {...glass(0.2 + (i % 2) * 0.12)}
          stroke={LINE}
          strokeWidth={1.2}
        />
      ))}
    </g>
  ),

  // Espelhos
  'espelhos:sob-medida': () => (
    <g>
      <rect x={10} y={10} width={140} height={102} fill={SOFT} fillOpacity={0.2} />
      <Mirror x={28} y={20} w={104} h={70} />
      <rect x={28} y={94} width={104} height={8} fill={LINE} fillOpacity={0.7} />
    </g>
  ),
  'espelhos:decorativo': () => (
    <g>
      <rect x={10} y={10} width={140} height={102} fill={SOFT} fillOpacity={0.2} />
      <circle cx={80} cy={60} r={42} fill={SOFT} fillOpacity={0.6} stroke={METAL} strokeWidth={3} />
      <path d="M56 62 L82 30 M58 78 L96 34" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  'espelhos:com-iluminacao': () => (
    <g>
      <rect x={10} y={10} width={140} height={102} fill={LINE} fillOpacity={0.08} />
      <rect
        x={34}
        y={18}
        width={92}
        height={86}
        rx={12}
        fill="none"
        stroke={METAL}
        strokeWidth={6}
        strokeOpacity={0.35}
      />
      <rect
        x={38}
        y={22}
        width={84}
        height={78}
        rx={10}
        fill={SOFT}
        fillOpacity={0.6}
        stroke={METAL}
        strokeWidth={2}
      />
      <path d="M52 56 L78 30 M54 72 L92 32" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
  'espelhos:revestimento': () => (
    <g>
      <Floor />
      {[0, 1, 2].map((row) =>
        [0, 1, 2, 3].map((col) => (
          <Mirror key={`${row}-${col}`} x={12 + col * 34} y={12 + row * 33} w={34} h={33} />
        )),
      )}
    </g>
  ),

  // Envidraçamento
  'envidracamento:sacada': () => (
    <g>
      <rect x={8} y={88} width={144} height={24} fill={SOFT} fillOpacity={0.5} />
      <rect x={8} y={14} width={144} height={5} fill={METAL} />
      <rect x={8} y={84} width={144} height={4} fill={METAL} />
      <Pane x={10} y={19} w={8} h={65} tone={0.2} />
      <Pane x={18} y={19} w={8} h={65} tone={0.2} />
      <Pane x={26} y={19} w={8} h={65} tone={0.2} />
      <Pane x={36} y={19} w={38} h={65} />
      <Pane x={76} y={19} w={38} h={65} />
      <Pane x={114} y={19} w={38} h={65} />
      <Arrow x1={62} x2={42} y={52} />
    </g>
  ),
  'envidracamento:area-gourmet': () => (
    <g>
      <Floor />
      <rect x={18} y={74} width={56} height={38} fill={LINE} fillOpacity={0.7} />
      <rect x={26} y={60} width={16} height={14} fill={LINE} fillOpacity={0.5} />
      <path
        d="M30 56 q4 -6 0 -12 M38 56 q4 -6 0 -12"
        stroke={METAL}
        strokeWidth={1.5}
        fill="none"
      />
      <rect x={8} y={14} width={144} height={4} fill={METAL} />
      <Pane x={80} y={18} w={34} h={94} />
      <Pane x={116} y={18} w={34} h={94} tone={0.16} />
    </g>
  ),
  'envidracamento:fechamento': () => (
    <g>
      <Floor />
      <path d="M8 22 L152 10" stroke={LINE} strokeWidth={4} />
      <Pane x={12} y={22} w={44} h={90} />
      <Pane x={58} y={18} w={44} h={94} tone={0.16} />
      <Pane x={104} y={14} w={44} h={98} />
    </g>
  ),
  'envidracamento:especial': () => (
    <g>
      <Floor />
      <path
        d="M12 112 L12 30 Q80 -4 148 30 L148 112"
        {...glass(0.12)}
        stroke={LINE}
        strokeWidth={1.5}
      />
      {[40, 64, 96, 120].map((x) => (
        <line
          key={x}
          x1={x}
          x2={x}
          y1={x < 80 ? 22 - (x - 40) * 0.2 : 18 + (x - 96) * 0.2}
          y2={112}
          stroke={LINE}
          strokeWidth={1.2}
          strokeOpacity={0.6}
        />
      ))}
      <path d="M24 58 L46 34" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
    </g>
  ),
};

export function ModelIllustration({
  category,
  type,
  className,
  title,
}: {
  category: CategoryId;
  type: string;
  className?: string;
  title?: string;
}) {
  const draw = DRAWINGS[`${category}:${type}`];
  return (
    <svg
      viewBox="0 0 160 120"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <rect width={160} height={120} fill="var(--color-mineral)" />
      {draw ? draw() : <Pane x={40} y={20} w={80} h={84} dashed />}
    </svg>
  );
}

/** Lista de chaves com desenho, usada no teste de cobertura do catálogo. */
export const ILLUSTRATED_MODELS = Object.keys(DRAWINGS);
