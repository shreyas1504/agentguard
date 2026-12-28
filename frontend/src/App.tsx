import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/layout/Layout";
import { Arena } from "./pages/Arena";
import { Home } from "./pages/Home";
import { Lab } from "./pages/Lab";
import { DecisionLab } from "./pages/lab/DecisionLab";
import { Leaderboard } from "./pages/lab/Leaderboard";
import { LeakyVsHonest } from "./pages/lab/LeakyVsHonest";
import { QueueSimulator } from "./pages/lab/QueueSimulator";
import { NotFound } from "./pages/NotFound";
import { Results } from "./pages/Results";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="arena" element={<Arena />} />
        <Route path="lab" element={<Lab />} />
        <Route path="lab/leaky-vs-honest" element={<LeakyVsHonest />} />
        <Route path="lab/leaderboard" element={<Leaderboard />} />
        <Route path="lab/decision" element={<DecisionLab />} />
        <Route path="lab/queue" element={<QueueSimulator />} />
        <Route path="results" element={<Results />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
