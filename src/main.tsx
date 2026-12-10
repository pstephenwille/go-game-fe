import { Amplify } from "aws-amplify";
import { createRoot } from "react-dom/client";
import { App } from "./app.tsx";
import { amplifySettings, readSettings } from "./settings.ts";
import "./styles.css";

const settings = readSettings();
Amplify.configure(amplifySettings(settings));

const container = document.getElementById("app");
if (!container) throw new Error("The page has no app element");
createRoot(container).render(<App settings={settings} />);
