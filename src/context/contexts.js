// src/context/contexts.js — context objects + hooks (providers live in .jsx files).
import { createContext, useContext } from "react";

export const StoreContext = createContext(null);
export const ThemeContext = createContext(null);
export const ToastContext = createContext(null);

export const useStore = () => useContext(StoreContext);
export const useTheme = () => useContext(ThemeContext);
export const useToast = () => useContext(ToastContext);

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
