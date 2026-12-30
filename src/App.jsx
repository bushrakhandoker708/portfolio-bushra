import { Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useNavigationType } from "react-router-dom";
import Layout from "./components/layout/Layout";
import NotFound from "./pages/NotFound";
import { redirects } from "./data/pages";
import { routes } from "./routes";

/** Reached only if a link inside the app leads to one of the two separate pages: load it from the server. */
function Elsewhere() {
  const how = useNavigationType();
  useEffect(() => { if (how !== "POP") window.location.reload(); }, [how]);
  return <div className="wrap min-h-[70vh] py-16" aria-busy="true" />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Elsewhere />} />
        <Route path="research/relevia" element={<Elsewhere />} />
        <Route path="projects/wayletter" element={<Elsewhere />} />
        <Route path="projects/phycode" element={<Elsewhere />} />
        <Route path="research/diffusion" element={<Elsewhere />} />
        {routes.map(({ path, Component }) => (
          <Route
            key={path}
            path={path}
            element={
              <Suspense fallback={<div className="wrap min-h-[70vh] py-16" aria-busy="true" />}>
                <Component />
              </Suspense>
            }
          />
        ))}
        {Object.entries(redirects).map(([from, to]) => (
          <Route key={from} path={from.slice(1)} element={<Navigate to={to} replace />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
