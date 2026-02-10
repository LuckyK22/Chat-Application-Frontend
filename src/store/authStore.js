import { create } from "zustand";
import { setAuthToken } from "../api";
import { connectSocket, disconnectSocket } from "../socket";

export const useAuth = create((set) => ({
    user: null,
    token: null,

    // ✅ Login handler
    login: ({ user, token }) => {
        if (!token || !user) {
            console.error("❌ Missing user or token during login");
            return;
        }

        // Save to Zustand state
        set({ user, token });

        // Apply token to API headers
        setAuthToken(token);

        // Persist auth to localStorage
        localStorage.setItem("auth", JSON.stringify({ user, token }));

        // ✅ Connect socket after successful login
        console.log("🔌 Connecting socket for:", user.displayName || user.username);
        connectSocket(token);
    },

    // ✅ Logout handler
    logout: () => {
        console.log("👋 Logging out user and disconnecting socket...");
        disconnectSocket();
        set({ user: null, token: null });
        setAuthToken(null);
        localStorage.removeItem("auth");
    },

    // ✅ Initialize auth from localStorage on app start
    initFromStorage: () => {
        const raw = localStorage.getItem("auth");
        if (!raw) {
            console.warn("⚠️ No saved auth found in localStorage");
            return;
        }

        try {
            const { user, token } = JSON.parse(raw);
            if (!token || !user) {
                console.warn("⚠️ Incomplete auth data in storage");
                return;
            }

            set({ user, token });
            setAuthToken(token);

            // ✅ Connect socket after restoring session
            console.log("♻️ Restoring session for:", user.displayName || user.username);
            connectSocket(token);
        } catch (err) {
            console.error("❌ Failed to restore auth:", err);
            localStorage.removeItem("auth");
        }
    },
}));
