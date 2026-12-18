import type { Metadata } from "next";
import Editor from "./editor";

export const metadata: Metadata = { title: "Бэкофис — На выход" };

export default function EditorPage() {
  return <Editor />;
}
