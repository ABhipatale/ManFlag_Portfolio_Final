import { useEffect, useState } from "react";
import { fetchShopSettings } from "../api/shopApi";

export { usePageMeta as useShopPage } from "./usePageMeta";

export function useShopSettings() {
  const [settings, setSettings] = useState(null);
  useEffect(() => {
    let live = true;
    fetchShopSettings()
      .then((res) => live && setSettings(res.data))
      .catch(() => {}); // pages have their own fallback text
    return () => {
      live = false;
    };
  }, []);
  return settings;
}
