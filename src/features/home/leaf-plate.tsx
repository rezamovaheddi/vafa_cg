import type { ProductId } from "@/entities/product";

// A pen-and-ink plate for the catalogue. The leaf outline follows the midrib.
const veins = { fine: "", bold: "" };
for (let i = 0; i < 72; i++) {
  const f = (i + 1) / 74;
  const x = 46.5 * Math.pow(Math.sin(Math.PI * f), 1.04) * (1.24 - 0.55 * f);
  const y = -195 * f;
  const base = y + Math.min(33, x * 0.82);
  veins[i % 8 === 3 ? "bold" : "fine"] +=
    `M0 ${base.toFixed(1)} Q${(x * 0.65).toFixed(1)} ${(base - (base - y) * 0.34).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
}

function Leaf({
  dark = false,
  transform,
}: {
  dark?: boolean;
  transform: string;
}) {
  const ink = dark ? "#573621" : "#895317";
  const outline =
    "M0 0 C-38 -19 -53 -52 -47 -84 Q-46 -96 -48 -103 C-42 -158 -6 -181 0 -214 C6 -181 42 -158 48 -103 Q46 -96 47 -84 C53 -52 38 -19 0 0Z";
  return (
    <g
      transform={transform}
      stroke={ink}
      strokeWidth="1.3"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={outline} fill={dark ? "#c39766" : "#e7c384"} />
      <path
        d="M0 0 C-38 -19 -53 -52 -47 -84 Q-46 -96 -48 -103 C-42 -158 -6 -181 0 -214Z"
        fill={ink}
        fillOpacity=".16"
        stroke="none"
      />
      {[-1, 1].map((side) => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path d={veins.fine} strokeWidth=".45" opacity=".64" />
          <path d={veins.bold} strokeWidth="1.45" />
        </g>
      ))}
      <path d="M-1 24 Q-3 -72 0 -203 Q2 -62 2 24Z" fill="#faf1d5" />
    </g>
  );
}
export function LeafPlate({ id }: { id: ProductId }) {
  return (
    <svg viewBox="0 0 300 290" aria-hidden="true" className="leaf-plate">
      <circle
        cx="150"
        cy="145"
        r="118"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".35"
        strokeDasharray="1 3"
      />
      <circle
        cx="150"
        cy="145"
        r="106"
        fill="currentColor"
        fillOpacity=".045"
      />
      {id === "onyx" ? (
        <>
          <Leaf
            dark
            transform="translate(145 241) rotate(25) scale(1.04 .97)"
          />
          <Leaf transform="translate(153 239) rotate(-23)" />
        </>
      ) : (
        <Leaf
          dark={id === "garnet"}
          transform={
            id === "garnet"
              ? "translate(115 244) rotate(20) scale(1.38 1.05)"
              : "translate(190 246) rotate(-21) scale(1 1.11)"
          }
        />
      )}
    </svg>
  );
}
