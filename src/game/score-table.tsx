import type { Score } from "@pstephenwille/go-game-engine";

export function ScoreTable({ score }: { score: Score }) {
  const deadStoneCount = score.deadStones.length;
  return (
    <div className="flex flex-col gap-2">
      <ScoreRows score={score} />
      {deadStoneCount > 0 && (
        <p className="text-muted">
          {deadStoneCount === 1
            ? "1 Dead Stone was removed."
            : `${deadStoneCount} Dead Stones were removed.`}
        </p>
      )}
    </div>
  );
}

function ScoreRows({ score }: { score: Score }) {
  const rows = [
    { name: "Black", ...score.black, komi: "–" },
    { name: "White", ...score.white, komi: score.komi },
  ];
  return (
    <table className="w-full max-w-md text-right tabular-nums">
      <thead className="text-sm text-muted">
        <tr className="align-bottom *:pb-2 *:pl-3 *:font-medium">
          <td />
          <th scope="col">Stones</th>
          <th scope="col">Surrounded Points</th>
          <th scope="col">Komi</th>
          <th scope="col">Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ name, stones, surroundedPoints, komi, total }) => (
          <tr key={name} className="border-t border-border *:py-2 *:pl-3">
            <th scope="row" className="pl-0! text-left font-medium">
              {name}
            </th>
            <td>{stones}</td>
            <td>{surroundedPoints.length}</td>
            <td>{komi}</td>
            <td className="font-semibold">{total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
