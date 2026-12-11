import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '@/lib/api';

const DEFAULT_SITE = {
  logoUrl: '',
  whatsappNumber: String(import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/[^\d]/g, ''),
  contactEmail: 'contact@oduc.com',
  address: 'Abidjan, Côte d’Ivoire',
  hours: 'Lun – Sam : 8h – 18h',
  contactDestination: 'email',
};

const SiteSettingsContext = createContext({
  site: DEFAULT_SITE,
  refreshSiteSettings: async () => {},
});

export function SiteSettingsProvider({ children }) {
  const [site, setSite] = useState(DEFAULT_SITE);

  const refreshSiteSettings = useCallback(async () => {
    try {
      const res = await api.get('/settings/public');
      const data = res.data?.data?.site;
      if (data) {
        setSite((prev) => ({
          ...prev,
          ...data,
          whatsappNumber: data.whatsappNumber || prev.whatsappNumber,
        }));
      }
    } catch {
      // Conserve les valeurs par défaut si l'API n'est pas joignable
    }
  }, []);

  useEffect(() => {
    refreshSiteSettings();
  }, [refreshSiteSettings]);

  return (
    <SiteSettingsContext.Provider value={{ site, refreshSiteSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext);
}
