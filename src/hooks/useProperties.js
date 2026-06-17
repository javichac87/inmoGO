import { useContext } from "react";
import { PropertiesContext } from "../context/PropertiesContext";

export function useProperties() {
  return useContext(PropertiesContext);
}
