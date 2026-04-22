import { useState, useCallback, useRef } from "react";

const FABRIC_COLORS = [
  { id: "f1", name: "Cream", color: "#F5F0E8" },
  { id: "f2", name: "Dusty Rose", color: "#D4847A" },
  { id: "f3", name: "Sage", color: "#7A9E7E" },
  { id: "f4", name: "Navy", color: "#2C3E6B" },
  { id: "f5", name: "Butter", color: "#F0D97A" },
  { id: "f6", name: "Terracotta", color: "#C4724A" },
  { id: "f7", name: "Lavender", color: "#9B89B4" },
  { id: "f8", name: "Slate", color: "#7A8FA6" },
  { id: "f9", name: "Blush", color: "#E8B4B8" },
  { id: "f10", name: "Forest", color: "#3D6B4F" },
  { id: "f11", name: "Ivory", color: "#FFFBF0" },
  { id: "f12", name: "Rust", color: "#A0522D" },
];

const PATTERNS = [
  { id: "plain", name: "Plain Grid", description: "Simple rows and columns" },
  { id: "checkerboard", name: "Checkerboard", description: "Alternating two fabrics" },
  { id: "diagonal", name: "Diagonal Stripe", description: "Diagonal color runs" },
  { id: "pinwheel", name: "Pinwheel", description: "4-block rotating pattern" },
  { id: "logcabin", name: "Log Cabin", description: "Classic concentric rings" },
  { id: "custom", name: "Custom / Freehand", description: "Paint each block yourself" },
];

const QUILT_SIZES = [
  { id: "baby", name: "Baby (36×45\")", cols: 6, rows: 7 },
  { id: "throw", name: "Throw (50×65\")", cols: 8, rows: 10 },
  { id: "twin", name: "Twin (60×80\")", cols: 10, rows: 13 },
  { id: "queen", name: "Queen (90×108\")", cols: 15, rows: 18 },
];

const BLOCK_SIZES = [3, 4, 5, 6, 8, 10];

function generatePattern(patternId, cols, rows, fabrics) {
  const grid = [];
  const f = fabrics.filter(f => f.active);
  if (f.length === 0) return Array(rows).fill(null).map(() => Array(cols).fill("f1"));

  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      let fabricIndex = 0;
      if (patternId === "checkerboard") {
        fabricIndex = (r + c) % Math.min(f.length, 2);
      } else if (patternId === "diagonal") {
        fabricIndex = (r + c) % f.length;
      } else if (patternId === "pinwheel") {
        const quadrant = (r % 2) * 2 + (c % 2);
        fabricIndex = quadrant % f.length;
      } else if (patternId === "logcabin") {
        const ringR = Math.min(r, rows - 1 - r);
        const ringC = Math.min(c, cols - 1 - c);
        const ring = Math.min(ringR, ringC);
        fabricIndex = ring % f.length;
      } else {
        fabricIndex = 0;
      }
      row.push(f[fabricIndex]?.id || "f1");
    }
    grid.push(row);
  }
  return grid;
}

