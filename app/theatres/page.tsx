import type { Metadata } from "next";
import Directory from "./directory";

export const metadata: Metadata = {
  title: "Theatres",
  description: "Every cinema in Hyderabad: PVR, INOX, Asian, AMB, Cinepolis, Miraj and the single screens, with every screen’s size and format.",
};

export default function Page() {
  return <Directory />;
}
