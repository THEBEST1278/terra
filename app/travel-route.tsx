import React from "react";
import { useLocalSearchParams } from "expo-router";
import TravelRouteScreen from "../src/screens/TravelRouteScreen";

export default function TravelRouteRoute() {
  // Optional ?from=LAO&to=ZWE starts with that one trip (used by the store screenshots).
  const { from, to } = useLocalSearchParams<{ from?: string; to?: string }>();
  return <TravelRouteScreen from={from} to={to} />;
}
