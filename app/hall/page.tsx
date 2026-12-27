import type { Metadata } from "next";
import { Suspense } from "react";
import Hall from "./hall";

export const metadata: Metadata = {
  title: "The hall",
  description: "Sit in any seat of any Hyderabad cinema screen and watch a trailer from there.",
};

export default function Page() {
  return (
    <Suspense fallback={<main className="wrap py-16 text-mute">Opening the hall…</main>}>
      <Hall />
    </Suspense>
  );
}
