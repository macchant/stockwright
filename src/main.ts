import "./style.css";
import { createApp } from "./ui/app";

const root = document.getElementById("app");
if (!root) throw new Error("Root element #app not found");
createApp(root);
