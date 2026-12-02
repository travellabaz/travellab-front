import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { SITE_WA_NUMBERS, visitorWaNumber } from '../utils/whatsappContact';

// Which WhatsApp the floating button opens: a tour page sets its own manager and message,
// every other page uses the visitor's remembered manager.
const WhatsAppTargetContext = createContext({ target: null, setTarget: () => {}, number: SITE_WA_NUMBERS[0] });

export function WhatsAppTargetProvider({ children }) {
  const [target, setTarget] = useState(null);
  // the server render and the first client render use the same number; the visitor's own after mount
  const [number, setNumber] = useState(SITE_WA_NUMBERS[0]);
  useEffect(() => setNumber(visitorWaNumber()), []);
  const value = useMemo(() => ({ target, setTarget, number }), [target, number]);
  return <WhatsAppTargetContext.Provider value={value}>{children}</WhatsAppTargetContext.Provider>;
}

export function useWhatsAppTarget() {
  return useContext(WhatsAppTargetContext);
}

// a page (a tour) points the floating button at its own manager while it is open
export function usePageWhatsApp(phone, text) {
  const { setTarget } = useWhatsAppTarget();
  useEffect(() => {
    if (!phone) return undefined;
    setTarget({ phone, text });
    return () => setTarget(null);
  }, [phone, text, setTarget]);
}
