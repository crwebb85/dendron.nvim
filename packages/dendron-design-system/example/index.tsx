import "react-app-polyfill/ie11";
import * as React from "react";
import { createRoot } from 'react-dom/client';
import { Logo } from "../src/components/Logo";
const App = () => {
  return (
    <div>
      <Logo />
    </div>
  );
};

const container = document.getElementById("root");
const root = createRoot(container);
root.render(<App />);
