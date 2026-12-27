import React, { createContext, useContext } from 'react';
import useTabStacks from '@/hooks/use-tab-stacks';
import { useAuth } from '@/lib/AuthContext';
const TabNavigationContext = createContext(null);
export const useTabNavigation = () => useContext(TabNavigationContext);
export default function TabNavigationProvider({ children }) {
  const { user, isGuest } = useAuth();
  const navigation = useTabStacks(isGuest ? 'guest-device' : user?.id || 'welcome');
  return <TabNavigationContext.Provider value={navigation}>{children}</TabNavigationContext.Provider>;
}