import SessionsTable, { SessionRow } from "@/components/SessionsTable";
import { sessionStats, sessions } from "@/lib/data";

export default function SessionsPage() {
  const rows: SessionRow[] = sessions.map((s) => {
    const st = sessionStats(s);
    return { s, cost: st.cost, tokens: st.tokens, calls: st.calls.length, savingsPct: st.savingsPct, modelsUsed: st.modelsUsed };
  });
  return <SessionsTable rows={rows} />;
}
