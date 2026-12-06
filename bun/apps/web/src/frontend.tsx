import { createRoot } from "react-dom/client";
import { App } from "./App";
import { Toaster } from "@/components/ui/sonner";

const styleElement = document.createElement("style");
// @ts-ignore
styleElement.innerText = new TextDecoder().decode(l(1));
document.head.appendChild(styleElement);

const elem = document.createElement("div");
document.body.appendChild(elem);
const app = (
  <div>
    <Toaster />
    <App />
  </div>
);

createRoot(elem).render(app);
