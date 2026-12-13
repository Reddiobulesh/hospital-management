import { useCallback, useEffect, useState } from "react";
import { apiGet, subscribeHospitalEvents } from "../api/client";

export function useRealtimeResource(endpoint, resourceName, initialItems = []) {
  const [items, setItems] = useState(initialItems);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [liveStatus, setLiveStatus] = useState("connecting");

  const refresh = useCallback(async () => {
    try {
      const response = await apiGet(endpoint);
      if (Array.isArray(response?.data)) {
        setItems(response.data);
      }
      setError("");
    } catch (err) {
      setError(err.message || "Unable to connect to backend server.");
    } finally {
      setLoading(false);
    }
  }, [endpoint]);

  useEffect(() => {
    let active = true;

    const load = () => {
      apiGet(endpoint)
        .then((response) => {
          if (active && Array.isArray(response?.data)) {
            setItems(response.data);
            setError("");
          }
        })
        .catch((err) => {
          if (active) {
            setError(err.message || "Unable to connect to backend server.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    load();
    const unsubscribe = subscribeHospitalEvents(
      (event) => {
        if (active && (!event?.resource || event.resource === resourceName)) {
          load();
        }
      },
      (status) => {
        if (active) setLiveStatus(status);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [endpoint, resourceName]);

  return { items, setItems, loading, error, setError, liveStatus, refresh };
}
