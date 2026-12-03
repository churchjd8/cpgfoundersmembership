import { permanentRedirect } from "next/navigation";

// Preserve invitation links sent before the pricing page moved to /offers.
export default function IntensivePage() {
  permanentRedirect("/offers");
}
