import { Routes, Route } from "react-router-dom";
import { Layout } from "@/components/Layout";
import GamePage from "@/pages/GamePage/GamePage";
import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<GamePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
