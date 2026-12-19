import { useState, useEffect } from "react";
import { api, message } from "../api";
export default function useData(url) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api
      .get(url)
      .then((response) => {
        if (active) setData(response.data);
      })
      .catch((e) => {
        if (active) setError(message(e));
      });
    return () => {
      active = false;
    };
  }, [url, version]);
  return { data, error, reload: () => setVersion((v) => v + 1) };
}
