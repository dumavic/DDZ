import { useEffect, useMemo, useState } from "react";
import { useGameStore } from "../store/useGameStore";
import type { Card } from "../game/rules/cards";
import "./App.css";

function CardView({
  card,
  selected,
  onClick,
  interactive,
}: {
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  interactive?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={`card hand-card ${selected ? "selected" : ""} ${
        interactive ? "cursor-pointer" : "cursor-default"
      }`}
    >
      {card.suit ? `${card.rank}${card.suit}` : card.rank}
    </button>
  );
}

function PlayerHand({
  title,
  hand,
  interactive = false,
  selectedIds = [],
  onToggleCard,
}: {
  title: string;
  hand: Card[];
  interactive?: boolean;
  selectedIds?: string[];
  onToggleCard?: (id: string) => void;
}) {
  return (
    <div className="player-panel">
      <div className="player-title">
        {title} <span className="player-count">({hand.length} cards)</span>
      </div>

      <div className="player-hand">
        {hand.map((card) => (
          <CardView
            key={card.id}
            card={card}
            selected={selectedIds.includes(card.id)}
            interactive={interactive}
            onClick={
              interactive && onToggleCard ? () => onToggleCard(card.id) : undefined
            }
          />
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const state = useGameStore((s) => s.state);
  const start = useGameStore((s) => s.start);
  const play = useGameStore((s) => s.play);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!state) start();
  }, [state, start]);

  // Active player is whoever the engine says is current
  const activePlayerIndex = state?.currentPlayer ?? 0;
  const activeHand: Card[] = state?.players[activePlayerIndex]?.hand ?? [];

  // Clear selection whenever turn changes
  useEffect(() => {
    setSelectedIds([]);
  }, [activePlayerIndex]);

  const selectedCards = useMemo(
    () => activeHand.filter((c) => selectedIds.includes(c.id)),
    [activeHand, selectedIds]
  );

  const toggleCard = (id: string) => {
    console.log("CLICK card id:", id);

    setSelectedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((x) => x !== id)
        : [...prev, id];

      console.log("Selected IDs:", next);
      return next;
    });
  };

  const handlePlay = () => {
    if (selectedCards.length === 0) return;

    console.log("PLAY CLICKED");
    console.log("Selected Cards (UI):", selectedCards);
    console.log("Current player index:", activePlayerIndex);

    play(selectedCards);
  };

  const pass = useGameStore((s) => s.pass);
  const handlePass = () => {
    console.log("PASS CLICKED");
    pass();
    setSelectedIds([]);
  };

  if (!state) return <div className="loading">Loading...</div>;

  return (
    <div className="app">
      <div className="game-header">
        <div className="turn-label">Current turn: Player {activePlayerIndex + 1}</div>
        <div className="phase-label">Phase: {state.phase}</div>
      </div>

      {/* Player 1 */}
      <PlayerHand
        title="Player 1"
        hand={state.players[0]?.hand ?? []}
        interactive={activePlayerIndex === 0}
        selectedIds={activePlayerIndex === 0 ? selectedIds : []}
        onToggleCard={activePlayerIndex === 0 ? toggleCard : undefined}
      />

      {/* Table */}
      <div className="table">
        <div className="table-title">Table</div>

        <div className="table-cards">
          {state.tableCards.length > 0 ? (
            state.tableCards.map((card) => (
              <div key={card.id} className="card table-card">
                {card.suit ? `${card.rank}${card.suit}` : card.rank}
              </div>
            ))
          ) : (
            <span className="empty">No cards played</span>
          )}
        </div>
      </div>

      {/* Player 2 */}
      <PlayerHand
        title="Player 2"
        hand={state.players[1]?.hand ?? []}
        interactive={activePlayerIndex === 1}
        selectedIds={activePlayerIndex === 1 ? selectedIds : []}
        onToggleCard={activePlayerIndex === 1 ? toggleCard : undefined}
      />

      {/* Player 3 */}
      <PlayerHand
        title="Player 3"
        hand={state.players[2]?.hand ?? []}
        interactive={activePlayerIndex === 2}
        selectedIds={activePlayerIndex === 2 ? selectedIds : []}
        onToggleCard={activePlayerIndex === 2 ? toggleCard : undefined}
      />

      {/* Controls */}
      <div className="hand-area">
        <div className="controls">
          <button
            onClick={handlePlay}
            disabled={selectedCards.length === 0}
            className="btn play"
          >
            Play
          </button>

          <button onClick={handlePass} className="btn pass">
            Pass
          </button>
        </div>

        <div className="selection-count">Selected: {selectedCards.length}</div>
      </div>
    </div>
  );
}