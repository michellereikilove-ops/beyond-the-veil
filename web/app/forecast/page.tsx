import { redirect } from "next/navigation";

/** Forecast now lives on the Calendar page (Week, Month, Year). Old links land on Month. */
export default function ForecastPage() {
  redirect("/calendar?view=month");
}
