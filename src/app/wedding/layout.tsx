import { Cinzel, Cormorant_Garamond, Jost, Pinyon_Script } from "next/font/google";

const cormorant = Cormorant_Garamond({ variable: "--font-cormorant", subsets: ["latin"], style: ["normal", "italic"], weight: ["400", "500", "600", "700"] });
const cinzel = Cinzel({ variable: "--font-cinzel", subsets: ["latin"] });
const pinyon = Pinyon_Script({ variable: "--font-pinyon", subsets: ["latin"], weight: ["400"] });
const jost = Jost({ variable: "--font-jost", subsets: ["latin"], weight: ["400", "500"] });

export default function WeddingLayout({ children }: LayoutProps<"/wedding">) {
  return <div className={`wedding ${cormorant.variable} ${cinzel.variable} ${jost.variable} ${pinyon.variable} min-h-screen`}>{children}</div>;
}
