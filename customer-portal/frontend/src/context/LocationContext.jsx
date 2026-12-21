import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [locations, setLocations] = useState(["All Areas", "Downtown", "Midtown", "Westside"]);
  const [selectedCity, setSelectedCity] = useState(
    () => localStorage.getItem("savora_city") || "All Areas"
  );

  useEffect(() => {
    api
      .get("/api/locations")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setLocations(["All Areas", ...res.data]);
        }
      })
      .catch(() => {
        // Keep default fallback areas if backend is warming up
      });
  }, []);

  const updateCity = (city) => {
    setSelectedCity(city);
    localStorage.setItem("savora_city", city);
  };

  const apiCityParam = selectedCity === "All Areas" ? "" : selectedCity;

  return (
    <LocationContext.Provider value={{ locations, selectedCity, updateCity, apiCityParam }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocationContext() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error("useLocationContext must be used within LocationProvider");
  return ctx;
}
