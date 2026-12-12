import React from "react";
import { useLocalSearchParams } from "expo-router";
import TravelRouteScreen from "../src/screens/TravelRouteScreen";

export default function TravelRouteRoute() {
  // Optional ?from=LAO&to=ZWE starts that trip right away.
  const { from, to } = useLocalSearchParams<{ from?: string; to?: string }>();
  return <TravelRouteScreen from={from} to={to} />;
}
