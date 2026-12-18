const seasonInk={default:"#16834e",christmas:"#b82949",november:"#b2532b"};

export function GkgCloseIcon({size=24,className}){
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
    <rect x="1.5" y="3.5" width="61" height="59.5" rx="15" fill="#9c2225"/>
    <rect x="1.5" y="1" width="61" height="59" rx="15" fill="#c82e31"/>
    <path d="M22 23.3 42 43.3m0-20L22 43.3" fill="none" stroke="#9c2225" strokeWidth="9" strokeLinecap="round"/>
    <path d="M22 20.5 42 40.5m0-20L22 40.5" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round"/>
  </svg>;
}

export function GkgSessionIcon({size=27,className,season,accent,enter=false}){
  const tone=accent??(season?seasonInk[season]??seasonInk.default:`var(--gkg-session-ink,${seasonInk.default})`);
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
    <circle cx="32" cy="32" r="31" fill={tone}/>
    <circle cx="29" cy="22.5" r="11.8" fill="#fff"/>
    <path d="M13 52a16 16 0 0 1 19.9-15.6V52Z" fill="#fff"/>
    <path d="M35 44.1 44.9 35v7.1h5.8v4h-5.8v7.1Z" fill="#fff" transform={enter?"translate(86 0) scale(-1 1)":undefined}/>
  </svg>;
}

export function GkgProfileIcon({size=26,className}){
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false" className={className} fill="currentColor">
    <circle cx="18.5" cy="14.5" r="9.3"/>
    <path d="M4 41.8A14.5 14.5 0 0 1 33 41.8v1.1a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 42.9Z"/>
    <path d="M35 7h5m-9 7.7h9m-4 7.7h4" stroke="currentColor" strokeWidth="3.7" strokeLinecap="round"/>
  </svg>;
}
