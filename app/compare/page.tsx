import type { Metadata } from "next";
import Compare from "./compare";

export const metadata: Metadata = {
  title: "Compare",
  description: "Hyderabad’s flagship cinema screens side by side: size, projector, brightness, sound, seats and ratings.",
};

export default function Page() {
  return <Compare />;
}
