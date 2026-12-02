import { createContext, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { dark, light, type Palette } from './tokens';

const Ctx = createContext<{ c: Palette; isDark: boolean }>({
  c: light,
  isDark: false,
});
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const isDark = useColorScheme() === 'dark';
  return <Ctx.Provider value={{ c: isDark ? dark : light, isDark }}>{children}</Ctx.Provider>;
};
export const useTheme = () => useContext(Ctx);
export * from './tokens';
