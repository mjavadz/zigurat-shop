import { createContext, useContext } from 'react'
import { activeSiteConfig } from '../config/site'
import { SiteConfig } from '../types/siteConfig'

const SiteConfigContext = createContext<SiteConfig>(activeSiteConfig)

export function SiteConfigProvider({ children }: { children: React.ReactNode }) {
  return (
    <SiteConfigContext.Provider value={activeSiteConfig}>
      {children}
    </SiteConfigContext.Provider>
  )
}

export function useSiteConfig(): SiteConfig {
  return useContext(SiteConfigContext)
}