export default function QuiltDesigner() {
  const [quiltSize, setQuiltSize] = useState(QUILT_SIZES[1]);
  const [blockSize, setBlockSize] = useState(5);
  const [selectedPattern, setSelectedPattern] = useState("custom");
  const [activeFabrics, setActiveFabrics] = useState([
    { ...FABRIC_COLORS[0], active: true },
    { ...FABRIC_COLORS[1], active: true },
    { ...FABRIC_COLORS[2], active: true },
    { ...FABRIC_COLORS[3], active: false },
    ...FABRIC_COLORS.slice(4).map(f => ({ ...f, active: false })),
  ]);
  const [paintFabric, setPaintFabric] = useState("f1");
  const [grid, setGrid] = useState(() =>
    Array(QUILT_SIZES[1].rows).fill(null).map(() => Array(QUILT_SIZES[1].cols).fill(null))
  );
  const [isPainting, setIsPainting] = useState(false);
  const [activeTab, setActiveTab] = useState("design");
  const [customFabricColor, setCustomFabricColor] = useState("#cccccc");
  const [customFabricName, setCustomFabricName] = useState("");

  const getFabricColor = (id) => {
    const f = activeFabrics.find(f => f.id === id);
    return f ? f.color : "#e0e0e0";
  };
  const getFabricName = (id) => {
    const f = activeFabrics.find(f => f.id === id);
    return f ? f.name : "None";
  };

  const applyPattern = useCallback(() => {
    const newGrid = generatePattern(selectedPattern, quiltSize.cols, quiltSize.rows, activeFabrics);
    setGrid(newGrid);
  }, [selectedPattern, quiltSize, activeFabrics]);

  const handleSizeChange = (size) => {
    setQuiltSize(size);
    setGrid(Array(size.rows).fill(null).map(() => Array(size.cols).fill(null)));
  };

  const paintCell = (r, c) => {
    setGrid(prev => {
      const next = prev.map(row => [...row]);
      next[r][c] = paintFabric;
      return next;
    });
  };

  const toggleFabric = (id) => {
    setActiveFabrics(prev => prev.map(f => f.id === id ? { ...f, active: !f.active } : f));
  };

  // Piece counts
  const pieceCounts = {};
  let totalPieces = 0;
  grid.forEach(row => row.forEach(cell => {
    if (cell) {
      pieceCounts[cell] = (pieceCounts[cell] || 0) + 1;
      totalPieces++;
    }
  }));

  const seamAllowance = 0.5;
  const cutSize = blockSize + seamAllowance * 2;

  const maxCellPx = Math.min(
    Math.floor(480 / quiltSize.cols),
    Math.floor(420 / quiltSize.rows),
    52
  );
  const cellPx = Math.max(maxCellPx, 14);

  const addCustomFabric = () => {
    if (!customFabricName.trim()) return;
    const newId = `custom_${Date.now()}`;
    setActiveFabrics(prev => [...prev, {
      id: newId,
      name: customFabricName.trim(),
      color: customFabricColor,
      active: true,
    }]);
    setCustomFabricName("");
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#FAF7F2",
      fontFamily: "'Georgia', serif",
      color: "#2C2416",
    }}>
      {/* Header */}
      <div style={{
        background: "linear-gradient(135deg, #3D2B1F 0%, #6B3F2A 100%)",
        padding: "20px 28px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        boxShadow: "0 4px 20px rgba(0,0,0,0.25)",
      }}>
        <div style={{ fontSize: 36 }}>🪡</div>
        <div>
          <div style={{ color: "#F5E6C8", fontSize: 22, fontWeight: "bold", letterSpacing: 1 }}>
            Quilt Studio
          </div>
          <div style={{ color: "#C4A882", fontSize: 12, letterSpacing: 2, textTransform: "uppercase" }}>
            Design · Plan · Create
          </div>
        </div>
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          {["design", "fabrics", "calculate"].map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding: "7px 16px",
              borderRadius: 20,
              border: "none",
              background: activeTab === tab ? "#F5E6C8" : "rgba(255,255,255,0.12)",
              color: activeTab === tab ? "#3D2B1F" : "#F5E6C8",
              fontFamily: "Georgia, serif",
              fontSize: 13,
              cursor: "pointer",
              fontWeight: activeTab === tab ? "bold" : "normal",
              transition: "all 0.2s",
            }}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: 0, minHeight: "calc(100vh - 80px)" }}>

        {/* LEFT SIDEBAR */}
        <div style={{
          width: 240,
          background: "#F0EAE0",
          borderRight: "1px solid #D9CFC0",
          padding: 18,
          overflowY: "auto",
          flexShrink: 0,
        }}>

          {activeTab === "design" && (
            <>
              <Section title="Quilt Size">
                {QUILT_SIZES.map(s => (
                  <OptionBtn key={s.id} active={quiltSize.id === s.id} onClick={() => handleSizeChange(s)}>
                    <div style={{ fontWeight: "bold", fontSize: 13 }}>{s.name.split("(")[0].trim()}</div>
                    <div style={{ fontSize: 11, opacity: 0.7 }}>({s.name.match(/\(([^)]+)\)/)?.[1]})</div>
                  </OptionBtn>
                ))}
              </Section>

              <Section title={`Block Size: ${blockSize}"`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {BLOCK_SIZES.map(s => (
                    <button key={s} onClick={() => setBlockSize(s)} style={{
                      padding: "5px 12px",
                      borderRadius: 12,
                      border: "2px solid",
                      borderColor: blockSize === s ? "#6B3F2A" : "#C4A882",
                      background: blockSize === s ? "#6B3F2A" : "transparent",
                      color: blockSize === s ? "#fff" : "#3D2B1F",
                      cursor: "pointer",
                      fontFamily: "Georgia, serif",
                      fontSize: 13,
                    }}>{s}"</button>
                  ))}
                </div>
              </Section>

              <Section title="Pattern">
                {PATTERNS.map(p => (
                  <OptionBtn key={p.id} active={selectedPattern === p.id} onClick={() => setSelectedPattern(p.id)}>
                    <div style={{ fontWeight: "bold", fontSize: 12 }}>{p.name}</div>
                    <div style={{ fontSize: 10, opacity: 0.65 }}>{p.description}</div>
                  </OptionBtn>
                ))}
                {selectedPattern !== "custom" && (
                  <button onClick={applyPattern} style={{
                    width: "100%", marginTop: 8, padding: "9px",
                    background: "#6B3F2A", color: "#F5E6C8",
                    border: "none", borderRadius: 8, cursor: "pointer",
                    fontFamily: "Georgia, serif", fontSize: 13, fontWeight: "bold",
                  }}>
                    ✨ Apply Pattern
                  </button>
                )}
              </Section>
            </>
          )}

          {activeTab === "fabrics" && (
            <>
              <Section title="Your Fabric Palette">
                <div style={{ fontSize: 11, color: "#7A6A5A", marginBottom: 10 }}>
                  Toggle fabrics on/off, then select one to paint with.
                </div>
                {activeFabrics.map(f => (
                  <div key={f.id} style={{
                    display: "flex", alignItems: "center", gap: 8, marginBottom: 7,
                    padding: "6px 8px", borderRadius: 8,
                    background: paintFabric === f.id ? "#E8D5BC" : "transparent",
                    border: paintFabric === f.id ? "2px solid #6B3F2A" : "2px solid transparent",
                    cursor: "pointer",
                  }} onClick={() => { if (f.active) setPaintFabric(f.id); }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: 4,
                      background: f.color,
                      border: "2px solid rgba(0,0,0,0.15)",
                      flexShrink: 0,
                      opacity: f.active ? 1 : 0.35,
                    }} />
                    <div style={{ flex: 1, fontSize: 12, opacity: f.active ? 1 : 0.45 }}>{f.name}</div>
                    <button onClick={e => { e.stopPropagation(); toggleFabric(f.id); }} style={{
                      width: 20, height: 20, borderRadius: "50%",
                      border: "none", cursor: "pointer",
                      background: f.active ? "#6B3F2A" : "#C4A882",
                      color: "#fff", fontSize: 10, lineHeight: "20px", padding: 0,
                    }}>{f.active ? "✓" : "+"}</button>
                  </div>
                ))}
              </Section>

              <Section title="Add Custom Fabric">
                <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
                  <input type="color" value={customFabricColor}
                    onChange={e => setCustomFabricColor(e.target.value)}
                    style={{ width: 36, height: 36, border: "none", cursor: "pointer", borderRadius: 4 }} />
                  <input value={customFabricName} onChange={e => setCustomFabricName(e.target.value)}
                    placeholder="Fabric name..."
                    style={{
                      flex: 1, padding: "6px 8px", borderRadius: 6,
                      border: "1px solid #C4A882", fontFamily: "Georgia, serif",
                      fontSize: 12, background: "#FAF7F2",
                    }} />
                </div>
                <button onClick={addCustomFabric} style={{
                  width: "100%", padding: "8px",
                  background: "#6B3F2A", color: "#F5E6C8",
                  border: "none", borderRadius: 8, cursor: "pointer",
                  fontFamily: "Georgia, serif", fontSize: 13,
                }}>+ Add Fabric</button>
              </Section>
            </>
          )}

          {activeTab === "calculate" && (
            <>
              <Section title="Quilt Summary">
                <InfoRow label="Size" value={quiltSize.name.split("(")[0].trim()} />
                <InfoRow label="Block size" value={`${blockSize}" finished`} />
                <InfoRow label="Cut size" value={`${cutSize}" (w/ seam)`} />
                <InfoRow label="Total blocks" value={`${quiltSize.cols * quiltSize.rows}`} />
                <InfoRow label="Grid" value={`${quiltSize.cols} × ${quiltSize.rows}`} />
              </Section>

              <Section title="Fabric Requirements">
                {Object.entries(pieceCounts).length === 0 && (
                  <div style={{ fontSize: 12, color: "#7A6A5A" }}>
                    Paint some blocks first to see your fabric requirements.
                  </div>
                )}
                {Object.entries(pieceCounts).map(([id, count]) => {
                  const sqInches = count * cutSize * cutSize;
                  const sqYards = (sqInches / 1296 * 1.15).toFixed(2);
                  return (
                    <div key={id} style={{ marginBottom: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                        <div style={{ width: 14, height: 14, borderRadius: 3, background: getFabricColor(id), border: "1px solid rgba(0,0,0,0.15)" }} />
                        <span style={{ fontWeight: "bold", fontSize: 13 }}>{getFabricName(id)}</span>
                      </div>
                      <div style={{ fontSize: 12, paddingLeft: 20, color: "#5A4A3A" }}>
                        {count} blocks · ~{sqYards} yds needed
                      </div>
                    </div>
                  );
                })}
                {Object.keys(pieceCounts).length > 0 && (
                  <div style={{ marginTop: 10, padding: 10, background: "#E8D5BC", borderRadius: 8, fontSize: 12 }}>
                    <strong>Tip:</strong> Yardage includes 15% extra for seam allowance and cutting mistakes.
                  </div>
                )}
              </Section>
            </>
          )}
        </div>

        {/* MAIN CANVAS AREA */}
        <div style={{ flex: 1, padding: 24, display: "flex", flexDirection: "column", alignItems: "center", overflowY: "auto" }}>

          {/* Paint toolbar */}
          <div style={{
            display: "flex", alignItems: "center", gap: 12, marginBottom: 16,
            padding: "10px 16px", background: "#F0EAE0",
            borderRadius: 12, border: "1px solid #D9CFC0",
            flexWrap: "wrap", justifyContent: "center",
          }}>
            <span style={{ fontSize: 12, color: "#7A6A5A", fontStyle: "italic" }}>
              Click or drag to paint blocks →
            </span>
            {activeFabrics.filter(f => f.active).map(f => (
              <button key={f.id} onClick={() => setPaintFabric(f.id)} title={f.name} style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "5px 10px", borderRadius: 20,
                border: paintFabric === f.id ? "2.5px solid #3D2B1F" : "2px solid #C4A882",
                background: paintFabric === f.id ? "#E8D5BC" : "#FAF7F2",
                cursor: "pointer", fontSize: 12, fontFamily: "Georgia, serif",
                boxShadow: paintFabric === f.id ? "0 2px 8px rgba(0,0,0,0.15)" : "none",
              }}>
                <div style={{ width: 16, height: 16, borderRadius: 3, background: f.color, border: "1px solid rgba(0,0,0,0.15)" }} />
                {f.name}
              </button>
            ))}
            <button onClick={() => setGrid(Array(quiltSize.rows).fill(null).map(() => Array(quiltSize.cols).fill(null)))}
              style={{
                padding: "5px 12px", borderRadius: 20, border: "1px solid #C4A882",
                background: "transparent", cursor: "pointer", fontSize: 12,
                fontFamily: "Georgia, serif", color: "#6B3F2A",
              }}>
              🗑 Clear
            </button>
          </div>

          {/* Grid */}
          <div style={{
            border: "3px solid #3D2B1F",
            borderRadius: 4,
            overflow: "hidden",
            boxShadow: "0 8px 32px rgba(61,43,31,0.2)",
            cursor: "crosshair",
            userSelect: "none",
          }}
            onMouseLeave={() => setIsPainting(false)}
          >
            {grid.map((row, r) => (
              <div key={r} style={{ display: "flex" }}>
                {row.map((cell, c) => (
                  <div key={c}
                    onMouseDown={() => { setIsPainting(true); paintCell(r, c); }}
                    onMouseUp={() => setIsPainting(false)}
                    onMouseEnter={() => { if (isPainting) paintCell(r, c); }}
                    style={{
                      width: cellPx,
                      height: cellPx,
                      background: cell ? getFabricColor(cell) : "#EDE5D8",
                      borderRight: "1px solid rgba(61,43,31,0.2)",
                      borderBottom: "1px solid rgba(61,43,31,0.2)",
                      transition: "background 0.1s",
                      boxSizing: "border-box",
                    }}
                  />
                ))}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div style={{ marginTop: 16, display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "center" }}>
            {Object.entries(pieceCounts).map(([id, count]) => (
              <div key={id} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12 }}>
                <div style={{ width: 14, height: 14, borderRadius: 3, background: getFabricColor(id), border: "1px solid rgba(0,0,0,0.15)" }} />
                <span>{getFabricName(id)}: <strong>{count}</strong> blocks</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, fontSize: 12, color: "#9A8A7A", fontStyle: "italic", textAlign: "center" }}>
            {quiltSize.cols * quiltSize.rows} total blocks · {blockSize}" finished · {cutSize}" cut size (½" seam allowance)
          </div>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{
        fontSize: 11, fontWeight: "bold", letterSpacing: 2,
        textTransform: "uppercase", color: "#7A5A3A",
        marginBottom: 8, paddingBottom: 4,
        borderBottom: "1px solid #C4A882",
      }}>{title}</div>
      {children}
    </div>
  );
}

function OptionBtn({ active, onClick, children }) {
  return (
    <button onClick={onClick} style={{
      display: "block", width: "100%", textAlign: "left",
      padding: "8px 10px", marginBottom: 5,
      borderRadius: 8, border: "2px solid",
      borderColor: active ? "#6B3F2A" : "#C4A882",
      background: active ? "#E8D5BC" : "transparent",
      cursor: "pointer", fontFamily: "Georgia, serif",
      transition: "all 0.15s",
    }}>
      {children}
    </button>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 7, fontSize: 13 }}>
      <span style={{ color: "#7A6A5A" }}>{label}</span>
      <span style={{ fontWeight: "bold" }}>{value}</span>
    </div>
  );
}
